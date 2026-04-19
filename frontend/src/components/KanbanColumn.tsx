// File: frontend/src/components/KanbanColumn.tsx
// Purpose: Kanban column component with drop zone

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Paper, Typography, Box } from '@mui/material';

interface KanbanColumnProps {
  id: string;
  title: string;
  color?: string;
  children: React.ReactNode;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  id,
  title,
  color,
  children,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <Paper
      ref={setNodeRef}
      sx={{
        minWidth: 300,
        minHeight: 500,
        p: 2,
        backgroundColor: isOver ? 'action.hover' : 'background.paper',
        border: isOver ? 2 : 1,
        borderColor: isOver ? 'primary.main' : 'divider',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2,
          pb: 1,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          {title}
        </Typography>
        <Box
          sx={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            backgroundColor: color || 'primary.main',
            mr: 1,
          }}
        />
      </Box>
      {children}
    </Paper>
  );
};