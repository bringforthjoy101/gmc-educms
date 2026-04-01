import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

export default function StatCard({ title, value, icon, color = '#4fc3f7', sub }) {
  return (
    <Card elevation={0} sx={{ border:'1px solid #e8eaf0', borderRadius:2 }}>
      <CardContent>
        <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
          <Box>
            <Typography variant="body2" color="text.secondary" gutterBottom>{title}</Typography>
            <Typography variant="h4" fontWeight={700}>{value ?? '—'}</Typography>
            {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
          </Box>
          <Box sx={{ p:1.5, borderRadius:2, bgcolor:`${color}20`, color, fontSize:'1.8rem', lineHeight:1 }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
