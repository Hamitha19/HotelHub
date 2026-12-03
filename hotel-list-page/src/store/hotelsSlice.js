import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { API_BASE_URL } from '../api/hotelsApi';

export const ITEMS_PER_PAGE = 6;

export function makePageCacheKey({ title = '', minPrice = '', maxPrice = '', page = 1 }) {
  return `${title.trim().toLowerCase()}|${minPrice}|${maxPrice}|${page}`;
}

export const fetchHotels = createAsyncThunk(
  'hotels/fetchHotels',
  async (
    { title = '', minPrice = '', maxPrice = '', page = 1, limit = ITEMS_PER_PAGE } = {},
    { rejectWithValue }
  ) => {
    try {
      const offset = (page - 1) * limit;
      const params = new URLSearchParams();
      if (title.trim()) params.append('title', title.trim());
      if (minPrice !== '') params.append('minPrice', minPrice);
      if (maxPrice !== '') params.append('maxPrice', maxPrice);
      params.append('offset', String(offset));
      params.append('limit', String(limit));

      const res = await fetch(`${API_BASE_URL}/api/hotels?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message || 'Failed to load hotels.');
      return {
        ...data,
        cacheKey: makePageCacheKey({ title, minPrice, maxPrice, page }),
      };
    } catch (err) {
      return rejectWithValue(`Cannot reach backend at ${API_BASE_URL}. Make sure Express & PostgreSQL are running.`);
    }
  }
);

export const fetchHotelById = createAsyncThunk(
  'hotels/fetchHotelById',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/hotels/${id}`);
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message || 'Hotel not found.');
      return data;
    } catch (err) {
      return rejectWithValue(`Cannot reach backend at ${API_BASE_URL}.`);
    }
  }
);

export const createHotel = createAsyncThunk(
  'hotels/createHotel',
  async (formData, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/hotels`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message || 'Failed to add hotel.');
      return data;
    } catch (err) {
      return rejectWithValue(`Cannot reach backend at ${API_BASE_URL}.`);
    }
  }
);

export const editHotel = createAsyncThunk(
  'hotels/editHotel',
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/hotels/${id}`, {
        method: 'PUT',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message || 'Failed to update hotel.');
      return data;
    } catch (err) {
      return rejectWithValue(`Cannot reach backend at ${API_BASE_URL}.`);
    }
  }
);

export const removeHotel = createAsyncThunk(
  'hotels/removeHotel',
  async (id, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/hotels/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message || 'Failed to delete hotel.');
      return id;
    } catch (err) {
      return rejectWithValue(`Cannot reach backend at ${API_BASE_URL}.`);
    }
  }
);

const hotelsSlice = createSlice({
  name: 'hotels',
  initialState: {
    list: [],
    total: 0,
    filters: { title: '', minPrice: '', maxPrice: '' },
    currentPage: 1,
    pagesCache: {},
    selectedHotel: null,
    loading: false,
    error: null,
  },
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.currentPage = 1;
    },
    clearFilters: (state) => {
      state.filters = { title: '', minPrice: '', maxPrice: '' };
      state.currentPage = 1;
    },
    setCurrentPage: (state, action) => {
      state.currentPage = action.payload;
    },
    applyCachedPage: (state, action) => {
      const cached = state.pagesCache[action.payload];
      if (cached) {
        state.list = cached.hotels;
        state.total = cached.total;
        state.loading = false;
        state.error = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHotels.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHotels.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.hotels;
        state.total = action.payload.total;
        state.pagesCache[action.payload.cacheKey] = {
          hotels: action.payload.hotels,
          total: action.payload.total,
        };
      })
      .addCase(fetchHotels.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchHotelById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchHotelById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedHotel = action.payload;
      })
      .addCase(fetchHotelById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createHotel.fulfilled, (state, action) => {
        state.pagesCache = {};
        state.currentPage = 1;
        state.list.unshift(action.payload);
        state.total += 1;
      })
      .addCase(editHotel.fulfilled, (state, action) => {
        state.pagesCache = {};
        const index = state.list.findIndex((h) => h.id === action.payload.id);
        if (index !== -1) state.list[index] = action.payload;
        if (state.selectedHotel?.id === action.payload.id) {
          state.selectedHotel = action.payload;
        }
      })
      .addCase(removeHotel.fulfilled, (state, action) => {
        state.pagesCache = {};
        state.list = state.list.filter((h) => h.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        if (state.selectedHotel?.id === action.payload) {
          state.selectedHotel = null;
        }
      });
  },
});

export const { setFilters, clearFilters, setCurrentPage, applyCachedPage } = hotelsSlice.actions;
export default hotelsSlice.reducer;
