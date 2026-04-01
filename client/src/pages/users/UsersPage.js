import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead,
         TableRow, Paper, IconButton, Chip, Select, MenuItem, TextField,
         Dialog, DialogTitle, DialogContent, DialogActions, Button,
         FormControl, InputLabel, Pagination, CircularProgress, Alert, Switch } from '@mui/material';
import { Edit, Delete } from '@mui/icons-material';
import { apiGetUsers, apiUpdateUser, apiDeleteUser } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';

const ROLE_COLOR = { admin:'error', editor:'warning', author:'info', subscriber:'default' };

export default function UsersPage() {
  const [users,   setUsers]   = useState([]);
  const [pages,   setPages]   = useState(1);
  const [page,    setPage]    = useState(1);
  const [search,  setSearch]  = useState('');
  const [loading, setLoading] = useState(true);
  const [editUser,setEditUser]= useState(null);
  const [delId,   setDelId]   = useState(null);
  const [error,   setError]   = useState('');
  const { user: currentUser } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiGetUsers({ page, limit:15, search });
      setUsers(r.data.data);
      setPages(r.data.totalPages);
    } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const handleUpdate = async () => {
    setError('');
    try {
      await apiUpdateUser(editUser.user_id, { role: editUser.role, is_active: editUser.is_active });
      setEditUser(null);
      load();
    } catch (err) { setError(err.response?.data?.message || 'Update failed'); }
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Users</Typography>
        <TextField size="small" placeholder="Search users…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} sx={{ minWidth:250 }} />
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
        <Table>
          <TableHead sx={{ bgcolor:'#f5f6fa' }}>
            <TableRow>
              {['Name','Email','Role','Status','Joined','Actions'].map((h) =>
                <TableCell key={h} sx={{ fontWeight:700 }}>{h}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py:4 }}><CircularProgress size={28} /></TableCell></TableRow>
            ) : users.map((u) => (
              <TableRow key={u.user_id} hover>
                <TableCell>{u.first_name} {u.last_name}<br/><Typography variant="caption" color="text.secondary">@{u.username}</Typography></TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell><Chip label={u.role} size="small" color={ROLE_COLOR[u.role]} /></TableCell>
                <TableCell><Chip label={u.is_active ? 'Active' : 'Inactive'} size="small" color={u.is_active ? 'success' : 'default'} /></TableCell>
                <TableCell><Typography variant="caption">{new Date(u.created_at).toLocaleDateString()}</Typography></TableCell>
                <TableCell>
                  {u.user_id !== currentUser?.user_id && (
                    <>
                      <IconButton size="small" onClick={() => setEditUser({ ...u })}><Edit fontSize="small"/></IconButton>
                      <IconButton size="small" color="error" onClick={() => setDelId(u.user_id)}><Delete fontSize="small"/></IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {pages > 1 && (
        <Box sx={{ display:'flex', justifyContent:'center', mt:2 }}>
          <Pagination count={pages} page={page} onChange={(_, v) => setPage(v)} />
        </Box>
      )}

      {/* Edit user dialog */}
      <Dialog open={!!editUser} onClose={() => setEditUser(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Edit User — @{editUser?.username}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
          <FormControl fullWidth margin="normal">
            <InputLabel>Role</InputLabel>
            <Select value={editUser?.role || 'subscriber'} label="Role"
              onChange={(e) => setEditUser((u) => ({ ...u, role: e.target.value }))}>
              {['admin','editor','author','subscriber'].map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </Select>
          </FormControl>
          <Box sx={{ display:'flex', alignItems:'center', gap:1, mt:1 }}>
            <Typography variant="body2">Active</Typography>
            <Switch checked={editUser?.is_active ?? true}
              onChange={(e) => setEditUser((u) => ({ ...u, is_active: e.target.checked }))} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditUser(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdate} sx={{ bgcolor:'#1e2a3a' }}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!delId} title="Delete User" message="Permanently delete this user?"
        onConfirm={async () => { await apiDeleteUser(delId); setDelId(null); load(); }}
        onClose={() => setDelId(null)} />
    </Box>
  );
}
