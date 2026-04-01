import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Button, Grid, Card, CardMedia, CardContent, CardActions,
         IconButton, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
         CircularProgress, Alert, Chip, Pagination } from '@mui/material';
import { Delete, CloudUpload, Edit } from '@mui/icons-material';
import { apiGetMedia, apiUploadMedia, apiDeleteMedia, apiUpdateMedia } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

export default function MediaPage() {
  const [media,   setMedia]   = useState([]);
  const [pages,   setPages]   = useState(1);
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(true);
  const [uploading,setUploading]=useState(false);
  const [error,   setError]   = useState('');
  const [delId,   setDelId]   = useState(null);
  const [editItem,setEditItem] = useState(null);
  const [altText, setAltText] = useState('');
  const fileRef = useRef();

  const load = async () => {
    setLoading(true);
    try {
      const r = await apiGetMedia({ page, limit: 20 });
      setMedia(r.data.data);
      setPages(r.data.totalPages);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page]);

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    setUploading(true); setError('');
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        await apiUploadMedia(fd);
      }
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally { setUploading(false); }
  };

  const handleUpdateAlt = async () => {
    await apiUpdateMedia(editItem.media_id, { alt_text: altText });
    setEditItem(null);
    load();
  };

  const isImage = (m) => m.file_type === 'image';

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Media Library</Typography>
        <Box>
          <input ref={fileRef} type="file" multiple accept="image/*,.pdf" hidden onChange={handleUpload} />
          <Button variant="contained" startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <CloudUpload />}
            onClick={() => fileRef.current.click()} disabled={uploading} sx={{ bgcolor:'#1e2a3a' }}>
            {uploading ? 'Uploading…' : 'Upload Files'}
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display:'flex', justifyContent:'center', pt:8 }}><CircularProgress /></Box>
      ) : (
        <Grid container spacing={2}>
          {media.map((m) => (
            <Grid item xs={12} sm={6} md={3} key={m.media_id}>
              <Card elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
                {isImage(m) ? (
                  <CardMedia component="img" height="140" image={m.file_path} alt={m.alt_text || m.original_name}
                    sx={{ objectFit:'cover' }} />
                ) : (
                  <Box sx={{ height:140, display:'flex', alignItems:'center', justifyContent:'center', bgcolor:'#f5f6fa' }}>
                    <Typography variant="body2" color="text.secondary">📄 PDF</Typography>
                  </Box>
                )}
                <CardContent sx={{ py:1 }}>
                  <Typography variant="caption" noWrap display="block">{m.original_name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {m.file_size ? `${(m.file_size / 1024).toFixed(1)} KB` : ''} · {m.uploader}
                  </Typography>
                </CardContent>
                <CardActions sx={{ pt:0 }}>
                  <IconButton size="small" onClick={() => { setEditItem(m); setAltText(m.alt_text || ''); }}>
                    <Edit fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => setDelId(m.media_id)}>
                    <Delete fontSize="small" />
                  </IconButton>
                  <Button size="small" href={m.file_path} target="_blank" sx={{ ml:'auto' }}>View</Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
          {media.length === 0 && (
            <Grid item xs={12}>
              <Typography align="center" color="text.secondary" sx={{ py:6 }}>
                No media yet. Upload your first file above.
              </Typography>
            </Grid>
          )}
        </Grid>
      )}

      {pages > 1 && (
        <Box sx={{ display:'flex', justifyContent:'center', mt:3 }}>
          <Pagination count={pages} page={page} onChange={(_, v) => setPage(v)} />
        </Box>
      )}

      {/* Edit alt text */}
      <Dialog open={!!editItem} onClose={() => setEditItem(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Edit Media</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Alt Text" value={altText} onChange={(e) => setAltText(e.target.value)} margin="normal" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditItem(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateAlt} sx={{ bgcolor:'#1e2a3a' }}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog open={!!delId} title="Delete Media" message="Delete this file from Cloudinary permanently?"
        onConfirm={async () => { await apiDeleteMedia(delId); setDelId(null); load(); }}
        onClose={() => setDelId(null)} />
    </Box>
  );
}
