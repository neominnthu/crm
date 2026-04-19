// File: frontend/src/components/WorkflowBuilder.tsx
// Purpose: Visual workflow builder for creating automated workflows
// Supports drag-and-drop node placement and connection drawing

import React, { useState, useRef } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  Box,
  Paper,
  Typography,
  Button,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { WorkflowNode } from './WorkflowNode';
import { WorkflowCanvas } from './WorkflowCanvas';

export interface WorkflowNodeData {
  id: string;
  type: 'trigger' | 'action' | 'condition' | 'delay';
  label: string;
  position: { x: number; y: number };
  config: Record<string, any>;
}

export interface WorkflowConnection {
  id: string;
  from: string;
  to: string;
}

interface WorkflowBuilderProps {
  nodes: WorkflowNodeData[];
  connections: WorkflowConnection[];
  onNodesChange: (nodes: WorkflowNodeData[]) => void;
  onConnectionsChange: (connections: WorkflowConnection[]) => void;
  availableNodeTypes: Array<{
    type: WorkflowNodeData['type'];
    label: string;
    icon: string;
  }>;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({
  nodes,
  connections,
  onNodesChange,
  onConnectionsChange,
  availableNodeTypes,
}) => {
  const [draggedNode, setDraggedNode] = useState<WorkflowNodeData | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStart, setConnectionStart] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const node = nodes.find(n => n.id === active.id);
    setDraggedNode(node || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, delta } = event;
    setDraggedNode(null);

    if (draggedNode) {
      // Update node position
      const updatedNodes = nodes.map(node =>
        node.id === active.id
          ? { ...node, position: { x: node.position.x + delta.x, y: node.position.y + delta.y } }
          : node
      );
      onNodesChange(updatedNodes);
    }
  };

  const handleAddNode = (type: WorkflowNodeData['type']) => {
    const newNode: WorkflowNodeData = {
      id: `node-${Date.now()}`,
      type,
      label: `${type.charAt(0).toUpperCase() + type.slice(1)} Node`,
      position: { x: 100, y: 100 },
      config: {},
    };
    onNodesChange([...nodes, newNode]);
  };

  const handleNodeDelete = (nodeId: string) => {
    const updatedNodes = nodes.filter(node => node.id !== nodeId);
    const updatedConnections = connections.filter(
      conn => conn.from !== nodeId && conn.to !== nodeId
    );
    onNodesChange(updatedNodes);
    onConnectionsChange(updatedConnections);
  };

  const handleConnectionStart = (nodeId: string) => {
    setIsConnecting(true);
    setConnectionStart(nodeId);
  };

  const handleConnectionEnd = (nodeId: string) => {
    if (connectionStart && connectionStart !== nodeId) {
      const newConnection: WorkflowConnection = {
        id: `conn-${Date.now()}`,
        from: connectionStart,
        to: nodeId,
      };
      onConnectionsChange([...connections, newConnection]);
    }
    setIsConnecting(false);
    setConnectionStart(null);
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" gutterBottom>
          Workflow Builder
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {availableNodeTypes.map((nodeType) => (
            <Button
              key={nodeType.type}
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => handleAddNode(nodeType.type)}
            >
              Add {nodeType.label}
            </Button>
          ))}
        </Box>
      </Paper>

      {/* Canvas */}
      <Box sx={{ flex: 1, position: 'relative' }}>
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <WorkflowCanvas
            ref={canvasRef}
            nodes={nodes}
            connections={connections}
            onNodeDelete={handleNodeDelete}
            onConnectionStart={handleConnectionStart}
            onConnectionEnd={handleConnectionEnd}
            isConnecting={isConnecting}
          />

          <DragOverlay>
            {draggedNode ? (
              <WorkflowNode
                node={draggedNode}
                isDragged
                onDelete={() => {}}
                onConnectStart={() => {}}
                onConnectEnd={() => {}}
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </Box>
    </Box>
  );
};