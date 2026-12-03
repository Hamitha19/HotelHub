const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { pool, initDatabase } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;


const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));


const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const uniqueName = `hotel-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

function deleteLocalImageIfExists(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  const fullPath = path.join(UPLOADS_DIR, path.basename(imagePath));
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function validateHotelPayload(body, hasImage) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const price = Number(body.price);

  if (title.length < 3) errors.push('Title must be at least 3 characters.');
  if (description.length < 20) errors.push('Description must be at least 20 characters.');
  if (body.latitude === undefined || body.latitude === '' || Number.isNaN(latitude) || latitude < -90 || latitude > 90) {
    errors.push('Latitude must be between -90 and 90.');
  }
  if (body.longitude === undefined || body.longitude === '' || Number.isNaN(longitude) || longitude < -180 || longitude > 180) {
    errors.push('Longitude must be between -180 and 180.');
  }
  if (body.price === undefined || body.price === '' || Number.isNaN(price) || price <= 0) {
    errors.push('Price must be a positive number.');
  }
  if (!hasImage) errors.push('Image is required.');

  return {
    errors,
    data: { title, description, latitude, longitude, price },
  };
}

function formatHotelRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    price: Number(row.price),
    image: row.image,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});


app.get('/api/hotels', async (req, res) => {
  try {
    const { title = '', minPrice, maxPrice } = req.query;
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 6));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const conditions = [];
    const params = [];

    if (title.trim()) {
      params.push(`%${title.trim()}%`);
      conditions.push(`title ILIKE $${params.length}`);
    }
    if (minPrice !== undefined && minPrice !== '') {
      params.push(Number(minPrice));
      conditions.push(`price >= $${params.length}`);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      params.push(Number(maxPrice));
      conditions.push(`price <= $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const dataParams = [...params, limit, offset];
    const listResult = await pool.query(
      `SELECT id, title, description, latitude, longitude, price, image, created_at, updated_at,
              COUNT(*) OVER()::int AS total_count
       FROM hotels
       ${whereClause}
       ORDER BY id DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    let total = 0;
    if (listResult.rows.length > 0) {
      total = listResult.rows[0].total_count;
    } else if (offset > 0) {
      const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total FROM hotels ${whereClause}`,
        params
      );
      total = countResult.rows[0].total;
    }

    res.json({
      hotels: listResult.rows.map(formatHotelRow),
      total,
      offset,
      limit,
    });
  } catch (err) {
    console.error('GET /api/hotels error:', err.message);
    res.status(500).json({ message: 'Failed to fetch hotels.' });
  }
});

app.get('/api/hotels/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    const result = await pool.query(
      `SELECT id, title, description, latitude, longitude, price, image, created_at, updated_at
       FROM hotels WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }
    res.json(formatHotelRow(result.rows[0]));
  } catch (err) {
    console.error('GET /api/hotels/:id error:', err.message);
    res.status(500).json({ message: 'Failed to fetch hotel.' });
  }
});


app.post('/api/hotels', upload.single('image'), async (req, res) => {
  try {
    const imagePath = req.file
      ? `/uploads/${req.file.filename}`
      : (typeof req.body.image === 'string' ? req.body.image.trim() : '');

    const { errors, data } = validateHotelPayload(req.body, Boolean(imagePath));
    if (errors.length > 0) {
      if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: errors.join(' '), errors });
    }

    const result = await pool.query(
      `INSERT INTO hotels (title, description, latitude, longitude, price, image)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, description, latitude, longitude, price, image, created_at, updated_at`,
      [data.title, data.description, data.latitude, data.longitude, data.price, imagePath]
    );

    res.status(201).json(formatHotelRow(result.rows[0]));
  } catch (err) {
    if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
    console.error('POST /api/hotels error:', err.message);
    res.status(500).json({ message: 'Failed to create hotel.' });
  }
});


app.put('/api/hotels/:id', upload.single('image'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    const existingResult = await pool.query('SELECT * FROM hotels WHERE id = $1', [id]);
    if (existingResult.rows.length === 0) {
      if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const existing = existingResult.rows[0];
    const nextImage = req.file
      ? `/uploads/${req.file.filename}`
      : (typeof req.body.image === 'string' && req.body.image.trim() ? req.body.image.trim() : existing.image);

    const { errors, data } = validateHotelPayload(req.body, Boolean(nextImage));
    if (errors.length > 0) {
      if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: errors.join(' '), errors });
    }

    const updated = await pool.query(
      `UPDATE hotels
       SET title = $1, description = $2, latitude = $3, longitude = $4, price = $5, image = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING id, title, description, latitude, longitude, price, image, created_at, updated_at`,
      [data.title, data.description, data.latitude, data.longitude, data.price, nextImage, id]
    );

    
    if (req.file && existing.image !== nextImage) {
      deleteLocalImageIfExists(existing.image);
    }

    res.json(formatHotelRow(updated.rows[0]));
  } catch (err) {
    if (req.file) deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
    console.error('PUT /api/hotels/:id error:', err.message);
    res.status(500).json({ message: 'Failed to update hotel.' });
  }
});


app.delete('/api/hotels/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid hotel ID.' });
    }

    const deleted = await pool.query(
      'DELETE FROM hotels WHERE id = $1 RETURNING id, title, image',
      [id]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const shouldDeleteImage = req.query.deleteImage !== 'false';
    if (shouldDeleteImage) {
      deleteLocalImageIfExists(deleted.rows[0].image);
    }

    res.json({
      message: 'Hotel deleted successfully.',
      id: deleted.rows[0].id,
      imageDeleted: shouldDeleteImage,
    });
  } catch (err) {
    console.error('DELETE /api/hotels/:id error:', err.message);
    res.status(500).json({ message: 'Failed to delete hotel.' });
  }
});


app.use((err, _req, res, _next) => {
  res.status(400).json({ message: err.message || 'Invalid request.' });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Express server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    const details = err.message || err.errors?.map((e) => e.message).join('; ') || err.code || String(err);
    console.error('PostgreSQL connection failed:', details);
    console.error('Check your PostgreSQL service and backend/.env credentials.');
    process.exit(1);
  });
