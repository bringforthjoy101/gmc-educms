import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const apiLogin    = (d) => api.post('/auth/login', d);
export const apiRegister = (d) => api.post('/auth/register', d);
export const apiGetMe    = ()  => api.get('/auth/me');
export const apiUpdateProfile  = (d) => api.put('/auth/profile', d);
export const apiChangePassword = (d) => api.put('/auth/change-password', d);

// Posts
export const apiGetPosts    = (p) => api.get('/posts', { params: p });
export const apiGetPost     = (slug) => api.get(`/posts/${slug}`);
export const apiCreatePost  = (d) => api.post('/posts', d);
export const apiUpdatePost  = (id, d) => api.put(`/posts/${id}`, d);
export const apiDeletePost  = (id) => api.delete(`/posts/${id}`);

// Categories
export const apiGetCategories   = () => api.get('/categories');
export const apiCreateCategory  = (d) => api.post('/categories', d);
export const apiUpdateCategory  = (id, d) => api.put(`/categories/${id}`, d);
export const apiDeleteCategory  = (id) => api.delete(`/categories/${id}`);

// Tags
export const apiGetTags    = () => api.get('/tags');
export const apiCreateTag  = (d) => api.post('/tags', d);
export const apiUpdateTag  = (id, d) => api.put(`/tags/${id}`, d);
export const apiDeleteTag  = (id) => api.delete(`/tags/${id}`);

// Comments
export const apiGetAllComments    = (p) => api.get('/comments/all', { params: p });
export const apiModerateComment   = (id, status) => api.put(`/comments/${id}/status`, { status });
export const apiDeleteComment     = (id) => api.delete(`/comments/${id}`);

// Media
export const apiGetMedia    = (p) => api.get('/media', { params: p });
export const apiUploadMedia = (formData) => api.post('/media/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const apiDeleteMedia = (id) => api.delete(`/media/${id}`);
export const apiUpdateMedia = (id, d) => api.put(`/media/${id}`, d);

// Users
export const apiGetUsers   = (p) => api.get('/users', { params: p });
export const apiGetUser    = (id) => api.get(`/users/${id}`);
export const apiUpdateUser = (id, d) => api.put(`/users/${id}`, d);
export const apiDeleteUser = (id) => api.delete(`/users/${id}`);
export const apiGetAnalytics = () => api.get('/users/analytics');

export default api;
