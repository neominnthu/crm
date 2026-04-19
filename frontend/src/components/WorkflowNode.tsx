// File: frontend/src/components/WorkflowNode.tsx
// Purpose: Individual workflow node component

import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  Paper,
  Typography,
  IconButton,
  Box,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  PlayArrow as TriggerIcon,
  Build as ActionIcon,
  Help as ConditionIcon,
  Schedule as DelayIcon,
} from '@mui/icons-material';

interface WorkflowNodeProps {
  node: {
    id: string;
    type: 'trigger' | 'action' | 'condition' | 'delay';
    label: string;
    position: { x: number; y: number };
    config: Record<string, any>;
  };
  isDragged?: boolean;
  onDelete: (nodeId: string) => void;
  onConnectStart: (nodeId: string) => void;
  onConnectEnd: (nodeId: string) => void;
}

const getNodeIcon = (type: string) => {
  switch (type) {
    case 'trigger': return <TriggerIcon />;
    case 'action': return <ActionIcon />;
    case 'condition': return <ConditionIcon />;
    case 'delay': return <DelayIcon />;
    default: return <ActionIcon />;
  }
};

const getNodeColor = (type: string) => {
  switch (type) {
    case 'trigger': return 'success.main';
    case 'action': return 'primary.main';
    case 'condition': return 'warning.main';
    case 'delay': return 'info.main';
    default: return 'grey.main';
  }
};

export const WorkflowNode: React.FC<WorkflowNodeProps> = ({
  node,
  isDragged,
  onDelete,
  onConnectStart,
  onConnectEnd,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: node.id,
  });

  const style = {
    position: 'absolute' as const,
    left: node.position.x,
    top: node.position.y,
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging || isDragged ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      sx={{
        p: 2,
        minWidth: 150,
        cursor: 'grab',
        border: 2,
        borderColor: getNodeColor(node.type),
        '&:hover': {
          boxShadow: 3,
        },
      }}
      {...listeners}
      {...attributes}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
        <Box sx={{ color: getNodeColor(node.type), mr: 1 }}>
          {getNodeIcon(node.type)}
        </Box>
        <Typography variant="subtitle2" sx={{ flex: 1 }}>
          {node.label}
        </Typography>
        <IconButton
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(node.id);
          }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Box>

      <Typography variant="body2" color="text.secondary">
        {node.type.charAt(0).toUpperCase() + node.type.slice(1)}
      </Typography>

      {/* Connection points */}
      <Box sx={{ position: 'absolute', top: '50%', left: -8, transform: 'translateY(-50%)' }}>
        <Box
          sx={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            backgroundColor: 'success.main',
            cursor: 'pointer',
            border: 2,
            borderColor: 'white',
          }}
          onClick={(e) => {
            e.stopPropagation();
            onConnectStart(node.id);
          }}
        />
      </Box>

      <Box sx={{ position: 'absolute', top: '50%', right: -8, transform: 'translateY(-50%)' }}>
        <Box
          sx={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            backgroundColor: 'error.main',
            cursor: 'pointer',
            border: 2,
            borderColor: 'white',
          }}
          onClick={(e) => {
            e.stopPropagation();
            onConnectEnd(node.id);
          }}
        />
      </Box>
    </Paper>
  );
};