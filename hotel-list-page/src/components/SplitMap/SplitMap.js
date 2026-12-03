import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { resolveImageUrl } from '../../api/hotelsApi';
import { calculateDistanceKm, formatDistance, useUserLocation } from '../../utils/geo';
import './SplitMap.css';

function FitBounds({ hotels, userLocation, focusMode }) {
  const map = useMap();

  useEffect(() => {
    const points = hotels.map((h) => [Number(h.latitude), Number(h.longitude)]);
    if (focusMode === 'withUser' && userLocation) {
      points.push([userLocation.lat, userLocation.lng]);
    }

    if (points.length === 0) {
      if (userLocation) {
        map.setView([userLocation.lat, userLocation.lng], 12, { animate: true });
      }
      return;
    }

    if (points.length === 1) {
      map.setView(points[0], 12, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13, animate: true });
  }, [hotels, userLocation, focusMode, map]);

  return null;
}

function createPricePinIcon(price, isActive) {
  return L.divIcon({
    className: 'price-pin-wrapper',
    html: `<div class="price-pin ${isActive ? 'active' : ''}">₹${Number(price).toLocaleString('en-IN')}</div>`,
    iconSize: [74, 32],
    iconAnchor: [37, 16],
    popupAnchor: [0, -16],
  });
}

const userLocationIcon = L.divIcon({
  className: 'user-pin-wrapper',
  html: '<div class="user-pin"><span class="user-pin-pulse"></span><span class="user-pin-dot"></span></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

function SplitMap({ hotels, activeHotelId, onSelectHotel }) {
  const navigate = useNavigate();
  const { userLocation, geoStatus, geoError, requestLocation } = useUserLocation(true);
  const [focusMode, setFocusMode] = useState('hotels'); // 'hotels' | 'withUser'

  const defaultCenter = [21.1458, 79.0882];
  const activeHotel = hotels.find((h) => h.id === activeHotelId) || null;
  const activeDistanceKm =
    activeHotel && userLocation
      ? calculateDistanceKm(userLocation.lat, userLocation.lng, Number(activeHotel.latitude), Number(activeHotel.longitude))
      : null;

  const handleLocateClick = () => {
    if (!userLocation) {
      requestLocation();
      setFocusMode('withUser');
    } else {
      setFocusMode((prev) => (prev === 'withUser' ? 'hotels' : 'withUser'));
    }
  };

  return (
    <div className="split-map-box">
      {/* Top-right Geolocation Control */}
      <div className="map-top-controls">
        <button
          type="button"
          className={`map-locate-btn ${userLocation && focusMode === 'withUser' ? 'active' : ''}`}
          onClick={handleLocateClick}
          title={geoError || 'Show your current location and distance to hotels'}
        >
          {geoStatus === 'loading'
            ? '⏳ Locating…'
            : userLocation
            ? (focusMode === 'withUser' ? '📍 Showing My Location' : '📍 Include My Location')
            : '📍 Enable My Location'}
        </button>
      </div>

      {/* Geo warning if denied */}
      {geoStatus === 'denied' && (
        <div className="map-geo-hint" role="status">
          <span>{geoError}</span>
        </div>
      )}

      {/* Active hotel live bar on hover */}
      {activeHotel && (
        <div className="map-active-banner" onClick={() => navigate(`/hotel/${activeHotel.id}`)}>
          <img
            src={resolveImageUrl(activeHotel.image)}
            alt={activeHotel.title}
            className="map-active-thumb"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200&q=80';
            }}
          />
          <div className="map-active-text">
            <div className="map-active-title">{activeHotel.title}</div>
            <div className="map-active-meta">
              <span>₹{Number(activeHotel.price).toLocaleString('en-IN')}/night</span>
              {activeDistanceKm !== null && (
                <span> · 📏 {formatDistance(activeDistanceKm)}</span>
              )}
            </div>
          </div>
          <span className="map-active-arrow">View →</span>
        </div>
      )}

      <MapContainer
        center={defaultCenter}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds hotels={hotels} userLocation={userLocation} focusMode={focusMode} />

        {/* Current User Location Marker */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon} zIndexOffset={900}>
            <Tooltip direction="top" offset={[0, -10]} opacity={1}>
              <strong>📍 Your Current Location</strong>
            </Tooltip>
            <Popup>
              <strong>📍 Your Location</strong>
              <br />
              <small>{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</small>
            </Popup>
          </Marker>
        )}

        {/* Connecting dashed line from User Location to Active Hotel */}
        {userLocation && activeHotel && (
          <Polyline
            positions={[
              [userLocation.lat, userLocation.lng],
              [Number(activeHotel.latitude), Number(activeHotel.longitude)],
            ]}
            pathOptions={{ color: '#1a56db', weight: 3, dashArray: '6 8', opacity: 0.85 }}
          />
        )}

        {/* Hotel Price Pins */}
        {hotels.map((hotel) => {
          const isActive = hotel.id === activeHotelId;
          const distKm = userLocation
            ? calculateDistanceKm(userLocation.lat, userLocation.lng, Number(hotel.latitude), Number(hotel.longitude))
            : null;

          return (
            <Marker
              key={hotel.id}
              position={[Number(hotel.latitude), Number(hotel.longitude)]}
              icon={createPricePinIcon(hotel.price, isActive)}
              zIndexOffset={isActive ? 1000 : 0}
              eventHandlers={{
                mouseover: () => onSelectHotel && onSelectHotel(hotel.id),
                mouseout: () => onSelectHotel && onSelectHotel(null),
                click: () => onSelectHotel && onSelectHotel(hotel.id),
              }}
            >
              {/* Hover Tooltip showing Hotel Name + Price + Distance */}
              <Tooltip direction="top" offset={[0, -16]} opacity={1} className="hotel-hover-tooltip">
                <div className="tooltip-hotel-name">{hotel.title}</div>
                <div className="tooltip-hotel-sub">
                  ₹{Number(hotel.price).toLocaleString('en-IN')}/night
                  {distKm !== null ? ` · ${formatDistance(distKm)}` : ''}
                </div>
              </Tooltip>

              <Popup className="map-hotel-popup">
                <div className="map-popup-card" onClick={() => navigate(`/hotel/${hotel.id}`)}>
                  <img
                    src={resolveImageUrl(hotel.image)}
                    alt={`${hotel.title} preview`}
                    className="map-popup-img"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=80';
                    }}
                  />
                  <div className="map-popup-info">
                    <div className="map-popup-title">{hotel.title}</div>
                    <div className="map-popup-price">
                      ₹{Number(hotel.price).toLocaleString('en-IN')}/night
                      {distKm !== null && (
                        <span className="map-popup-distance"> · {formatDistance(distKm)}</span>
                      )}
                    </div>
                    <button type="button" className="map-popup-btn">
                      View Details →
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

export default SplitMap;
