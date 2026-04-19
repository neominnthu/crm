// File: frontend/src/components/Studio/RelationshipEditor.tsx
// Purpose: Manage relationships between entities
//
// Features:
// - Create many-to-one relationships
// - Create one-to-many relationships
// - Create many-to-many relationships
// - Reverse field mapping
// - Cascade delete options

import React, { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Typography,
  IconButton,
  Alert,
  Stack,
  Card,
  CardContent,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  Link as LinkIcon,
} from '@mui/icons-material';

interface Relationship {
  name: string;
  type: 'many2one' | 'one2many' | 'many2many';
  toEntity: string;
}

interface RelationshipEditorProps {
  entityType: string;
  existingEntities: string[];
  onCreateRelationship: (dto: any) => Promise<void>;
}

const RELATIONSHIP_TYPES = [
  { value: 'many2one', label: 'Many-to-One' },
  { value: 'one2many', label: 'One-to-Many' },
  { value: 'many2many', label: 'Many-to-Many' },
];

export const RelationshipEditor: React.FC<RelationshipEditorProps> = ({
  entityType,
  existingEntities,
  onCreateRelationship,
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [relName, setRelName] = useState('');
  const [relType, setRelType] = useState<'many2one' | 'one2many' | 'many2many'>('many2one');
  const [targetEntity, setTargetEntity] = useState('');
  const [reverseFieldName, setReverseFieldName] = useState('');
  const [cascadeDelete, setCascadeDelete] = useState(false);

  const otherEntities = existingEntities.filter(e => e !== entityType);

  const handleOpenDialog = () => {
    setRelName('');
    setRelType('many2one');
    setTargetEntity('');
    setReverseFieldName('');
    setCascadeDelete(false);
    setError(null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
  };

  const handleCreateRelationship = async () => {
    if (!relName || !targetEntity) {
      setError('Relationship name and target entity are required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const relDto = {
        name: relName,
        fromEntity: entityType,
        toEntity: targetEntity,
        type: relType,
        fromFieldName: relName.toLowerCase(),
        toFieldName: reverseFieldName || `${entityType}_ids`,
        cascadeDelete,
      };

      await onCreateRelationship(relDto);

      setRelationships([
        ...relationships,
        {
          name: relName,
          type: relType,
          toEntity: targetEntity,
        },
      ]);

      handleCloseDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create relationship');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">
          Relationships
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenDialog}
          disabled={otherEntities.length === 0}
        >
          Add Relationship
        </Button>
      </Box>

      {otherEntities.length === 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Create more entities to establish relationships.
        </Alert>
      )}

      {relationships.length === 0 ? (
        <Card sx={{ backgroundColor: '#f5f5f5' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <LinkIcon sx={{ fontSize: 48, color: '#ccc' }} />
              <Typography color="textSecondary">
                No relationships defined yet.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Type</strong></TableCell>
                <TableCell><strong>Target Entity</strong></TableCell>
                <TableCell align="right"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {relationships.map((rel) => (
                <TableRow key={rel.name}>
                  <TableCell>{rel.name}</TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ backgroundColor: '#e3f2fd', p: 1, borderRadius: 1 }}>
                      {rel.type}
                    </Typography>
                  </TableCell>
                  <TableCell>{rel.toEntity}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" disabled color="error">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Relationship Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Relationship</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Relationship Name"
              fullWidth
              value={relName}
              onChange={(e) => setRelName(e.target.value)}
              placeholder="e.g., customer"
              helperText="Name for this relationship"
            />

            <FormControl fullWidth>
              <InputLabel>Relationship Type</InputLabel>
              <Select
                value={relType}
                onChange={(e) => setRelType(e.target.value as any)}
                label="Relationship Type"
              >
                {RELATIONSHIP_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label} - {type.value === 'many2one' ? 'This entity → One target' : type.value === 'one2many' ? 'This entity ← Many targets' : 'Many-to-many through junction'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Target Entity</InputLabel>
              <Select
                value={targetEntity}
                onChange={(e) => setTargetEntity(e.target.value)}
                label="Target Entity"
              >
                {otherEntities.map((entity) => (
                  <MenuItem key={entity} value={entity}>
                    {entity}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Reverse Field Name"
              fullWidth
              value={reverseFieldName}
              onChange={(e) => setReverseFieldName(e.target.value)}
              placeholder={`e.g., ${entityType}_ids`}
              helperText="Field name in the target entity"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={cascadeDelete}
                  onChange={(e) => setCascadeDelete(e.target.checked)}
                />
              }
              label="Cascade delete (delete related records)"
            />

            <Typography variant="caption" color="textSecondary">
              💡 Many-to-One: This entity references one target record
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreateRelationship}
            disabled={loading}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};