// File: frontend/src/components/Studio/EntityDesigner.tsx
// Purpose: Main Entity Schema Designer Component
//
// Features:
// - Create new entities
// - Edit entity properties
// - Add/remove/update fields
// - Manage relationships
// - Visual layout builder
//
// Layout: Left sidebar (entity list) + Main panel (entity editor) + Right panel (preview/docs)

import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Tabs,
  Tab,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert,
  Breadcrumbs,
  Link,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { EntityList } from './EntityList';
import { EntityEditor } from './EntityEditor';
import { FieldManager } from './FieldManager';
import { RelationshipEditor } from './RelationshipEditor';
import { useStudioDesigner } from '../../hooks/useStudioDesigner';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index } = props;
  return (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export const EntityDesigner: React.FC = () => {
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newEntityName, setNewEntityName] = useState('');
  const [newEntityLabel, setNewEntityLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    entities,
    currentEntity,
    loadEntities,
    createEntity,
    updateEntity,
    addField,
    updateField,
    removeField,
    createRelationship,
  } = useStudioDesigner();

  useEffect(() => {
    void loadEntities();
  }, [loadEntities]);

  const handleCreateEntity = async () => {
    if (!newEntityName || !newEntityLabel) {
      setError('Entity type and label are required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const entity = await createEntity({
        entityType: newEntityName.toLowerCase(),
        label: newEntityLabel,
      });
      setSelectedEntity(entity.entityType);
      setCreateDialogOpen(false);
      setNewEntityName('');
      setNewEntityLabel('');
      await loadEntities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create entity');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEntity = (entityType: string) => {
    setSelectedEntity(entityType);
    setTabValue(0);
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', flexDirection: 'column' }}>
      {/* Header */}
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Entity Schema Designer
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{ backgroundColor: '#fff', color: '#1976d2' }}
          >
            New Entity
          </Button>
        </Toolbar>
      </AppBar>

      {/* Breadcrumb */}
      {selectedEntity && (
        <Box sx={{ px: 3, py: 1, backgroundColor: '#f5f5f5' }}>
          <Breadcrumbs>
            <Link
              component="button"
              color="inherit"
              onClick={() => setSelectedEntity(null)}
              sx={{ cursor: 'pointer' }}
            >
              Studio
            </Link>
            <Typography color="textPrimary">{currentEntity?.label || selectedEntity}</Typography>
          </Breadcrumbs>
        </Box>
      )}

      {/* Main Content */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar - Entity List */}
        <Paper
          sx={{
            width: '250px',
            overflowY: 'auto',
            borderRadius: 0,
            boxShadow: 'none',
            borderRight: '1px solid #e0e0e0',
          }}
        >
          <EntityList
            entities={entities}
            selectedEntity={selectedEntity}
            onSelectEntity={handleSelectEntity}
          />
        </Paper>

        {/* Main Panel */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {selectedEntity && currentEntity ? (
            <>
              {/* Tabs */}
              <AppBar position="static" color="default" elevation={0}>
                <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
                  <Tab label="Properties" />
                  <Tab label="Fields" />
                  <Tab label="Relationships" />
                  <Tab label="Preview" />
                </Tabs>
              </AppBar>

              {/* Tab Content */}
              <Box sx={{ flex: 1, overflow: 'auto' }}>
                <TabPanel value={tabValue} index={0}>
                  <EntityEditor
                    entity={currentEntity}
                    onUpdate={async (updates) => {
                      await updateEntity(selectedEntity, updates);
                      await loadEntities();
                    }}
                  />
                </TabPanel>

                <TabPanel value={tabValue} index={1}>
                  <FieldManager
                    entity={currentEntity}
                    entityType={selectedEntity}
                    onAddField={addField}
                    onUpdateField={updateField}
                    onRemoveField={removeField}
                  />
                </TabPanel>

                <TabPanel value={tabValue} index={2}>
                  <RelationshipEditor
                    entityType={selectedEntity}
                    onCreateRelationship={createRelationship}
                    existingEntities={entities.map(e => e.entityType)}
                  />
                </TabPanel>

                <TabPanel value={tabValue} index={3}>
                  <Box sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>
                      Entity Preview
                    </Typography>
                    <Paper sx={{ p: 2, backgroundColor: '#f5f5f5' }}>
                      <pre style={{ overflow: 'auto' }}>
                        {JSON.stringify(currentEntity, null, 2)}
                      </pre>
                    </Paper>
                  </Box>
                </TabPanel>
              </Box>
            </>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
              <Typography color="textSecondary" variant="h6">
                Select an entity to edit
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Create Entity Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Create New Entity</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField
            label="Entity Type (machine name)"
            fullWidth
            value={newEntityName}
            onChange={(e) => setNewEntityName(e.target.value)}
            placeholder="e.g., customer_lead"
            helperText="Lowercase letters, numbers, and underscores only"
            sx={{ mb: 2 }}
          />
          <TextField
            label="Display Label"
            fullWidth
            value={newEntityLabel}
            onChange={(e) => setNewEntityLabel(e.target.value)}
            placeholder="e.g., Customer Lead"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleCreateEntity}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};