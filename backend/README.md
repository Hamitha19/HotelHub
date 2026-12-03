# HotelHub — Backend (Node.js + Express + PostgreSQL)

Simple Express + PostgreSQL backend using **native SQL queries** (`pg`) and **local server image storage** (`multer`).

## Setup & Run

1. **Create the PostgreSQL database** (once):
   ```sql
   CREATE DATABASE hotel_db;
   ```
2. **Configure credentials** in `backend/.env` (update `PGPASSWORD` to match your PostgreSQL password):
   ```env
   PORT=5000
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD=postgres
   PGDATABASE=hotel_db
   ```
3. **Install & start**:
   ```powershell
   cd backend
   npm install
   npm start
   ```
   On startup, `db.js` automatically creates the `hotels` table (from `schema.sql`) and seeds 12 sample hotels if the table is empty.

## Endpoints (Native SQL)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/hotels?title=&minPrice=&maxPrice=&offset=0&limit=6` | List hotels with title search, price range filter & pagination |
| `GET` | `/api/hotels/:id` | Get a single hotel by ID |
| `POST` | `/api/hotels` | Create hotel (`multipart/form-data`, stores image in `/uploads`) |
| `PUT` | `/api/hotels/:id` | Update hotel by ID (optionally replace image) |
| `DELETE` | `/api/hotels/:id` | Delete hotel by ID (also removes local uploaded image by default; pass `?deleteImage=false` to keep it) |
