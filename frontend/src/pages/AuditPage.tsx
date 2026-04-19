import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import { AppLayout } from '../components/AppLayout';
import AuditViewer from '../components/AuditViewer';

export const AuditPage: React.FC = () => {
  return (
    <AppLayout>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box mb={3}>
          <Typography variant="h4" component="h1">
            Audit Trail
          </Typography>
          <Typography variant="body2" color="textSecondary">
            View complete change history and compliance logs
          </Typography>
        </Box>
        <AuditViewer />
      </Container>
    </AppLayout>
  );
};
