export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export function resolveImageUrl(image) {
  if (!image) return '';
  if (image.startsWith('/uploads/')) {
    return `${API_BASE_URL}${image}`;
  }
  return image;
}
