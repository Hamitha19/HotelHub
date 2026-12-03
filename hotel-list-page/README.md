# 🏨 HotelHub — Hotel List Page (Full Stack)

A Single Page Application built for the **Hotel List Page** interview task with a **React + Redux** frontend and a simple **Node.js + Express + PostgreSQL** backend.

## Tech Stack
- **Frontend**: ReactJS, Redux Toolkit (`@reduxjs/toolkit` + `react-redux`), React Router DOM, React Leaflet, React Helmet Async, HTML/CSS
- **Backend**: Node.js, Express, PostgreSQL (`pg` with native SQL queries — no ORM), Multer (local server image storage)

---

## Project Structure

```
Hotel_List_Page/
├── backend/                    # Node.js + Express + PostgreSQL API
│   ├── server.js               # REST endpoints + multer upload + native SQL
│   ├── db.js                   # pg Pool + table init + 12 sample seed rows
│   ├── schema.sql              # SQL schema
│   ├── .env / .env.example     # PostgreSQL credentials & PORT=5000
│   └── uploads/                # Local image storage
└── hotel-list-page/            # React + Redux SPA
    └── src/
        ├── api/hotelsApi.js    # API base URL & image URL helper
        ├── store/hotelsSlice.js# Async thunks connected to /api/hotels
        ├── components/         # Navbar, HotelCard, Pagination, Modal, Toast
        └── pages/              # HotelListPage, HotelFormPage, HotelDetailPage
```

---

## Running Locally

### 1. Start PostgreSQL & Backend
Ensure PostgreSQL is running and `hotel_db` exists (`CREATE DATABASE hotel_db;`), check `backend/.env`, then:
```powershell
cd backend
npm install
npm start
```
Backend runs at **http://localhost:5000** (creates table & seeds 12 sample hotels automatically on first run).

### 2. Start Frontend
```powershell
cd hotel-list-page
npm install
npm start
```
Frontend runs at **http://localhost:3000**.
