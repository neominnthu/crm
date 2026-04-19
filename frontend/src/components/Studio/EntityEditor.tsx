// File: frontend/src/components/Studio/EntityEditor.tsx
// Purpose: Edit entity properties (name, label, icon, color, description)
//
// Fields:
// - Label (display name)
// - Description
// - Icon selector
// - Color picker

import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  Stack,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';

interface Entity {
  id?: string;
  entityType: string;
  label: string;
  description?: string;
  customMetadata?: any;
}

interface EntityEditorProps {
  entity: Entity;
  onUpdate: (updates: Partial<Entity>) => Promise<void>;
}

export const EntityEditor: React.FC<EntityEditorProps> = ({
  entity,
  onUpdate,
}) => {
  const [label, setLabel] = useState(entity.label);
  const [description, setDescription] = useState(entity.description || '');
  const [icon, setIcon] = useState(entity.customMetadata?.icon || '');
  const [color, setColor] = useState(entity.customMetadata?.color || '#1976d2');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const customMetadata = {
        ...entity.customMetadata,
        icon,
        color,
      };

      await onUpdate({
        label,
        description,
        customMetadata,
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update entity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Entity Properties
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>Entity updated successfully</Alert>}

      <Stack spacing={3}>
        {/* Entity Type (read-only) */}
        <TextField
          label="Entity Type"
          fullWidth
          value={entity.entityType}
          disabled
          helperText="Entity type cannot be changed"
        />

        {/* Label */}
        <TextField
          label="Display Label"
          fullWidth
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          helperText="User-friendly name for this entity"
        />

        {/* Description */}
        <TextField
          label="Description"
          fullWidth
          multiline
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          helperText="Brief description of this entity's purpose"
        />

        {/* Icon */}
        <TextField
          label="Icon Name"
          fullWidth
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          placeholder="e.g., person, briefcase, star"
          helperText="Material-UI icon name"
        />

        {/* Color */}
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Color
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              style={{
                width: '80px',
                height: '40px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            />
            <TextField
              label="Color Code"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              size="small"
              sx={{ width: '150px' }}
            />
          </Box>
        </Box>

        {/* Save Button */}
        <Grid container spacing={2} justifyContent="flex-end">
          <Grid item>
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
              onClick={handleSave}
              disabled={loading}
            >
              Save Changes
            </Button>
          </Grid>
        </Grid>
      </Stack>
    </Paper>
  );
};