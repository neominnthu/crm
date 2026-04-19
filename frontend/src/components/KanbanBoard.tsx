// File: frontend/src/components/KanbanBoard.tsx
// Purpose: Kanban board component for pipeline management using dnd-kit
// Supports drag-and-drop between stages for entity lifecycle management

import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
} from '@mui/material';
import { SortableItem } from './SortableItem';
import { KanbanColumn } from './KanbanColumn';

export interface KanbanCard {
  id: string;
  title: string;
  subtitle?: string;
  status: string;
  data: Record<string, any>;
}

export interface KanbanColumnDef {
  id: string;
  title: string;
  color?: string;
}

interface KanbanBoardProps {
  columns: KanbanColumnDef[];
  cards: KanbanCard[];
  onCardMove: (cardId: string, newStatus: string) => void;
  onCardClick?: (card: KanbanCard) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  columns,
  cards,
  onCardMove,
  onCardClick,
}) => {
  const [activeCard, setActiveCard] = useState<KanbanCard | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const card = cards.find(c => c.id === active.id);
    setActiveCard(card || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);

    if (!over) return;

    const overId = over.id as string;

    // Check if dropped on a column
    const targetColumn = columns.find(col => col.id === overId);
    if (targetColumn) {
      const card = cards.find(c => c.id === active.id);
      if (card && card.status !== targetColumn.id) {
        onCardMove(active.id as string, targetColumn.id);
      }
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;

    if (!over) return;

    const overId = over.id as string;

    // If hovering over a column, allow drop
    const targetColumn = columns.find(col => col.id === overId);
    if (targetColumn) {
      // Could implement reordering within columns here
    }
  };

  const getCardsForColumn = (columnId: string) => {
    return cards.filter(card => card.status === columnId);
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, p: 2, overflowX: 'auto', minHeight: 600 }}>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
      >
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            id={column.id}
            title={column.title}
            color={column.color}
          >
            <SortableContext
              items={getCardsForColumn(column.id).map(card => card.id)}
              strategy={verticalListSortingStrategy}
            >
              {getCardsForColumn(column.id).map((card) => (
                <SortableItem key={card.id} id={card.id}>
                  <Card
                    sx={{
                      mb: 1,
                      cursor: onCardClick ? 'pointer' : 'default',
                      '&:hover': onCardClick ? { boxShadow: 3 } : {},
                    }}
                    onClick={() => onCardClick?.(card)}
                  >
                    <CardContent sx={{ pb: '16px !important' }}>
                      <Typography variant="h6" component="div" gutterBottom>
                        {card.title}
                      </Typography>
                      {card.subtitle && (
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          {card.subtitle}
                        </Typography>
                      )}
                      <Box sx={{ mt: 1 }}>
                        <Chip
                          label={column.title}
                          size="small"
                          sx={{
                            backgroundColor: column.color || 'primary.main',
                            color: 'white',
                          }}
                        />
                      </Box>
                    </CardContent>
                  </Card>
                </SortableItem>
              ))}
            </SortableContext>
          </KanbanColumn>
        ))}

        <DragOverlay>
          {activeCard ? (
            <Card sx={{ boxShadow: 4, transform: 'rotate(5deg)' }}>
              <CardContent>
                <Typography variant="h6">{activeCard.title}</Typography>
                {activeCard.subtitle && (
                  <Typography variant="body2" color="text.secondary">
                    {activeCard.subtitle}
                  </Typography>
                )}
              </CardContent>
            </Card>
          ) : null}
        </DragOverlay>
      </DndContext>
    </Box>
  );
};