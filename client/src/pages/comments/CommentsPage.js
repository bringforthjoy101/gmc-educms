import React, { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Chip, Select, MenuItem, FormControl, InputLabel,
         Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
         Paper, IconButton, Tooltip, Pagination, CircularProgress } from '@mui/material';
import { CheckCircle, Block, Delete, Report } from '@mui/icons-material';
import { apiGetAllComments, apiModerateComment, apiDeleteComment } from '../../api';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

const STATUS_COLOR = { pending:'warning', approved:'success', spam:'error', trash:'default' };

export default function CommentsPage() {
  const [comments, setComments] = useState([]);
  const [pages,    setPages]    = useState(1);
  const [page,     setPage]     = useState(1);
  const [status,   setStatus]   = useState('pending');
  const [loading,  setLoading]  = useState(true);
  const [delId,    setDelId]    = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiGetAllComments({ page, limit: 20, status });
      setComments(r.data.data);
      setPages(r.data.totalPages);
    } finally { setLoading(false); }
  }, [page, status]);

  useEffect(() => { load(); }, [load]);

  const moderate = async (id, newStatus) => {
    await apiModerateComment(id, newStatus);
    load();
  };

  return (
    <Box>
      <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:3 }}>
        <Typography variant="h5" fontWeight={700}>Comments</Typography>
        <FormControl size="small" sx={{ minWidth:140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={status} label="Status" onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="spam">Spam</MenuItem>
            <MenuItem value="trash">Trash</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
        <Table>
          <TableHead sx={{ bgcolor:'#f5f6fa' }}>
            <TableRow>
              {['Author','Comment','Post','Status','Date','Actions'].map((h) => (
                <TableCell key={h} sx={{ fontWeight:700 }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py:4 }}><CircularProgress size={28} /></TableCell></TableRow>
            ) : comments.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py:4, color:'#aaa' }}>No comments with this status</TableCell></TableRow>
            ) : comments.map((c) => (
              <TableRow key={c.comment_id} hover>
                <TableCell>{c.username || 'Guest'}</TableCell>
                <TableCell sx={{ maxWidth:250 }}>
                  <Typography variant="body2" sx={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {c.content}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="caption">{c.post_title}</Typography>
                </TableCell>
                <TableCell><Chip label={c.status} size="small" color={STATUS_COLOR[c.status]} /></TableCell>
                <TableCell><Typography variant="caption">{new Date(c.created_at).toLocaleDateString()}</Typography></TableCell>
                <TableCell>
                  {c.status !== 'approved' && (
                    <Tooltip title="Approve">
                      <IconButton size="small" color="success" onClick={() => moderate(c.comment_id, 'approved')}>
                        <CheckCircle fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {c.status !== 'spam' && (
                    <Tooltip title="Mark Spam">
                      <IconButton size="small" color="warning" onClick={() => moderate(c.comment_id, 'spam')}>
                        <Report fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => setDelId(c.comment_id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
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

      <ConfirmDialog open={!!delId} title="Delete Comment" message="Permanently delete this comment?"
        onConfirm={async () => { await apiDeleteComment(delId); setDelId(null); load(); }}
        onClose={() => setDelId(null)} />
    </Box>
  );
}
