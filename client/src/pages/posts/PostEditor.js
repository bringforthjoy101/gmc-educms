import React, { useState, useEffect } from 'react';
import { Box, Button, TextField, Select, MenuItem, FormControl, InputLabel,
         FormControlLabel, Switch, Chip, Typography, Paper, Tab, Tabs,
         Autocomplete, Alert, CircularProgress } from '@mui/material';
import { Save, ArrowBack } from '@mui/icons-material';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useNavigate, useParams } from 'react-router-dom';
import { apiCreatePost, apiUpdatePost, apiGetPost, apiGetCategories, apiGetTags } from '../../api';

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1,2,3,false] }],
    ['bold','italic','underline','strike'],
    [{ list:'ordered' },{ list:'bullet' }],
    ['blockquote','code-block'],
    ['link','image'],
    ['clean'],
  ],
};

export default function PostEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit   = Boolean(id);

  const [tab,      setTab]      = useState(0);
  const [loading,  setLoading]  = useState(isEdit);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');
  const [cats,     setCats]     = useState([]);
  const [allTags,  setAllTags]  = useState([]);

  const [form, setForm] = useState({
    title:'', content:'', excerpt:'', category_id:'', status:'draft',
    featured_image:'', is_featured:false, allow_comments:true, tags:[],
    meta_title:'', meta_description:'', meta_keywords:'',
  });

  useEffect(() => {
    Promise.all([apiGetCategories(), apiGetTags()]).then(([c, t]) => {
      setCats(c.data.data);
      setAllTags(t.data.data);
    });

    if (isEdit) {
      apiGetPost(id)  // id is slug or numeric id — backend handles both
        .then((r) => {
          const p = r.data.data;
          setForm({
            title: p.title, content: p.content, excerpt: p.excerpt || '',
            category_id: p.category_id || '', status: p.status,
            featured_image: p.featured_image || '', is_featured: p.is_featured,
            allow_comments: p.allow_comments, tags: (p.tags || []).map((t) => t.id),
            meta_title: p.meta_title || '', meta_description: p.meta_description || '',
            meta_keywords: p.meta_keywords || '',
          });
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target?.value ?? e }));

  const handleSubmit = async (status) => {
    setSaving(true); setError('');
    try {
      const payload = { ...form, status: status || form.status };
      if (isEdit) await apiUpdatePost(id, payload);
      else         await apiCreatePost(payload);
      navigate('/posts');
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', pt:8 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display:'flex', alignItems:'center', gap:2, mb:3 }}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/posts')}>Back</Button>
        <Typography variant="h5" fontWeight={700}>{isEdit ? 'Edit Post' : 'New Post'}</Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}

      <Box sx={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:2 }}>
        {/* Main editor */}
        <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb:2 }}>
            <Tab label="Content" />
            <Tab label="SEO" />
          </Tabs>

          {tab === 0 && (
            <Box sx={{ display:'flex', flexDirection:'column', gap:2 }}>
              <TextField fullWidth label="Title" required value={form.title} onChange={handleChange('title')} />
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb:0.5, display:'block' }}>Content</Typography>
                <ReactQuill theme="snow" value={form.content} onChange={(v) => setForm((p) => ({ ...p, content: v }))}
                  modules={QUILL_MODULES} style={{ height:350, marginBottom:50 }} />
              </Box>
              <TextField fullWidth multiline rows={3} label="Excerpt (optional)"
                value={form.excerpt} onChange={handleChange('excerpt')} />
            </Box>
          )}

          {tab === 1 && (
            <Box sx={{ display:'flex', flexDirection:'column', gap:2 }}>
              <TextField fullWidth label="Meta Title" value={form.meta_title} onChange={handleChange('meta_title')} />
              <TextField fullWidth multiline rows={3} label="Meta Description" value={form.meta_description} onChange={handleChange('meta_description')} />
              <TextField fullWidth label="Meta Keywords (comma-separated)" value={form.meta_keywords} onChange={handleChange('meta_keywords')} />
            </Box>
          )}
        </Paper>

        {/* Sidebar */}
        <Box sx={{ display:'flex', flexDirection:'column', gap:2 }}>
          <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>Publish</Typography>
            <FormControl fullWidth size="small" sx={{ mb:2 }}>
              <InputLabel>Status</InputLabel>
              <Select value={form.status} label="Status" onChange={handleChange('status')}>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="published">Published</MenuItem>
                <MenuItem value="archived">Archived</MenuItem>
              </Select>
            </FormControl>
            <Box sx={{ display:'flex', gap:1 }}>
              <Button variant="outlined" onClick={() => handleSubmit('draft')} disabled={saving} fullWidth>
                Save Draft
              </Button>
              <Button variant="contained" onClick={() => handleSubmit('published')} disabled={saving}
                sx={{ bgcolor:'#1e2a3a' }} startIcon={<Save />} fullWidth>
                {saving ? 'Saving…' : 'Publish'}
              </Button>
            </Box>
          </Paper>

          <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>Category</Typography>
            <FormControl fullWidth size="small">
              <Select value={form.category_id} displayEmpty onChange={handleChange('category_id')}>
                <MenuItem value=""><em>Uncategorized</em></MenuItem>
                {cats.map((c) => <MenuItem key={c.category_id} value={c.category_id}>{c.name}</MenuItem>)}
              </Select>
            </FormControl>
          </Paper>

          <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>Tags</Typography>
            <Autocomplete multiple size="small"
              options={allTags}
              getOptionLabel={(o) => o.name}
              value={allTags.filter((t) => form.tags.includes(t.tag_id))}
              onChange={(_, v) => setForm((p) => ({ ...p, tags: v.map((t) => t.tag_id) }))}
              renderTags={(v, getProps) => v.map((o, i) => <Chip key={i} label={o.name} size="small" {...getProps({ index: i })} />)}
              renderInput={(params) => <TextField {...params} placeholder="Select tags…" />}
            />
          </Paper>

          <Paper elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2, p:2 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>Options</Typography>
            <TextField fullWidth size="small" label="Featured Image URL" sx={{ mb:1 }}
              value={form.featured_image} onChange={handleChange('featured_image')} />
            {form.featured_image && <Box component="img" src={form.featured_image} alt="preview"
              sx={{ width:'100%', borderRadius:1, maxHeight:150, objectFit:'cover', mb:1 }} />}
            <FormControlLabel control={<Switch checked={form.is_featured} onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))} />} label="Featured post" />
            <FormControlLabel control={<Switch checked={form.allow_comments} onChange={(e) => setForm((p) => ({ ...p, allow_comments: e.target.checked }))} />} label="Allow comments" />
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
