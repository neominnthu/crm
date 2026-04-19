import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  useTheme,
} from '@mui/material';
import { MoreVert } from '@mui/icons-material';

export interface ChartData {
  label: string;
  value: number;
  color?: string;
}

export interface ChartWidgetProps {
  title: string;
  type: 'bar' | 'line' | 'pie' | 'doughnut';
  data: ChartData[];
  height?: number;
  onEdit?: () => void;
  onDelete?: () => void;
}

const ChartWidget: React.FC<ChartWidgetProps> = ({
  title,
  type,
  data,
  height = 300,
  onEdit,
  onDelete,
}) => {
  void onDelete; // Available for future use
  const theme = useTheme();

  // Simple SVG-based chart rendering (can be replaced with a proper charting library)
  const renderChart = () => {
    const maxValue = Math.max(...data.map(d => d.value));
    const colors = data.map((_, i) =>
      theme.palette.primary.main.replace(')', `, ${0.8 - i * 0.2})`).replace('rgb', 'rgba')
    );

    switch (type) {
      case 'bar':
        return (
          <Box sx={{ display: 'flex', alignItems: 'end', height: height - 60, gap: 1 }}>
            {data.map((item, index) => (
              <Box
                key={item.label}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  flex: 1,
                }}
              >
                <Box
                  sx={{
                    width: '100%',
                    height: `${(item.value / maxValue) * 100}%`,
                    backgroundColor: colors[index],
                    borderRadius: '4px 4px 0 0',
                    minHeight: 4,
                  }}
                />
                <Typography variant="caption" sx={{ mt: 1, textAlign: 'center' }}>
                  {item.label}
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {item.value}
                </Typography>
              </Box>
            ))}
          </Box>
        );

      case 'line': {
        const points = data.map((item, index) => {
          const x = (index / (data.length - 1)) * 100;
          const y = 100 - (item.value / maxValue) * 100;
          return `${x},${y}`;
        }).join(' ');

        return (
          <Box sx={{ height: height - 60, position: 'relative' }}>
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline
                fill="none"
                stroke={theme.palette.primary.main}
                strokeWidth="2"
                points={points}
              />
              {data.map((item, index) => {
                const x = (index / (data.length - 1)) * 100;
                const y = 100 - (item.value / maxValue) * 100;
                return (
                  <circle
                    key={index}
                    cx={x}
                    cy={y}
                    r="2"
                    fill={theme.palette.primary.main}
                  />
                );
              })}
            </svg>
          </Box>
        );
      }

      case 'pie':
      case 'doughnut': {
        const total = data.reduce((sum, item) => sum + item.value, 0);
        let currentAngle = 0;

        return (
          <Box sx={{ height: height - 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="200" height="200" viewBox="0 0 200 200">
              {data.map((item, index) => {
                const angle = (item.value / total) * 360;
                const startAngle = currentAngle;
                currentAngle += angle;

                const startAngleRad = (startAngle * Math.PI) / 180;
                const endAngleRad = (currentAngle * Math.PI) / 180;

                const x1 = 100 + 80 * Math.cos(startAngleRad);
                const y1 = 100 + 80 * Math.sin(startAngleRad);
                const x2 = 100 + 80 * Math.cos(endAngleRad);
                const y2 = 100 + 80 * Math.sin(endAngleRad);

                const largeArcFlag = angle > 180 ? 1 : 0;

                const pathData = [
                  `M 100 100`,
                  `L ${x1} ${y1}`,
                  `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                  'Z'
                ].join(' ');

                return (
                  <path
                    key={index}
                    d={pathData}
                    fill={colors[index]}
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              })}
              {type === 'doughnut' && (
                <circle
                  cx="100"
                  cy="100"
                  r="40"
                  fill="white"
                  stroke={theme.palette.grey[300]}
                  strokeWidth="1"
                />
              )}
            </svg>
          </Box>
        );
      }

      default:
        return <Typography>No chart type specified</Typography>;
    }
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

      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="h6" gutterBottom>
          {title}
        </Typography>
        {renderChart()}
      </CardContent>
    </Card>
  );
};

export default ChartWidget;