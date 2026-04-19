// File: frontend/src/components/AiInsightsPanel.tsx
// Purpose: Display AI-powered analytics, insights, and recommendations
//
// Features:
// - Display insights with icons
// - Show recommendations as action items
// - Highlight trends
// - Refresh analysis
// - Loading and error states

import React from 'react';
import {
  Box,
  Paper,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
  CircularProgress,
  Alert,
  Stack,
  Chip,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  Lightbulb as InsightIcon,
  CheckCircle as RecommendationIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useAiAnalytics } from '../hooks/useAiAnalytics';

interface AiInsightsPanelProps {
  entityType: string;
  tenantId: string;
  data: any[];
  onRefresh?: () => void;
  title?: string;
}

export const AiInsightsPanel: React.FC<AiInsightsPanelProps> = ({
  entityType,
  tenantId,
  data,
  onRefresh,
  title = 'AI Insights & Recommendations',
}) => {
  const { analyze, refresh, analytics } = useAiAnalytics(
    entityType,
    tenantId,
  );

  React.useEffect(() => {
    if (data && data.length > 0) {
      analyze(data);
    }
  }, [data, analyze]);

  const handleRefresh = async () => {
    await refresh();
    onRefresh?.();
  };

  if (analytics.loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
          Analyzing data...
        </Typography>
      </Paper>
    );
  }

  if (analytics.error) {
    return (
      <Alert severity="error">
        {analytics.error}
        <Button size="small" onClick={handleRefresh} sx={{ ml: 2 }}>
          Retry
        </Button>
      </Alert>
    );
  }

  if (
    analytics.insights.length === 0 &&
    analytics.recommendations.length === 0 &&
    analytics.trends.length === 0
  ) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="textSecondary">
          No insights available. Analyze data to get started.
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={handleRefresh}
          sx={{ mt: 2 }}
        >
          Analyze
        </Button>
      </Paper>
    );
  }

  return (
    <Paper elevation={1} sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">{title}</Typography>
        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            disabled={analytics.loading}
          >
            Refresh
          </Button>
          {analytics.lastAnalyzed && (
            <Chip
              label={`Updated ${new Date(analytics.lastAnalyzed).toLocaleTimeString()}`}
              size="small"
              variant="outlined"
            />
          )}
        </Stack>
      </Box>

      <Grid container spacing={3}>
        {/* Insights */}
        {analytics.insights.length > 0 && (
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <InsightIcon color="info" />
                  <Typography variant="subtitle1">Key Insights</Typography>
                </Stack>
                <List dense>
                  {analytics.insights.map((insight) => (
                    <ListItem key={insight} disableGutters>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: 'info.main',
                          }}
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={insight}
                        primaryTypographyProps={{ variant: 'body2' }}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Recommendations */}
        {analytics.recommendations.length > 0 && (
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <RecommendationIcon color="success" />
                  <Typography variant="subtitle1">Recommendations</Typography>
                </Stack>
                <List dense>
                  {analytics.recommendations.map((rec) => (
                    <ListItem key={rec} disableGutters>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: 'success.main',
                          }}
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={rec}
                        primaryTypographyProps={{ variant: 'body2' }}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Trends */}
        {analytics.trends.length > 0 && (
          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <TrendingUpIcon color="warning" />
                  <Typography variant="subtitle1">Identified Trends</Typography>
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {analytics.trends.map((trend) => (
                    <Chip
                      key={trend}
                      label={trend}
                      icon={<TrendingUpIcon />}
                      color="warning"
                      variant="outlined"
                    />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Paper>
  );
};