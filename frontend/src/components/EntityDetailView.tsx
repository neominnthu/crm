import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Stack,
  Typography,
  Alert,
  Card,
  CardContent,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { entities } from '../services/api';
import SchemaFormRenderer, { EntityMetadata } from './SchemaFormRenderer';

export interface DynamicEntity {
  id: string;
  tenant_id: string;
  entity_type: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface EntityDetailViewProps {
  entityType: string;
  entityId?: string; // undefined = create new
  metadata: EntityMetadata | { id: string; name: string; description?: string; fields: any[]; relationships?: any[] };
  onSave?: (entity: DynamicEntity) => void;
  onDelete?: (entityId: string) => void;
  onBack: () => void;
}

const formatDate = (dateStr: string): string => {
  return new Date(dateStr).toLocaleString();
};

export const EntityDetailView: React.FC<EntityDetailViewProps> = ({
  entityType,
  entityId,
  metadata,
  onSave,
  onDelete,
  onBack,
}) => {
  const [entity, setEntity] = useState<DynamicEntity | null>(null);
  const [isLoading, setIsLoading] = useState(!!entityId);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadEntity = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await entities.get(entityType, entityId!);
      setEntity(response.data);
    } catch (err) {
      setError('Failed to load entity. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load entity if editing
  useEffect(() => {
    if (entityId) {
      void loadEntity();
    }
  }, [entityId, loadEntity]);

  const handleSubmit = async (formData: Record<string, any>) => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);

      let response;
      if (entityId) {
        // Update existing
        response = await entities.update(entityType, entityId, formData);
      } else {
        // Create new
        response = await entities.create(entityType, formData);
      }

      const savedEntity = response.data;
      setEntity(savedEntity);
      setSuccess(
        `${metadata.name} ${entityId ? 'updated' : 'created'} successfully!`,
      );

      if (onSave) {
        onSave(savedEntity);
      }

      // Stay on detail view for editing, or go back after create
      if (!entityId) {
        // Redirect to edit view after creation
        setTimeout(() => onBack(), 1500);
      }
    } catch (err) {
      setError('Failed to save entity. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      setIsDeleting(true);
      setShowDeleteDialog(false);

      await entities.delete(entityType, entityId!);
      setSuccess('Entity deleted successfully!');

      if (onDelete) {
        onDelete(entityId!);
      }

      // Redirect after deletion
      setTimeout(() => onBack(), 1000);
    } catch (err) {
      setError('Failed to delete entity. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const isEditMode = !!entityId;
  const isLoadingData = isLoading || isDeleting;

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', py: 2 }}>
      {/* Header */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, alignItems: 'center' }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          disabled={isLoadingData || isSaving}
        >
          Back
        </Button>
        <Typography variant="h5">
          {isEditMode ? 'Edit' : 'Create'} {metadata.name}
        </Typography>
      </Stack>

      {/* Alerts */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Loading State */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Entity Info (Edit Mode) */}
          {isEditMode && entity && (
            <Card sx={{ mb: 3, bgcolor: '#f5f5f5' }}>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>ID:</strong> {entity.id}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Created:</strong> {formatDate(entity.created_at)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Updated:</strong> {formatDate(entity.updated_at)}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          )}

          {/* Form */}
          <Box sx={{ mb: 3 }}>
            <SchemaFormRenderer
              metadata={metadata}
              initialData={entity?.data || {}}
              onSubmit={handleSubmit}
              isLoading={isLoadingData || isSaving}
              submitLabel={isEditMode ? 'Update' : 'Create'}
              onCancel={onBack}
              readOnly={isLoadingData}
            />
          </Box>

          {/* Delete Button (Edit Mode) */}
          {isEditMode && (
            <>
              <Divider sx={{ my: 3 }} />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={handleDeleteClick}
                  disabled={isLoadingData}
                >
                  Delete {metadata.name}
                </Button>
              </Box>
            </>
          )}
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this {metadata.name}? This action cannot
            be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setShowDeleteDialog(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EntityDetailView;
