import React, { useState } from 'react';
import { Box, Card, CardContent, TextField, Button, Typography, Alert, InputAdornment, IconButton } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { apiLogin } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const [form,    setForm]    = useState({ email:'', password:'' });
  const [showPw,  setShowPw]  = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const r = await apiLogin(form);
      login(r.data.token, r.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', bgcolor:'#1e2a3a' }}>
      <Card sx={{ width:'100%', maxWidth:420, borderRadius:3 }} elevation={8}>
        <CardContent sx={{ p:4 }}>
          <Typography variant="h4" fontWeight={800} color="#1e2a3a" align="center" gutterBottom>EduCMS</Typography>
          <Typography variant="body2" color="text.secondary" align="center" sx={{ mb:3 }}>
            Educational Content Management System
          </Typography>
          {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
          <form onSubmit={handleSubmit}>
            <TextField fullWidth label="Email" type="email" required margin="normal"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <TextField fullWidth label="Password" required margin="normal"
              type={showPw ? 'text' : 'password'}
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              InputProps={{ endAdornment:
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPw(!showPw)}>{showPw ? <VisibilityOff/> : <Visibility/>}</IconButton>
                </InputAdornment>
              }} />
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
              sx={{ mt:2, bgcolor:'#1e2a3a', '&:hover':{ bgcolor:'#2d3f55' } }}>
              {loading ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>
          <Typography variant="caption" color="text.secondary" display="block" align="center" sx={{ mt:2 }}>
            Demo: admin@educms.com / admin123
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
