import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import HotelCard from '../../components/HotelCard/HotelCard';
import Pagination from '../../components/Pagination/Pagination';
import Modal from '../../components/Modal/Modal';
import Toast from '../../components/Toast/Toast';
import {
  ITEMS_PER_PAGE,
  makePageCacheKey,
  fetchHotels,
  removeHotel,
  setFilters,
  clearFilters,
  setCurrentPage,
  applyCachedPage,
} from '../../store/hotelsSlice';
import './HotelListPage.css';

function HotelListPage() {
  const {
    list: hotels,
    total,
    filters,
    currentPage,
    pagesCache,
    loading,
    error,
  } = useSelector((state) => state.hotels);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState(filters.title);
  const [minPrice, setMinPrice] = useState(filters.minPrice);
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice);
  const [hotelToDelete, setHotelToDelete] = useState(null);
  const [toast, setToast] = useState(null);
  const isFirstRender = useRef(true);

  // Debounce local filter input edits -> Redux filters
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (
      searchText === filters.title &&
      minPrice === filters.minPrice &&
      maxPrice === filters.maxPrice
    ) {
      return;
    }
    const timer = setTimeout(() => {
      dispatch(setFilters({ title: searchText, minPrice, maxPrice }));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchText, minPrice, maxPrice, filters.title, filters.minPrice, filters.maxPrice, dispatch]);

  const cacheKey = makePageCacheKey({
    title: filters.title,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    page: currentPage,
  });

  // Load from Redux cache immediately if available; fetch only on cache miss
  useEffect(() => {
    if (pagesCache[cacheKey]) {
      dispatch(applyCachedPage(cacheKey));
      return;
    }
    dispatch(
      fetchHotels({
        title: filters.title,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      })
    );
  }, [cacheKey, pagesCache, filters.title, filters.minPrice, filters.maxPrice, currentPage, dispatch]);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const handleEdit = useCallback((hotel) => {
    navigate(`/edit/${hotel.id}`);
  }, [navigate]);

  const handleDeleteRequest = useCallback((hotel) => {
    setHotelToDelete(hotel);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!hotelToDelete) return;
    const deletedTitle = hotelToDelete.title;
    try {
      await dispatch(removeHotel(hotelToDelete.id)).unwrap();
      setHotelToDelete(null);
      setToast({ message: `"${deletedTitle}" was deleted successfully.`, type: 'success' });
      const nextPage = hotels.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      if (nextPage !== currentPage) {
        dispatch(setCurrentPage(nextPage));
      } else {
        dispatch(
          fetchHotels({
            title: filters.title,
            minPrice: filters.minPrice,
            maxPrice: filters.maxPrice,
            page: nextPage,
            limit: ITEMS_PER_PAGE,
          })
        );
      }
    } catch (errMsg) {
      setHotelToDelete(null);
      setToast({ message: errMsg || 'Failed to delete hotel.', type: 'error' });
    }
  };

  const handleClearFilters = () => {
    setSearchText('');
    setMinPrice('');
    setMaxPrice('');
    dispatch(clearFilters());
  };

  const handleRetry = () => {
    dispatch(
      fetchHotels({
        title: filters.title,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      })
    );
  };

  const hasFilters = searchText || minPrice || maxPrice;

  return (
    <>
      <Helmet>
        <title>HotelHub — Browse Hotels</title>
        <meta
          name="description"
          content="Browse and discover hotels across India. Search by name, filter by price, and find your perfect stay."
        />
        <meta property="og:title" content="HotelHub — Browse Hotels" />
        <meta
          property="og:description"
          content="Discover top-rated hotels across India with detailed listings, photos, and prices."
        />
      </Helmet>

      <div className="container">
        {/* Header */}
        <div className="page-header">
          <h1>🏨 Discover Hotels</h1>
          <p>Find the perfect place to stay from our curated selection of {total} hotels.</p>
        </div>

        {/* Filters Bar */}
        <div className="filters-bar">
          <div className="filter-search-wrap">
            <span className="filter-search-icon">🔍</span>
            <input
              type="text"
              className="filter-input filter-search"
              placeholder="Search by hotel name…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search hotels by name"
            />
          </div>

          <div className="filter-price-wrap">
            <input
              type="number"
              className="filter-input filter-price"
              placeholder="Min ₹"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              min="0"
              aria-label="Minimum price filter"
            />
            <span className="filter-price-dash">—</span>
            <input
              type="number"
              className="filter-input filter-price"
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              min="0"
              aria-label="Maximum price filter"
            />
          </div>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearFilters}>
              ✕ Clear
            </button>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="api-error-banner" role="alert">
            <span>⚠️ {error}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleRetry}>
              Retry
            </button>
          </div>
        )}

        {/* Results info */}
        <div className="results-info">
          {loading && hotels.length === 0 ? (
            <span>Loading hotels…</span>
          ) : hasFilters ? (
            <span>Showing <strong>{total}</strong> result{total !== 1 ? 's' : ''}{loading ? ' (updating…)' : ''}</span>
          ) : (
            <span><strong>{total}</strong> hotels available{loading ? ' (updating…)' : ''}</span>
          )}
        </div>

        {/* Grid */}
        {hotels.length > 0 ? (
          <div className={`hotel-grid ${loading ? 'is-loading' : ''}`}>
            {hotels.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                onEdit={handleEdit}
                onDelete={handleDeleteRequest}
              />
            ))}
          </div>
        ) : !loading ? (
          <div className="empty-state">
            <div className="empty-icon">🏚️</div>
            <h3>{error ? 'Backend Not Connected' : 'No hotels found'}</h3>
            <p>{error ? 'Start the Express server and PostgreSQL database, then click Retry.' : 'Try adjusting your search or filter criteria.'}</p>
            {hasFilters && (
              <button type="button" className="btn btn-primary" onClick={handleClearFilters} style={{ marginTop: 16 }}>
                Clear Filters
              </button>
            )}
          </div>
        ) : null}

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            dispatch(setCurrentPage(page));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={!!hotelToDelete}
        onClose={() => setHotelToDelete(null)}
        title="Delete Hotel"
      >
        <div className="delete-modal-body">
          <div className="delete-modal-icon">🗑️</div>
          <p className="delete-modal-text">
            Are you sure you want to delete <strong>"{hotelToDelete?.title}"</strong>?
            <br />
            <span className="delete-modal-subtext">This action cannot be undone.</span>
          </p>
          <div className="delete-modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setHotelToDelete(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
              Yes, Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}

export default HotelListPage;
