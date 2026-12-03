import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import HotelForm from '../../components/HotelForm/HotelForm';
import Toast from '../../components/Toast/Toast';
import { createHotel, editHotel, fetchHotelById } from '../../store/hotelsSlice';
import './HotelFormPage.css';

function HotelFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { list: hotels, selectedHotel } = useSelector((state) => state.hotels);
  const existingHotel = isEdit
    ? hotels.find((h) => h.id === Number(id)) || (selectedHotel?.id === Number(id) ? selectedHotel : null)
    : null;

  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isEdit && !existingHotel) {
      dispatch(fetchHotelById(id)).unwrap().catch(() => navigate('/'));
    }
  }, [isEdit, id, existingHotel, dispatch, navigate]);

  const handleFormSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      if (isEdit) {
        await dispatch(editHotel({ id: Number(id), formData })).unwrap();
        setToast({ message: 'Hotel updated successfully!', type: 'success' });
      } else {
        await dispatch(createHotel(formData)).unwrap();
        setToast({ message: 'Hotel added successfully!', type: 'success' });
      }
      setTimeout(() => navigate('/'), 350);
    } catch (errMsg) {
      setToast({ message: errMsg || 'Failed to save hotel.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const pageTitle = isEdit ? `Edit — ${existingHotel?.title || 'Hotel'}` : 'Add New Hotel';

  return (
    <>
      <Helmet>
        <title>{pageTitle} | HotelHub</title>
        <meta
          name="description"
          content={isEdit ? `Edit hotel details for ${existingHotel?.title}` : 'Add a new hotel to HotelHub.'}
        />
      </Helmet>

      <div className="container">
        <div className="page-header">
          <div className="form-page-header-row">
            <div>
              <h1>{isEdit ? '✏️ Edit Hotel' : '➕ Add Hotel'}</h1>
              <p>{isEdit ? 'Update the hotel information below.' : 'Fill in the details to list a new hotel.'}</p>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>
              ← Back to List
            </button>
          </div>
        </div>

        <HotelForm
          initialHotel={existingHotel}
          isEdit={isEdit}
          isSubmitting={isSubmitting}
          onSubmit={handleFormSubmit}
          onCancel={() => navigate('/')}
        />
      </div>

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

export default HotelFormPage;
