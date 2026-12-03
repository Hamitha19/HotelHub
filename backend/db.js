const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        keepAlive: true,
        idleTimeoutMillis: 30000,
      }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT) || 5432,
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres',
        database: process.env.PGDATABASE || 'hotel_db',
        keepAlive: true,
        idleTimeoutMillis: 30000,
      }
);

const SAMPLE_HOTELS = [
  {
    title: 'The Grand Palace Hotel',
    description:
      'Experience unparalleled luxury at The Grand Palace Hotel, nestled in the heart of the city. Featuring world-class amenities, award-winning restaurants, and breathtaking skyline views from every room.',
    price: 320,
    latitude: 28.6139,
    longitude: 77.209,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80',
  },
  {
    title: 'Seaside Boutique Resort',
    description:
      'A charming beachfront resort offering stunning ocean views, private beach access, and cozy rooms decorated with local artisan touches. Perfect for couples and families seeking a relaxing coastal retreat.',
    price: 185,
    latitude: 15.2993,
    longitude: 74.124,
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80',
  },
  {
    title: 'Mountain Bliss Retreat',
    description:
      'Perched at an altitude of 2,200 meters, this eco-friendly retreat offers stunning Himalayan panoramas, guided trekking tours, and locally sourced organic meals.',
    price: 145,
    latitude: 32.2432,
    longitude: 77.1892,
    image: 'https://images.unsplash.com/photo-1573047139095-eed18c97dc10?w=600&q=80',
  },
  {
    title: 'Heritage Haveli Inn',
    description:
      'Step back in time at the Heritage Haveli Inn, a meticulously restored 18th-century mansion offering royal Rajasthani hospitality, courtyards, and cultural tours.',
    price: 210,
    latitude: 26.9124,
    longitude: 75.7873,
    image: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=600&q=80',
  },
  {
    title: 'Urban Loft Suites',
    description:
      'Modern and stylish serviced apartments in the city business district. Each suite features high-speed Wi-Fi, equipped kitchens, smart TVs, and gym access.',
    price: 98,
    latitude: 19.076,
    longitude: 72.8777,
    image: 'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=600&q=80',
  },
  {
    title: 'The Riverside Luxury Camp',
    description:
      'A one-of-a-kind glamping experience beside a pristine forest river with campfire dinners, wildlife safaris, and river kayaking.',
    price: 265,
    latitude: 22.7196,
    longitude: 75.8577,
    image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600&q=80',
  },
  {
    title: 'The Colonial Garden Hotel',
    description:
      'Set amidst three acres of manicured colonial-era gardens, this boutique hotel blends Victorian architecture with modern comforts.',
    price: 160,
    latitude: 11.0168,
    longitude: 76.9558,
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80',
  },
  {
    title: 'Infinity Sky Tower',
    description:
      'Rising 45 floors above the city, Infinity Sky Tower features floor-to-ceiling glass, a 40th-floor infinity pool, and fine dining.',
    price: 540,
    latitude: 12.9716,
    longitude: 77.5946,
    image: 'https://images.unsplash.com/photo-1517840901100-8179e982acb7?w=600&q=80',
  },
  {
    title: 'Desert Dune Oasis',
    description:
      'An enchanting retreat in the heart of the Thar Desert with luxury camps, sunset camel rides, and folk performances around a bonfire.',
    price: 175,
    latitude: 26.9157,
    longitude: 70.9083,
    image: 'https://images.unsplash.com/photo-1529516548873-9ce57c8f155e?w=600&q=80',
  },
  {
    title: 'The Backwaters Villa',
    description:
      'Floating on the serene Kerala backwaters, this houseboat villa offers fresh seafood and peaceful views of palm-lined canals.',
    price: 220,
    latitude: 9.4981,
    longitude: 76.3388,
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=600&q=80',
  },
  {
    title: 'Nordic Pines Chalet',
    description:
      'An alpine-style chalet surrounded by pine forests and snow-capped peaks with wood-burning sauna and cozy fireplace.',
    price: 290,
    latitude: 32.2201,
    longitude: 77.4064,
    image: 'https://images.unsplash.com/photo-1467226632440-65f0b4957563?w=600&q=80',
  },
  {
    title: 'The Artist Quarter Inn',
    description:
      'Located in a vibrant arts district, this curated inn showcases original artworks, weekend jazz sessions, and creative workshops.',
    price: 115,
    latitude: 17.385,
    longitude: 78.4867,
    image: 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=600&q=80',
  },
  {
    title: 'Lakefront Udaipur Palace',
    description:
      'Overlooking the tranquil waters of Lake Pichola, this regal palace hotel features marble courtyards, boat transfers, rooftop candlelight dining, and panoramic Aravalli views.',
    price: 410,
    latitude: 24.5854,
    longitude: 73.7125,
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&q=80',
  },
  {
    title: 'Pinewood Ridge Resort',
    description:
      'Tucked among misty cedar forests in Shimla, this boutique hillside resort offers heated wooden suites, a cozy stone fireplace lounge, and guided forest walks.',
    price: 195,
    latitude: 31.1048,
    longitude: 77.1734,
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=600&q=80',
  },
  {
    title: 'Tea Garden Estate Stay',
    description:
      'Wake up to rolling emerald tea plantations and views of Kanchenjunga. Includes tea-tasting sessions, heritage bungalow suites, and freshly brewed Darjeeling mornings.',
    price: 165,
    latitude: 27.041,
    longitude: 88.2663,
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80',
  },
  {
    title: 'French Quarter Villa',
    description:
      'A sunlit yellow colonial villa in White Town just steps from Promenade Beach, featuring bougainvillea courtyards, artisanal cafe breakfasts, and vintage bicycles.',
    price: 155,
    latitude: 11.9416,
    longitude: 79.8083,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
  },
  {
    title: 'Ganges Serenity Retreat',
    description:
      'A peaceful riverside wellness retreat in Rishikesh offering sunrise yoga pavilions, Ayurvedic spa therapies, satvik dining, and evening Ganga aarti excursions.',
    price: 130,
    latitude: 30.0869,
    longitude: 78.2676,
    image: 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=600&q=80',
  },
  {
    title: 'Coral Cove Beach Resort',
    description:
      'An island sanctuary on Havelock Island with private thatched-roof beach villas, crystal-clear lagoon snorkeling, scuba diving courses, and fresh coastal seafood.',
    price: 280,
    latitude: 11.976,
    longitude: 92.9876,
    image: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=600&q=80',
  },
];

/**
 * Ensures the hotels table exists and seeds dummy records if empty using native SQL.
 */
async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS hotels (
      id SERIAL PRIMARY KEY,
      title VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      latitude DOUBLE PRECISION NOT NULL,
      longitude DOUBLE PRECISION NOT NULL,
      price NUMERIC(10, 2) NOT NULL CHECK (price > 0),
      image TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM hotels');
  if (rows[0].count === 0) {
    for (const h of SAMPLE_HOTELS) {
      await pool.query(
        `INSERT INTO hotels (title, description, latitude, longitude, price, image)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [h.title, h.description, h.latitude, h.longitude, h.price, h.image]
      );
    }
    console.log(`Seeded ${SAMPLE_HOTELS.length} sample hotels into PostgreSQL.`);
  }
}

module.exports = { pool, initDatabase };
