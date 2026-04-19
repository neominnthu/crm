import React from 'react';
import { Box, Container, Typography, Grid, Card, CardContent, Alert } from '@mui/material';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../hooks/useAuth';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <AppLayout>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box mb={4}>
          <Typography variant="h4" component="h1">
            Welcome back, {user?.email.split('@')[0]}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Your CRM dashboard and quick access to tools
          </Typography>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Entities
                </Typography>
                <Typography variant="h5">—</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Custom entity types
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Workflows
                </Typography>
                <Typography variant="h5">—</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Active automations
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Audit Logs
                </Typography>
                <Typography variant="h5">—</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Recent changes
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Organization
                </Typography>
                <Typography variant="h5">{user?.tenantId.substring(0, 8)}</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Tenant ID
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Alert severity="info">
              Use the navigation menu to access the Studio for entity design, Workflows for automation, 
              and Audit for compliance tracking.
            </Alert>
          </Grid>
        </Grid>
      </Container>
    </AppLayout>
  );
};
