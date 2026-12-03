import React from 'react';
import { useNavigate } from 'react-router-dom';
import { resolveImageUrl } from '../../api/hotelsApi';
import './HotelCard.css';

function HotelCard({ hotel, onEdit, onDelete }) {
  const navigate = useNavigate();

  const handleCardClick = (e) => {
    // Don't navigate if clicking action buttons
    if (e.target.closest('.hotel-card-actions')) return;
    navigate(`/hotel/${hotel.id}`);
  };

  return (
    <article
      className="hotel-card"
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') handleCardClick(e); }}
      aria-label={`View details for ${hotel.title}`}
    >
      <div className="hotel-card-image-wrap">
        <img
          src={resolveImageUrl(hotel.image)}
          alt={`${hotel.title} - hotel exterior`}
          className="hotel-card-image"
          loading="lazy"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80';
          }}
        />
        <div className="hotel-card-price-badge">
          ₹{Number(hotel.price).toLocaleString('en-IN')}
          <span>/night</span>
        </div>
      </div>

      <div className="hotel-card-body">
        <h3 className="hotel-card-title">{hotel.title}</h3>
        <p className="hotel-card-desc">
          {hotel.description.length > 110
            ? hotel.description.substring(0, 110) + '…'
            : hotel.description}
        </p>
        <div className="hotel-card-meta">
          <span className="hotel-card-location" title={`${hotel.latitude}, ${hotel.longitude}`}>
            📍 {Number(hotel.latitude).toFixed(4)}, {Number(hotel.longitude).toFixed(4)}
          </span>
        </div>

        <div className="hotel-card-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={(e) => { e.stopPropagation(); onEdit(hotel); }}
            aria-label={`Edit ${hotel.title}`}
          >
            ✏️ Edit
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={(e) => { e.stopPropagation(); onDelete(hotel); }}
            aria-label={`Delete ${hotel.title}`}
          >
            🗑 Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default HotelCard;
