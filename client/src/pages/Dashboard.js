import React, { useEffect, useState } from 'react';
import { Grid, Card, CardContent, Typography, Box, Chip, CircularProgress, List, ListItem, ListItemText } from '@mui/material';
import { Article, People, Comment, Visibility, Image, DraftsOutlined } from '@mui/icons-material';
import StatCard from '../components/ui/StatCard';
import { apiGetAnalytics } from '../api';

const STATUS_COLOR = { pending:'warning', approved:'success', spam:'error', draft:'default', published:'success', archived:'default' };

export default function Dashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetAnalytics()
      .then((r) => setData(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', pt:8 }}><CircularProgress /></Box>;
  if (!data)   return <Typography>Failed to load analytics.</Typography>;

  const t = data.totals;

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>Dashboard</Typography>

      {/* Stat cards */}
      <Grid container spacing={2} sx={{ mb:3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Published Posts" value={t.published_posts} icon={<Article />} color="#4fc3f7" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Draft Posts" value={t.draft_posts} icon={<DraftsOutlined />} color="#ffb74d" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Users" value={t.total_users} icon={<People />} color="#81c784" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Views" value={Number(t.total_views).toLocaleString()} icon={<Visibility />} color="#f06292" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Approved Comments" value={t.approved_comments} icon={<Comment />} color="#9575cd" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Pending Comments" value={t.pending_comments} icon={<Comment />} color="#ff8a65" sub="Awaiting moderation" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Media Files" value={t.total_media} icon={<Image />} color="#4db6ac" />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* Top posts */}
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Top Posts by Views</Typography>
              {data.topPosts.length === 0
                ? <Typography variant="body2" color="text.secondary">No published posts yet.</Typography>
                : data.topPosts.map((p) => (
                    <Box key={p.post_id} sx={{ display:'flex', justifyContent:'space-between', py:1, borderBottom:'1px solid #f5f5f5' }}>
                      <Typography variant="body2" noWrap sx={{ flex:1, mr:2 }}>{p.title}</Typography>
                      <Box sx={{ display:'flex', alignItems:'center', gap:0.5 }}>
                        <Visibility sx={{ fontSize:14, color:'#aaa' }} />
                        <Typography variant="body2" color="text.secondary">{p.view_count}</Typography>
                      </Box>
                    </Box>
                  ))
              }
            </CardContent>
          </Card>
        </Grid>

        {/* Recent activity */}
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Recent Activity</Typography>
              {data.recentActivity.length === 0
                ? <Typography variant="body2" color="text.secondary">No activity yet.</Typography>
                : <List dense>
                    {data.recentActivity.map((a) => (
                      <ListItem key={a.log_id} disablePadding sx={{ py:0.5 }}>
                        <ListItemText
                          primary={a.description}
                          secondary={`${a.username || 'System'} · ${new Date(a.created_at).toLocaleString()}`}
                          primaryTypographyProps={{ variant:'body2' }}
                          secondaryTypographyProps={{ variant:'caption' }}
                        />
                      </ListItem>
                    ))}
                  </List>
              }
            </CardContent>
          </Card>
        </Grid>

        {/* Post status breakdown */}
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Posts by Status</Typography>
              <Box sx={{ display:'flex', gap:1, flexWrap:'wrap' }}>
                {data.postsByStatus.map((s) => (
                  <Chip key={s.status} label={`${s.status}: ${s.count}`}
                    color={STATUS_COLOR[s.status] || 'default'} variant="outlined" />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
