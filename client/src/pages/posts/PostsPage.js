import React, { useState, useEffect, useCallback } from 'react';
import { Box, Button, Typography, Chip, IconButton, TextField, Select, MenuItem,
         FormControl, InputLabel, Table, TableBody, TableCell, TableContainer,
         TableHead, TableRow, Paper, CircularProgress, Pagination, Tooltip } from '@mui/material';
import { Add, Edit, Delete, Visibility } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { apiGetPosts, apiDeletePost } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';

const STATUS_COLOR = { published:'success', draft:'warning', archived:'default' };

export default function PostsPage() {
  const [posts,    setPosts]    = useState([]);
  const [total,    setTotal]    = useState(0);
  const [pages,    setPages]    = useState(1);
  const [page,     setPage]     = useState(1);
  const [search,   setSearch]   = useState('');
  const [status,   setStatus]   = useState('');
  const [loading,  setLoading]  = useState(true);
  const [delId,    setDelId]    = useState(null);
  const navigate   = useNavigate();
  const { isEditor } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (status) params.status = status;
      const r = await apiGetPosts(params);
      setPosts(r.data.data);
      setTotal(r.data.totalItems);
      setPages(r.data.totalPages);
    } finally { setLoading(false); }
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async () => {
    await apiDeletePost(delId);
    setDelId(null);
    load();
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Posts</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/posts/new')}
          sx={{ bgcolor:'#1e2a3a' }}>New Post</Button>
      </Box>

      {/* Filters */}
      <Box sx={{ display:'flex', gap:2, mb:2, flexWrap:'wrap' }}>
        <TextField size="small" placeholder="Search posts…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} sx={{ minWidth:250 }} />
        <FormControl size="small" sx={{ minWidth:140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={status} label="Status" onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="draft">Draft</MenuItem>
            <MenuItem value="archived">Archived</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
        <Table>
          <TableHead sx={{ bgcolor:'#f5f6fa' }}>
            <TableRow>
              {['Title','Category','Status','Author','Views','Date','Actions'].map((h) => (
                <TableCell key={h} sx={{ fontWeight:700, color:'#555' }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py:4 }}><CircularProgress size={28} /></TableCell></TableRow>
            ) : posts.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py:4, color:'#aaa' }}>No posts found</TableCell></TableRow>
            ) : posts.map((p) => (
              <TableRow key={p.post_id} hover>
                <TableCell sx={{ maxWidth:200 }}>
                  <Typography variant="body2" fontWeight={500} noWrap>{p.title}</Typography>
                  {p.is_featured && <Chip label="Featured" size="small" color="primary" sx={{ ml:1 }} />}
                </TableCell>
                <TableCell><Typography variant="body2">{p.category_name || '—'}</Typography></TableCell>
                <TableCell><Chip label={p.status} size="small" color={STATUS_COLOR[p.status]} /></TableCell>
                <TableCell><Typography variant="body2">{p.author_name}</Typography></TableCell>
                <TableCell>{p.view_count}</TableCell>
                <TableCell><Typography variant="caption">{p.published_at ? new Date(p.published_at).toLocaleDateString() : '—'}</Typography></TableCell>
                <TableCell>
                  <Tooltip title="Edit"><IconButton size="small" onClick={() => navigate(`/posts/${p.post_id}/edit`)}><Edit fontSize="small"/></IconButton></Tooltip>
                  {isEditor && <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => setDelId(p.post_id)}><Delete fontSize="small"/></IconButton></Tooltip>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {pages > 1 && (
        <Box sx={{ display:'flex', justifyContent:'center', mt:2 }}>
          <Pagination count={pages} page={page} onChange={(_, v) => setPage(v)} color="primary" />
        </Box>
      )}

      <ConfirmDialog open={!!delId} title="Delete Post"
        message="Delete this post permanently? This cannot be undone."
        onConfirm={handleDelete} onClose={() => setDelId(null)} />
    </Box>
  );
}
