import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Helmet } from 'react-helmet-async';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fetchHotelById } from '../../store/hotelsSlice';
import { resolveImageUrl } from '../../api/hotelsApi';
import { calculateDistanceKm, formatDistance, useUserLocation } from '../../utils/geo';
import './HotelDetailPage.css';

// Fix leaflet default marker icon (CRA webpack issue)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userLocationIcon = L.divIcon({
  className: 'detail-user-pin-wrapper',
  html: '<div class="detail-user-pin"><span class="detail-user-pulse"></span><span class="detail-user-dot"></span></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

function DetailMapController({ hotelPos, userLocation, showRouteView }) {
  const map = useMap();

  useEffect(() => {
    if (showRouteView && userLocation) {
      const bounds = L.latLngBounds([hotelPos, [userLocation.lat, userLocation.lng]]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13, animate: true });
    } else {
      map.setView(hotelPos, 13, { animate: true });
    }
  }, [hotelPos, userLocation, showRouteView, map]);

  return null;
}

function HotelDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { list, selectedHotel, loading } = useSelector((state) => state.hotels);
  const hotel =
    list.find((h) => h.id === Number(id)) ||
    (selectedHotel?.id === Number(id) ? selectedHotel : null);

  const { userLocation, geoStatus, geoError, requestLocation } = useUserLocation(true);
  const [showRouteView, setShowRouteView] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!hotel) {
      dispatch(fetchHotelById(id));
    }
  }, [id, hotel, dispatch]);

  if (loading && !hotel) {
    return (
      <div className="container detail-not-found">
        <p>Loading hotel details…</p>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="container detail-not-found">
        <div className="empty-icon">🏚️</div>
        <h2>Hotel Not Found</h2>
        <p>This hotel may have been deleted or doesn't exist.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          ← Back to List
        </button>
      </div>
    );
  }

  const position = [Number(hotel.latitude), Number(hotel.longitude)];
  const imageUrl = resolveImageUrl(hotel.image);
  const distanceKm = userLocation
    ? calculateDistanceKm(userLocation.lat, userLocation.lng, position[0], position[1])
    : null;

  const googleMapsUrl = userLocation
    ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${position[0]},${position[1]}`
    : `https://www.google.com/maps?q=${position[0]},${position[1]}`;

  return (
    <>
      <Helmet>
        <title>{hotel.title} | HotelHub</title>
        <meta name="description" content={hotel.description.substring(0, 160)} />
        <meta property="og:title" content={`${hotel.title} | HotelHub`} />
        <meta property="og:description" content={hotel.description.substring(0, 160)} />
        <meta property="og:image" content={imageUrl} />
      </Helmet>

      <div className="detail-page">
        {/* Hero Image */}
        <div className="detail-hero">
          <img
            src={imageUrl}
            alt={`${hotel.title} - exterior view`}
            className="detail-hero-img"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80';
            }}
          />
          <div className="detail-hero-overlay">
            <div className="container">
              <button className="detail-back-btn" onClick={() => navigate(-1)} aria-label="Go back">
                ← Back
              </button>
              <h1 className="detail-title">{hotel.title}</h1>
              <div className="detail-hero-meta">
                <span className="detail-price-badge">
                  ₹{Number(hotel.price).toLocaleString('en-IN')}<span>/night</span>
                </span>
                <span className="detail-location-badge">
                  📍 {Number(hotel.latitude).toFixed(4)}, {Number(hotel.longitude).toFixed(4)}
                </span>
                {distanceKm !== null && (
                  <span className="detail-location-badge">
                    📏 {formatDistance(distanceKm)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="container">
          <div className="detail-layout">
            {/* Left: Info */}
            <div className="detail-info">
              <section className="detail-card">
                <h2 className="detail-section-title">About this Hotel</h2>
                <p className="detail-description">{hotel.description}</p>
              </section>

              <section className="detail-card detail-specs">
                <h2 className="detail-section-title">Hotel Details</h2>
                <div className="spec-grid">
                  <div className="spec-item">
                    <span className="spec-icon">💰</span>
                    <div>
                      <span className="spec-label">Price per Night</span>
                      <span className="spec-value">₹{Number(hotel.price).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                  <div className="spec-item">
                    <span className="spec-icon">🌐</span>
                    <div>
                      <span className="spec-label">Latitude</span>
                      <span className="spec-value">{hotel.latitude}</span>
                    </div>
                  </div>
                  <div className="spec-item">
                    <span className="spec-icon">🌐</span>
                    <div>
                      <span className="spec-label">Longitude</span>
                      <span className="spec-value">{hotel.longitude}</span>
                    </div>
                  </div>
                  <div className="spec-item">
                    <span className="spec-icon">📏</span>
                    <div>
                      <span className="spec-label">From Your Location</span>
                      <span className="spec-value">
                        {distanceKm !== null ? formatDistance(distanceKm) : geoStatus === 'loading' ? 'Locating…' : 'Enable GPS'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Actions */}
              <div className="detail-actions">
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => navigate(`/edit/${hotel.id}`)}
                >
                  ✏️ Edit Hotel
                </button>
                <button className="btn btn-ghost btn-lg" onClick={() => navigate('/')}>
                  ← All Hotels
                </button>
              </div>
            </div>

            {/* Right: Map with Geolocation API */}
            <div className="detail-map-section">
              <section className="detail-card detail-map-card">
                <div className="detail-map-header">
                  <h2 className="detail-section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
                    📍 Location & Route
                  </h2>
                  <div className="detail-map-controls">
                    {userLocation ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setShowRouteView((v) => !v)}
                      >
                        {showRouteView ? '🎯 Focus Hotel' : '🗺️ Show From Me'}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-outline btn-sm" onClick={requestLocation}>
                        {geoStatus === 'loading' ? '⏳ Locating…' : '📍 Detect My Location'}
                      </button>
                    )}
                  </div>
                </div>

                {geoStatus === 'denied' && (
                  <p className="detail-geo-note">{geoError}</p>
                )}

                <div className="map-container">
                  <MapContainer
                    center={position}
                    zoom={13}
                    style={{ height: '100%', width: '100%', borderRadius: '8px' }}
                    scrollWheelZoom={true}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <DetailMapController
                      hotelPos={position}
                      userLocation={userLocation}
                      showRouteView={showRouteView}
                    />

                    {/* User's Current Location Marker + Line */}
                    {userLocation && (
                      <>
                        <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
                          <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                            <strong>📍 Your Current Location</strong>
                          </Tooltip>
                          <Popup>
                            <strong>📍 Your Current Location</strong>
                            <br />
                            <small>{userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</small>
                          </Popup>
                        </Marker>

                        <Polyline
                          positions={[
                            [userLocation.lat, userLocation.lng],
                            position,
                          ]}
                          pathOptions={{ color: '#1a56db', weight: 3, dashArray: '6 8', opacity: 0.85 }}
                        />
                      </>
                    )}

                    {/* Hotel Marker */}
                    <Marker position={position}>
                      <Tooltip direction="top" offset={[0, -28]} opacity={1} permanent>
                        <strong>{hotel.title}</strong>
                      </Tooltip>
                      <Popup>
                        <strong>{hotel.title}</strong>
                        <br />
                        ₹{Number(hotel.price).toLocaleString('en-IN')}/night
                        {distanceKm !== null && (
                          <>
                            <br />
                            <span>📏 {formatDistance(distanceKm)}</span>
                          </>
                        )}
                      </Popup>
                    </Marker>
                  </MapContainer>
                </div>

                <div className="map-coords">
                  <span>
                    {distanceKm !== null
                      ? `📏 ${formatDistance(distanceKm)} from your GPS location`
                      : `🌐 ${Number(hotel.latitude).toFixed(4)}, ${Number(hotel.longitude).toFixed(4)}`}
                  </span>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-open-link"
                  >
                    {userLocation ? 'Get Directions in Google Maps ↗' : 'Open in Google Maps ↗'}
                  </a>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default HotelDetailPage;
