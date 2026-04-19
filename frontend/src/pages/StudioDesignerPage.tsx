import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import { AppLayout } from '../components/AppLayout';
import { EntityDesigner } from '../components/Studio/EntityDesigner';

export const StudioDesignerPage: React.FC = () => {
  return (
    <AppLayout>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box mb={3}>
          <Typography variant="h4" component="h1">
            Entity Designer
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Visually design and manage entity types and relationships
          </Typography>
        </Box>
        <EntityDesigner />
      </Container>
    </AppLayout>
  );
};
