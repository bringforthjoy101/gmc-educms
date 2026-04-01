import React, { useState, useEffect } from 'react';
import { Box, Button, Typography, Table, TableBody, TableCell, TableContainer,
         TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent,
         DialogActions, TextField, Alert } from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { apiGetCategories, apiCreateCategory, apiUpdateCategory, apiDeleteCategory } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

const EMPTY = { name:'', description:'' };

export default function CategoriesPage() {
  const [cats,    setCats]    = useState([]);
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState(EMPTY);
  const [error,   setError]   = useState('');
  const [delId,   setDelId]   = useState(null);

  const load = () => apiGetCategories().then((r) => setCats(r.data.data));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setError(''); setModal(true); };
  const openEdit   = (c)  => { setEditing(c); setForm({ name:c.name, description:c.description||'' }); setError(''); setModal(true); };

  const handleSubmit = async () => {
    setError('');
    try {
      if (editing) await apiUpdateCategory(editing.category_id, form);
      else          await apiCreateCategory(form);
      setModal(false); load();
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Categories</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate} sx={{ bgcolor:'#1e2a3a' }}>Add Category</Button>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
        <Table>
          <TableHead sx={{ bgcolor:'#f5f6fa' }}>
            <TableRow>
              {['Name','Slug','Posts','Description','Actions'].map((h) => <TableCell key={h} sx={{ fontWeight:700 }}>{h}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {cats.map((c) => (
              <TableRow key={c.category_id} hover>
                <TableCell fontWeight={500}>{c.name}</TableCell>
                <TableCell><code>{c.slug}</code></TableCell>
                <TableCell>{c.post_count}</TableCell>
                <TableCell sx={{ maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.description}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => openEdit(c)}><Edit fontSize="small" /></IconButton>
                  <IconButton size="small" color="error" onClick={() => setDelId(c.category_id)}><Delete fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={modal} onClose={() => setModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Category' : 'Add Category'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
          <TextField fullWidth label="Name" required margin="normal" value={form.name} onChange={(e) => setForm({ ...form, name:e.target.value })} />
          <TextField fullWidth multiline rows={3} label="Description" margin="normal" value={form.description} onChange={(e) => setForm({ ...form, description:e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} sx={{ bgcolor:'#1e2a3a' }}>
            {editing ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!delId} title="Delete Category"
        message="Delete this category? Posts in it will become uncategorized."
        onConfirm={async () => { await apiDeleteCategory(delId); setDelId(null); load(); }}
        onClose={() => setDelId(null)} />
    </Box>
  );
}
