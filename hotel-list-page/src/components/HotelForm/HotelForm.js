import React, { useState, useRef, useEffect } from 'react';
import { resolveImageUrl } from '../../api/hotelsApi';
import './HotelForm.css';

const INITIAL_FORM = {
  title: '',
  description: '',
  latitude: '',
  longitude: '',
  price: '',
  image: '',
};

const INITIAL_ERRORS = {
  title: '',
  description: '',
  latitude: '',
  longitude: '',
  price: '',
  image: '',
};

/**
 * Reusable Add/Edit Hotel Form component with field validation and image upload/URL preview.
 */
function HotelForm({ initialHotel = null, isEdit = false, isSubmitting = false, onSubmit, onCancel }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [imagePreview, setImagePreview] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageInputMode, setImageInputMode] = useState('upload'); // 'upload' | 'url'
  const fileRef = useRef(null);

  useEffect(() => {
    if (isEdit && initialHotel) {
      setForm({
        title: initialHotel.title,
        description: initialHotel.description,
        latitude: String(initialHotel.latitude),
        longitude: String(initialHotel.longitude),
        price: String(initialHotel.price),
        image: initialHotel.image,
      });
      setImagePreview(resolveImageUrl(initialHotel.image));
      setSelectedFile(null);
      setErrors(INITIAL_ERRORS);
      setImageInputMode(initialHotel.image?.startsWith('/uploads/') ? 'upload' : 'url');
    } else if (!isEdit) {
      setForm(INITIAL_FORM);
      setImagePreview('');
      setSelectedFile(null);
      setErrors(INITIAL_ERRORS);
    }
  }, [isEdit, initialHotel]);

  const validate = (data) => {
    const errs = { ...INITIAL_ERRORS };
    let valid = true;

    if (!data.title.trim()) {
      errs.title = 'Hotel name is required.';
      valid = false;
    } else if (data.title.trim().length < 3) {
      errs.title = 'Hotel name must be at least 3 characters.';
      valid = false;
    }

    if (!data.description.trim()) {
      errs.description = 'Description is required.';
      valid = false;
    } else if (data.description.trim().length < 20) {
      errs.description = 'Description must be at least 20 characters.';
      valid = false;
    }

    const lat = Number(data.latitude);
    if (data.latitude === '') {
      errs.latitude = 'Latitude is required.';
      valid = false;
    } else if (isNaN(lat) || lat < -90 || lat > 90) {
      errs.latitude = 'Latitude must be between -90 and 90.';
      valid = false;
    }

    const lng = Number(data.longitude);
    if (data.longitude === '') {
      errs.longitude = 'Longitude is required.';
      valid = false;
    } else if (isNaN(lng) || lng < -180 || lng > 180) {
      errs.longitude = 'Longitude must be between -180 and 180.';
      valid = false;
    }

    const price = Number(data.price);
    if (data.price === '') {
      errs.price = 'Price is required.';
      valid = false;
    } else if (isNaN(price) || price <= 0) {
      errs.price = 'Price must be a positive number.';
      valid = false;
    }

    if (!selectedFile && !data.image && !imagePreview) {
      errs.image = 'Please provide a hotel image (upload or URL).';
      valid = false;
    }

    return { errs, valid };
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleImageUrl = (e) => {
    const url = e.target.value;
    setSelectedFile(null);
    setForm((prev) => ({ ...prev, image: url }));
    setImagePreview(resolveImageUrl(url));
    if (errors.image) setErrors((prev) => ({ ...prev, image: '' }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image: 'Please select a valid image file.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image size must be less than 5MB.' }));
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target.result);
      if (errors.image) setErrors((prev) => ({ ...prev, image: '' }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const { errs, valid } = validate(form);
    setErrors(errs);
    if (!valid) return;

    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('description', form.description.trim());
    formData.append('latitude', String(Number(form.latitude)));
    formData.append('longitude', String(Number(form.longitude)));
    formData.append('price', String(Number(form.price)));

    if (selectedFile) {
      formData.append('image', selectedFile);
    } else {
      formData.append('image', form.image);
    }

    onSubmit(formData);
  };

  return (
    <form className="hotel-form" onSubmit={handleSubmit} noValidate>
      {/* Image Section */}
      <div className="form-section">
        <h2 className="form-section-title">Hotel Image</h2>

        <div className="image-mode-tabs">
          <button
            type="button"
            className={`image-mode-tab ${imageInputMode === 'upload' ? 'active' : ''}`}
            onClick={() => setImageInputMode('upload')}
          >
            📂 Upload File
          </button>
          <button
            type="button"
            className={`image-mode-tab ${imageInputMode === 'url' ? 'active' : ''}`}
            onClick={() => setImageInputMode('url')}
          >
            🔗 Image URL
          </button>
        </div>

        {imageInputMode === 'url' ? (
          <div className="form-field">
            <label className="form-label" htmlFor="imageUrl">Image URL</label>
            <input
              type="url"
              id="imageUrl"
              className={`form-input ${errors.image ? 'input-error' : ''}`}
              placeholder="https://example.com/hotel.jpg"
              value={form.image}
              onChange={handleImageUrl}
              aria-describedby={errors.image ? 'image-error' : undefined}
            />
            {errors.image && <span id="image-error" className="form-error">{errors.image}</span>}
          </div>
        ) : (
          <div className="form-field">
            <label className="form-label">Upload Image</label>
            <div
              className={`upload-drop-zone ${errors.image ? 'upload-error' : ''}`}
              onClick={() => fileRef.current.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file) {
                  handleFileChange({ target: { files: [file] } });
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') fileRef.current.click(); }}
              aria-label="Upload hotel image"
            >
              <span className="upload-icon">🖼️</span>
              <span className="upload-text">Click or drag & drop an image here</span>
              <span className="upload-subtext">PNG, JPG, WEBP up to 5MB (stored on Node.js server)</span>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              aria-label="Select hotel image file"
            />
            {errors.image && <span className="form-error">{errors.image}</span>}
          </div>
        )}

        {/* Preview */}
        {imagePreview && (
          <div className="image-preview-wrap">
            <img
              src={imagePreview}
              alt="Preview of hotel"
              className="image-preview"
              onError={() => setImagePreview('')}
            />
            <button
              type="button"
              className="image-preview-remove"
              onClick={() => { setImagePreview(''); setSelectedFile(null); setForm((p) => ({ ...p, image: '' })); }}
              aria-label="Remove image"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Basic Info Section */}
      <div className="form-section">
        <h2 className="form-section-title">Basic Information</h2>

        <div className="form-field">
          <label className="form-label" htmlFor="title">
            Hotel Name <span className="required">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            className={`form-input ${errors.title ? 'input-error' : ''}`}
            placeholder="e.g. The Grand Palace Hotel"
            value={form.title}
            onChange={handleChange}
            maxLength={120}
            aria-required="true"
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {errors.title && <span id="title-error" className="form-error">{errors.title}</span>}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="description">
            Description <span className="required">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            className={`form-input form-textarea ${errors.description ? 'input-error' : ''}`}
            placeholder="Describe the hotel, its amenities, location highlights…"
            value={form.description}
            onChange={handleChange}
            rows={5}
            aria-required="true"
            aria-describedby={errors.description ? 'desc-error' : undefined}
          />
          <div className="form-field-meta">
            {errors.description
              ? <span id="desc-error" className="form-error">{errors.description}</span>
              : <span className="form-hint">Minimum 20 characters</span>}
            <span className="char-count">{form.description.length}</span>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="price">
            Price per Night (₹) <span className="required">*</span>
          </label>
          <div className="input-prefix-wrap">
            <span className="input-prefix">₹</span>
            <input
              type="number"
              id="price"
              name="price"
              className={`form-input input-with-prefix ${errors.price ? 'input-error' : ''}`}
              placeholder="e.g. 250"
              value={form.price}
              onChange={handleChange}
              min="1"
              step="1"
              aria-required="true"
              aria-describedby={errors.price ? 'price-error' : undefined}
            />
          </div>
          {errors.price && <span id="price-error" className="form-error">{errors.price}</span>}
        </div>
      </div>

      {/* Location Section */}
      <div className="form-section">
        <h2 className="form-section-title">📍 Location Coordinates</h2>
        <p className="form-section-desc">
          Provide the GPS coordinates for the hotel. These are used to show the location on a map.
        </p>

        <div className="form-row">
          <div className="form-field">
            <label className="form-label" htmlFor="latitude">
              Latitude <span className="required">*</span>
            </label>
            <input
              type="number"
              id="latitude"
              name="latitude"
              className={`form-input ${errors.latitude ? 'input-error' : ''}`}
              placeholder="e.g. 28.6139"
              value={form.latitude}
              onChange={handleChange}
              step="any"
              min="-90"
              max="90"
              aria-required="true"
              aria-describedby={errors.latitude ? 'lat-error' : undefined}
            />
            {errors.latitude && <span id="lat-error" className="form-error">{errors.latitude}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="longitude">
              Longitude <span className="required">*</span>
            </label>
            <input
              type="number"
              id="longitude"
              name="longitude"
              className={`form-input ${errors.longitude ? 'input-error' : ''}`}
              placeholder="e.g. 77.2090"
              value={form.longitude}
              onChange={handleChange}
              step="any"
              min="-180"
              max="180"
              aria-required="true"
              aria-describedby={errors.longitude ? 'lng-error' : undefined}
            />
            {errors.longitude && <span id="lng-error" className="form-error">{errors.longitude}</span>}
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost btn-lg" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={isSubmitting}
        >
          {isSubmitting ? '⏳ Saving…' : (isEdit ? '💾 Save Changes' : '🚀 Add Hotel')}
        </button>
      </div>
    </form>
  );
}

export default HotelForm;
