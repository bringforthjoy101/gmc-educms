import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';

import LoginPage      from './pages/auth/LoginPage';
import ProfilePage    from './pages/auth/ProfilePage';
import Dashboard      from './pages/Dashboard';
import PostsPage      from './pages/posts/PostsPage';
import PostEditor     from './pages/posts/PostEditor';
import CategoriesPage from './pages/categories/CategoriesPage';
import TagsPage       from './pages/tags/TagsPage';
import CommentsPage   from './pages/comments/CommentsPage';
import MediaPage      from './pages/media/MediaPage';
import UsersPage      from './pages/users/UsersPage';

const theme = createTheme({
  typography: { fontFamily: "'Segoe UI', system-ui, sans-serif" },
  palette:    { primary: { main: '#1e2a3a' } },
});

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user)   return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return null;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />

      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />

      <Route path="/posts"         element={<PrivateRoute roles={['admin','editor','author']}><PostsPage /></PrivateRoute>} />
      <Route path="/posts/new"     element={<PrivateRoute roles={['admin','editor','author']}><PostEditor /></PrivateRoute>} />
      <Route path="/posts/:id/edit" element={<PrivateRoute roles={['admin','editor','author']}><PostEditor /></PrivateRoute>} />

      <Route path="/categories" element={<PrivateRoute roles={['admin','editor']}><CategoriesPage /></PrivateRoute>} />
      <Route path="/tags"       element={<PrivateRoute roles={['admin','editor']}><TagsPage /></PrivateRoute>} />
      <Route path="/comments"   element={<PrivateRoute roles={['admin','editor']}><CommentsPage /></PrivateRoute>} />
      <Route path="/media"      element={<PrivateRoute roles={['admin','editor','author']}><MediaPage /></PrivateRoute>} />
      <Route path="/users"      element={<PrivateRoute roles={['admin']}><UsersPage /></PrivateRoute>} />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
