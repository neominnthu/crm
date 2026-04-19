import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Box,
  Button,
  Menu,
  MenuItem,
  Avatar,
  Typography,
  ListItemIcon,
} from '@mui/material';
import {
  Dashboard,
  Build,
  AutoAwesome,
  History,
  Settings,
  Logout,
  Menu as MenuIcon,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [mobileMenuAnchor, setMobileMenuAnchor] = React.useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(event.currentTarget);
  };

  const handleMobileMenuClose = () => {
    setMobileMenuAnchor(null);
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    handleMobileMenuClose();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    handleMenuClose();
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <Box>
      <AppBar position="static">
        <Toolbar>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              mr: 4,
            }}
            onClick={() => navigate('/')}
          >
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              CRM System
            </Typography>
          </Box>

          {/* Desktop Navigation */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5, flex: 1 }}>
            <Button
              startIcon={<Dashboard />}
              color={isActive('/') ? 'inherit' : 'inherit'}
              sx={{
                backgroundColor: isActive('/') ? 'rgba(255,255,255,0.2)' : 'transparent',
              }}
              onClick={() => navigate('/')}
            >
              Dashboard
            </Button>
            <Button
              startIcon={<Build />}
              sx={{
                backgroundColor: isActive('/studio') ? 'rgba(255,255,255,0.2)' : 'transparent',
              }}
              onClick={() => navigate('/studio')}
            >
              Studio
            </Button>
            <Button
              startIcon={<AutoAwesome />}
              sx={{
                backgroundColor: isActive('/workflows') ? 'rgba(255,255,255,0.2)' : 'transparent',
              }}
              onClick={() => navigate('/workflows')}
            >
              Workflows
            </Button>
            <Button
              startIcon={<History />}
              sx={{
                backgroundColor: isActive('/audit') ? 'rgba(255,255,255,0.2)' : 'transparent',
              }}
              onClick={() => navigate('/audit')}
            >
              Audit
            </Button>
          </Box>

          {/* Mobile Menu Button */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, ml: 'auto' }}>
            <Button
              color="inherit"
              onClick={handleMobileMenuOpen}
              startIcon={<MenuIcon />}
            >
              Menu
            </Button>
            <Menu
              anchorEl={mobileMenuAnchor}
              open={Boolean(mobileMenuAnchor)}
              onClose={handleMobileMenuClose}
            >
              <MenuItem onClick={() => handleNavigate('/')}>Dashboard</MenuItem>
              <MenuItem onClick={() => handleNavigate('/studio')}>Studio</MenuItem>
              <MenuItem onClick={() => handleNavigate('/workflows')}>Workflows</MenuItem>
              <MenuItem onClick={() => handleNavigate('/audit')}>Audit</MenuItem>
              <MenuItem onClick={() => handleNavigate('/settings')}>Settings</MenuItem>
            </Menu>
          </Box>

          {/* User Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, ml: 2 }}>
            <Button
              size="small"
              onClick={() => navigate('/settings')}
              startIcon={<Settings />}
              sx={{ display: { xs: 'none', md: 'inline-flex' } }}
            >
              Settings
            </Button>
            <Button
              color="inherit"
              onClick={handleMenuOpen}
              sx={{
                textTransform: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Avatar sx={{ width: 32, height: 32, fontSize: '0.75rem' }}>
                {user?.email.charAt(0).toUpperCase()}
              </Avatar>
              <Typography sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {user?.email.split('@')[0]}
              </Typography>
            </Button>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem disabled>
                <Typography variant="caption">{user?.email}</Typography>
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ minHeight: 'calc(100vh - 64px)', bgcolor: '#f5f5f5' }}>
        {children}
      </Box>
    </Box>
  );
};
