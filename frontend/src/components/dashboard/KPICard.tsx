import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  MoreVert,
} from '@mui/icons-material';

export interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  onEdit?: () => void;
  onDelete?: () => void;
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  change,
  changeLabel,
  icon,
  color = 'primary',
  onEdit,
  onDelete,
}) => {
  void onDelete; // Available for future use
  const getChangeColor = (change: number) => {
    if (change > 0) return 'success.main';
    if (change < 0) return 'error.main';
    return 'text.secondary';
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp fontSize="small" />;
    if (change < 0) return <TrendingDown fontSize="small" />;
    return null;
  };

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        '&:hover .widget-actions': {
          opacity: 1,
        },
      }}
    >
      <Box
        className="widget-actions"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          opacity: 0,
          transition: 'opacity 0.2s',
          zIndex: 1,
        }}
      >
        <IconButton size="small" onClick={onEdit}>
          <MoreVert fontSize="small" />
        </IconButton>
      </Box>

      <CardContent sx={{ flexGrow: 1, pt: 3 }}>
        <Box display="flex" alignItems="center" mb={1}>
          {icon && (
            <Box sx={{ mr: 1, color: `${color}.main` }}>
              {icon}
            </Box>
          )}
          <Typography variant="h6" color="text.secondary" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>
        </Box>

        <Typography variant="h4" component="div" sx={{ mb: 1, fontWeight: 'bold' }}>
          {value}
        </Typography>

        {change !== undefined && (
          <Box display="flex" alignItems="center">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                color: getChangeColor(change),
                mr: 1,
              }}
            >
              {getChangeIcon(change)}
              <Typography variant="body2" sx={{ ml: 0.5 }}>
                {change > 0 ? '+' : ''}{change}%
              </Typography>
            </Box>
            {changeLabel && (
              <Typography variant="caption" color="text.secondary">
                {changeLabel}
              </Typography>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default KPICard;