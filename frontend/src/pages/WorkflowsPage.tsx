import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import { AppLayout } from '../components/AppLayout';
import WorkflowManager from '../components/WorkflowManager';

export const WorkflowsPage: React.FC = () => {
  return (
    <AppLayout>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box mb={3}>
          <Typography variant="h4" component="h1">
            Workflow Automation
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Create and manage automated workflows for your entities
          </Typography>
        </Box>
        <WorkflowManager />
      </Container>
    </AppLayout>
  );
};
