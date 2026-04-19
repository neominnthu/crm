// File: frontend/src/components/Studio/EntityList.tsx
// Purpose: List of available entities in left sidebar
//
// Features:
// - Display all entities
// - Highlight selected entity
// - Search/filter entities

import React, { useState } from 'react';
import {
  List,
  ListItemButton,
  ListItemText,
  TextField,
  Box,
  Typography,
  Chip,
  ListItemIcon,
} from '@mui/material';
import { Apps as AppsIcon } from '@mui/icons-material';

interface Entity {
  entityType: string;
  label: string;
  description?: string;
  customMetadata?: any;
  fields?: any[];
}

interface EntityListProps {
  entities: Entity[];
  selectedEntity: string | null;
  onSelectEntity: (entityType: string) => void;
}

export const EntityList: React.FC<EntityListProps> = ({
  entities,
  selectedEntity,
  onSelectEntity,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = entities.filter(
    (e) =>
      e.entityType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Search */}
      <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search entities..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Box>

      {/* Entities List */}
      <List sx={{ flex: 1, overflow: 'auto' }}>
        {filtered.length === 0 ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography color="textSecondary" variant="body2">
              No entities found
            </Typography>
          </Box>
        ) : (
          filtered.map((entity) => (
            <ListItemButton
              key={entity.entityType}
              selected={selectedEntity === entity.entityType}
              onClick={() => onSelectEntity(entity.entityType)}
            >
              <ListItemIcon>
                <AppsIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={entity.label}
                secondary={
                  <Typography variant="caption" noWrap>
                    {entity.entityType}
                  </Typography>
                }
              />
              {entity.fields && (
                <Chip
                  label={`${entity.fields.length} fields`}
                  size="small"
                  variant="outlined"
                />
              )}
            </ListItemButton>
          ))
        )}
      </List>
    </Box>
  );
};