import React, { useState, useEffect } from 'react';
import { Box, Button, Typography, Chip, Paper, Dialog, DialogTitle, DialogContent,
         DialogActions, TextField, Alert, Grid, IconButton } from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { apiGetTags, apiCreateTag, apiUpdateTag, apiDeleteTag } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

export default function TagsPage() {
  const [tags,    setTags]    = useState([]);
  const [modal,   setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form,    setForm]    = useState({ name:'', description:'' });
  const [error,   setError]   = useState('');
  const [delId,   setDelId]   = useState(null);

  const load = () => apiGetTags().then((r) => setTags(r.data.data));
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm({ name:'', description:'' }); setError(''); setModal(true); };
  const openEdit   = (t)  => { setEditing(t); setForm({ name:t.name, description:t.description||'' }); setError(''); setModal(true); };

  const handleSubmit = async () => {
    try {
      if (editing) await apiUpdateTag(editing.tag_id, form);
      else          await apiCreateTag(form);
      setModal(false); load();
    } catch (err) { setError(err.response?.data?.message || 'Error'); }
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Tags</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate} sx={{ bgcolor:'#1e2a3a' }}>Add Tag</Button>
      </Box>

      <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
        <Box sx={{ display:'flex', flexWrap:'wrap', gap:1 }}>
          {tags.map((t) => (
            <Box key={t.tag_id} sx={{ display:'flex', alignItems:'center', gap:0.5,
              border:'1px solid #e0e0e0', borderRadius:4, px:1.5, py:0.5, bgcolor:'#fafafa' }}>
              <Typography variant="body2" fontWeight={500}>{t.name}</Typography>
              <Typography variant="caption" color="text.secondary">({t.post_count})</Typography>
              <IconButton size="small" onClick={() => openEdit(t)} sx={{ p:0.2 }}><Edit sx={{ fontSize:14 }} /></IconButton>
              <IconButton size="small" color="error" onClick={() => setDelId(t.tag_id)} sx={{ p:0.2 }}><Delete sx={{ fontSize:14 }} /></IconButton>
            </Box>
          ))}
          {tags.length === 0 && <Typography color="text.secondary">No tags yet.</Typography>}
        </Box>
      </Paper>

      <Dialog open={modal} onClose={() => setModal(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editing ? 'Edit Tag' : 'Add Tag'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
          <TextField fullWidth label="Name" required margin="normal"
            value={form.name} onChange={(e) => setForm({ ...form, name:e.target.value })} />
          <TextField fullWidth label="Description" margin="normal"
            value={form.description} onChange={(e) => setForm({ ...form, description:e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModal(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} sx={{ bgcolor:'#1e2a3a' }}>
            {editing ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!delId} title="Delete Tag" message="Delete this tag?"
        onConfirm={async () => { await apiDeleteTag(delId); setDelId(null); load(); }}
        onClose={() => setDelId(null)} />
    </Box>
  );
}
