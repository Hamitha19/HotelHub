import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar/Navbar';
import HotelListPage from './pages/HotelListPage/HotelListPage';
import HotelFormPage from './pages/HotelFormPage/HotelFormPage';
import HotelDetailPage from './pages/HotelDetailPage/HotelDetailPage';
import './App.css';

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HotelListPage />} />
          <Route path="/add" element={<HotelFormPage />} />
          <Route path="/edit/:id" element={<HotelFormPage />} />
          <Route path="/hotel/:id" element={<HotelDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
