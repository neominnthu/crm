// File: frontend/src/components/WorkflowCanvas.tsx
// Purpose: Canvas component for workflow visualization with SVG connections

import { forwardRef } from 'react';
import { Box } from '@mui/material';
import { WorkflowNode } from './WorkflowNode';

interface WorkflowNodeData {
  id: string;
  type: 'trigger' | 'action' | 'condition' | 'delay';
  label: string;
  position: { x: number; y: number };
  config: Record<string, any>;
}

interface WorkflowConnection {
  id: string;
  from: string;
  to: string;
}

interface WorkflowCanvasProps {
  nodes: WorkflowNodeData[];
  connections: WorkflowConnection[];
  onNodeDelete: (nodeId: string) => void;
  onConnectionStart: (nodeId: string) => void;
  onConnectionEnd: (nodeId: string) => void;
  isConnecting: boolean;
}

export const WorkflowCanvas = forwardRef<HTMLDivElement, WorkflowCanvasProps>(
  ({ nodes, connections, onNodeDelete, onConnectionStart, onConnectionEnd, isConnecting }, ref) => {
    // Calculate connection paths
    const getConnectionPath = (fromId: string, toId: string) => {
      const fromNode = nodes.find(n => n.id === fromId);
      const toNode = nodes.find(n => n.id === toId);

      if (!fromNode || !toNode) return '';

      const fromX = fromNode.position.x + 150; // Right edge of node
      const fromY = fromNode.position.y + 40;  // Middle of node
      const toX = toNode.position.x;           // Left edge of node
      const toY = toNode.position.y + 40;      // Middle of node

      // Simple curved path
      const midX = (fromX + toX) / 2;
      return `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
    };

    return (
      <Box
        ref={ref}
        sx={{
          flex: 1,
          position: 'relative',
          backgroundColor: 'grey.50',
          overflow: 'auto',
        }}
      >
        {/* SVG for connections */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          {connections.map((connection) => (
            <path
              key={connection.id}
              d={getConnectionPath(connection.from, connection.to)}
              stroke="#1976d2"
              strokeWidth="2"
              fill="none"
              markerEnd="url(#arrowhead)"
            />
          ))}

          {/* Arrow marker */}
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon
                points="0 0, 10 3.5, 0 7"
                fill="#1976d2"
              />
            </marker>
          </defs>
        </svg>

        {/* Nodes */}
        {nodes.map((node) => (
          <WorkflowNode
            key={node.id}
            node={node}
            onDelete={onNodeDelete}
            onConnectStart={onConnectionStart}
            onConnectEnd={onConnectionEnd}
          />
        ))}

        {/* Connection preview */}
        {isConnecting && (
          <svg
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          >
            <path
              d="M 100 100 L 200 200" // Placeholder - would need mouse position
              stroke="#ff9800"
              strokeWidth="2"
              strokeDasharray="5,5"
              fill="none"
            />
          </svg>
        )}
      </Box>
    );
  }
);