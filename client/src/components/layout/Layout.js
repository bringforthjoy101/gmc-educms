import React, { useState } from 'react';
import { Box, Drawer, AppBar, Toolbar, Typography, IconButton,
         List, ListItem, ListItemIcon, ListItemText, ListItemButton,
         Avatar, Menu, MenuItem, Divider, Badge, Chip } from '@mui/material';
import { Menu as MenuIcon, Dashboard, Article, Category, Label,
         Comment, PermMedia, People, Logout, Person, Settings,
         ChevronLeft } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const DRAWER_WIDTH = 240;

const NAV_ITEMS = [
  { label: 'Dashboard',  icon: <Dashboard />,    path: '/',            roles: ['admin','editor','author','subscriber'] },
  { label: 'Posts',      icon: <Article />,      path: '/posts',       roles: ['admin','editor','author'] },
  { label: 'Categories', icon: <Category />,     path: '/categories',  roles: ['admin','editor'] },
  { label: 'Tags',       icon: <Label />,        path: '/tags',        roles: ['admin','editor'] },
  { label: 'Comments',   icon: <Comment />,      path: '/comments',    roles: ['admin','editor'] },
  { label: 'Media',      icon: <PermMedia />,    path: '/media',       roles: ['admin','editor','author'] },
  { label: 'Users',      icon: <People />,       path: '/users',       roles: ['admin'] },
];

const ROLE_COLOR = { admin:'error', editor:'warning', author:'info', subscriber:'default' };

export default function Layout({ children }) {
  const [open,      setOpen]      = useState(true);
  const [anchorEl,  setAnchorEl]  = useState(null);
  const { user, logout, isAdmin } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <Box sx={{ display:'flex', minHeight:'100vh', bgcolor:'#f5f6fa' }}>
      {/* Sidebar */}
      <Drawer variant="persistent" open={open}
        sx={{ width: DRAWER_WIDTH, flexShrink: 0,
              '& .MuiDrawer-paper': { width: DRAWER_WIDTH, bgcolor:'#1e2a3a', color:'#fff', borderRight:'none' } }}>
        <Box sx={{ p:2, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <Typography variant="h6" fontWeight={700} color="#4fc3f7">EduCMS</Typography>
          <IconButton onClick={() => setOpen(false)} sx={{ color:'#aaa' }}><ChevronLeft /></IconButton>
        </Box>
        <Divider sx={{ borderColor:'rgba(255,255,255,0.1)' }} />
        <List sx={{ pt:1 }}>
          {visibleNav.map((item) => (
            <ListItem key={item.path} disablePadding>
              <ListItemButton selected={location.pathname === item.path}
                onClick={() => navigate(item.path)}
                sx={{ mx:1, borderRadius:1, mb:0.5,
                      '&.Mui-selected': { bgcolor:'rgba(79,195,247,0.15)', color:'#4fc3f7' },
                      '&:hover': { bgcolor:'rgba(255,255,255,0.05)' } }}>
                <ListItemIcon sx={{ color:'inherit', minWidth:36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontSize:'0.9rem' }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        <Box sx={{ mt:'auto', p:2 }}>
          <Divider sx={{ borderColor:'rgba(255,255,255,0.1)', mb:2 }} />
          <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
            <Avatar sx={{ width:32, height:32, bgcolor:'#4fc3f7', fontSize:'0.8rem' }}>
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </Avatar>
            <Box>
              <Typography variant="body2" fontWeight={600}>{user?.first_name} {user?.last_name}</Typography>
              <Chip label={user?.role} size="small" color={ROLE_COLOR[user?.role]} sx={{ height:16, fontSize:'0.65rem' }} />
            </Box>
          </Box>
        </Box>
      </Drawer>

      {/* Main */}
      <Box sx={{ flexGrow:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        {/* Top bar */}
        <AppBar position="static" elevation={0}
          sx={{ bgcolor:'#fff', color:'#333', borderBottom:'1px solid #e0e0e0' }}>
          <Toolbar>
            {!open && <IconButton onClick={() => setOpen(true)} sx={{ mr:2 }}><MenuIcon /></IconButton>}
            <Typography variant="h6" fontWeight={600} sx={{ flexGrow:1, color:'#1e2a3a' }}>
              {visibleNav.find((n) => n.path === location.pathname)?.label || 'EduCMS Admin'}
            </Typography>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
              <Avatar sx={{ width:34, height:34, bgcolor:'#4fc3f7', fontSize:'0.85rem' }}>
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }}>
                <ListItemIcon><Person fontSize="small"/></ListItemIcon> Profile
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ color:'error.main' }}>
                <ListItemIcon><Logout fontSize="small" color="error"/></ListItemIcon> Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        {/* Page content */}
        <Box sx={{ flexGrow:1, p:3, overflow:'auto' }}>{children}</Box>
      </Box>
    </Box>
  );
}
