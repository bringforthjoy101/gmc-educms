import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Paper, Alert, Divider, Avatar } from '@mui/material';
import { apiUpdateProfile, apiChangePassword } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState({
    first_name: user?.first_name || '', last_name: user?.last_name || '', bio: user?.bio || '',
  });
  const [pw,     setPw]     = useState({ currentPassword:'', newPassword:'', confirm:'' });
  const [msg,    setMsg]    = useState('');
  const [err,    setErr]    = useState('');
  const [pwMsg,  setPwMsg]  = useState('');
  const [pwErr,  setPwErr]  = useState('');

  const handleProfileSave = async () => {
    setMsg(''); setErr('');
    try {
      const r = await apiUpdateProfile(profile);
      login(localStorage.getItem('token'), r.data.user);
      setMsg('Profile updated successfully');
    } catch (e) { setErr(e.response?.data?.message || 'Update failed'); }
  };

  const handlePasswordChange = async () => {
    setPwMsg(''); setPwErr('');
    if (pw.newPassword !== pw.confirm) return setPwErr('Passwords do not match');
    try {
      await apiChangePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPwMsg('Password changed successfully');
      setPw({ currentPassword:'', newPassword:'', confirm:'' });
    } catch (e) { setPwErr(e.response?.data?.message || 'Failed'); }
  };

  return (
    <Box sx={{ maxWidth:600 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>Profile</Typography>

      <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:3, mb:3 }}>
        <Box sx={{ display:'flex', alignItems:'center', gap:2, mb:3 }}>
          <Avatar sx={{ width:64, height:64, bgcolor:'#1e2a3a', fontSize:'1.5rem' }}>
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </Avatar>
          <Box>
            <Typography fontWeight={700}>{user?.first_name} {user?.last_name}</Typography>
            <Typography variant="body2" color="text.secondary">@{user?.username} · {user?.role}</Typography>
          </Box>
        </Box>

        {msg && <Alert severity="success" sx={{ mb:2 }}>{msg}</Alert>}
        {err && <Alert severity="error"   sx={{ mb:2 }}>{err}</Alert>}

        <Box sx={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:2 }}>
          <TextField label="First Name" value={profile.first_name}
            onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} />
          <TextField label="Last Name" value={profile.last_name}
            onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} />
        </Box>
        <TextField fullWidth multiline rows={3} label="Bio" sx={{ mt:2 }}
          value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
        <Button variant="contained" onClick={handleProfileSave} sx={{ mt:2, bgcolor:'#1e2a3a' }}>
          Save Changes
        </Button>
      </Paper>

      <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:3 }}>
        <Typography variant="h6" fontWeight={600} gutterBottom>Change Password</Typography>
        {pwMsg && <Alert severity="success" sx={{ mb:2 }}>{pwMsg}</Alert>}
        {pwErr && <Alert severity="error"   sx={{ mb:2 }}>{pwErr}</Alert>}
        <TextField fullWidth type="password" label="Current Password" sx={{ mb:2 }}
          value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        <TextField fullWidth type="password" label="New Password" sx={{ mb:2 }}
          value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        <TextField fullWidth type="password" label="Confirm New Password" sx={{ mb:2 }}
          value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        <Button variant="contained" color="error" onClick={handlePasswordChange}>
          Change Password
        </Button>
      </Paper>
    </Box>
  );
}
