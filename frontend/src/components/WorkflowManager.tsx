import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
  Divider,
  Alert,
  Chip,
} from '@mui/material';
import { workflows } from '../services/api';

interface WorkflowRecord {
  id: string;
  name: string;
  entity_type: string;
  trigger_type: string;
  is_active: boolean;
  priority: number;
  description?: string;
}

interface WorkflowExecution {
  id: string;
  workflow_id: string;
  status: string;
  started_at: string;
  finished_at?: string;
  details?: Record<string, any>;
}

const defaultWorkflowTemplate = {
  name: 'My Workflow',
  description: 'Auto-run workflow',
  entity_type: 'Deal',
  trigger_type: 'on_create',
  trigger_config: { fields: [] },
  conditions: [],
  actions: [
    {
      type: 'log_activity',
      config: { message: 'Workflow executed' },
    },
  ],
  is_active: true,
  priority: 10,
  error_handling: 'stop',
  max_retries: 3,
};

const WorkflowManager: React.FC = () => {
  const [workflowsList, setWorkflowsList] = useState<WorkflowRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [openEditor, setOpenEditor] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [workflowJson, setWorkflowJson] = useState(JSON.stringify(defaultWorkflowTemplate, null, 2));
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowRecord | null>(null);
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [isExecutionsLoading, setIsExecutionsLoading] = useState(false);

  const loadWorkflows = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await workflows.list();
      setWorkflowsList(response.data.data || response.data);
    } catch (err) {
      setError('Unable to load workflows. Please refresh.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const openWorkflowEditor = (mode: 'create' | 'edit', workflow?: WorkflowRecord) => {
    setEditorMode(mode);
    setSelectedWorkflow(mode === 'edit' ? workflow || null : null);
    setWorkflowJson(
      mode === 'edit' && workflow
        ? JSON.stringify(workflow, null, 2)
        : JSON.stringify(defaultWorkflowTemplate, null, 2),
    );
    setError(null);
    setSuccess(null);
    setOpenEditor(true);
  };

  const handleSaveWorkflow = async () => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);
      const payload = JSON.parse(workflowJson);

      if (editorMode === 'edit' && selectedWorkflow) {
        const response = await workflows.update(selectedWorkflow.id, payload);
        const updated = response.data.data || response.data;
        setSuccess(`Workflow ${updated.name || 'updated'} saved successfully.`);
      } else {
        const response = await workflows.create(payload);
        const created = response.data.data || response.data;
        setSuccess(`Workflow ${created.name || 'created'} created successfully.`);
      }

      setOpenEditor(false);
      setSelectedWorkflow(null);
      setEditorMode('create');
      setWorkflowJson(JSON.stringify(defaultWorkflowTemplate, null, 2));
      await loadWorkflows();
    } catch (err) {
      setError('Invalid workflow JSON or server error.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);
      await workflows.delete(id);
      setSuccess('Workflow deleted successfully.');
      if (selectedWorkflow?.id === id) {
        setSelectedWorkflow(null);
        setExecutions([]);
      }
      await loadWorkflows();
    } catch (err) {
      setError('Unable to delete workflow.');
    } finally {
      setIsSaving(false);
    }
  };

  const triggerWorkflow = async (workflowId: string) => {
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);
      const response = await workflows.trigger(workflowId, {});
      const triggerResult = response.data.data || response.data;
      setSuccess(`Workflow triggered: ${triggerResult.id}`);
      if (selectedWorkflow?.id === workflowId) {
        await loadExecutions(workflowId);
      }
    } catch (err) {
      setError('Unable to trigger workflow.');
    } finally {
      setIsSaving(false);
    }
  };

  const loadExecutions = async (workflowId: string) => {
    try {
      setIsExecutionsLoading(true);
      setError(null);
      const response = await workflows.executions(workflowId);
      setExecutions(response.data.data || response.data || []);
    } catch (err) {
      setError('Unable to load workflow executions.');
    } finally {
      setIsExecutionsLoading(false);
    }
  };

  const handleSelectWorkflow = async (workflow: WorkflowRecord) => {
    setSelectedWorkflow(workflow);
    await loadExecutions(workflow.id);
  };

  const clearSelectedWorkflow = () => {
    setSelectedWorkflow(null);
    setExecutions([]);
  };

  const openEditWorkflow = (workflow: WorkflowRecord) => {
    openWorkflowEditor('edit', workflow);
  };

  return (
    <Box sx={{ py: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Workflow Automation</Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={loadWorkflows} disabled={isLoading || isSaving}>
            Refresh
          </Button>
          <Button variant="contained" onClick={() => openWorkflowEditor('create')}>
            Create Workflow
          </Button>
        </Stack>
      </Stack>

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

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : workflowsList.length === 0 ? (
        <Alert severity="info">No workflows found. Create one to get started.</Alert>
      ) : (
        <Stack spacing={2}>
          {workflowsList.map((workflow) => (
            <Card key={workflow.id}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                  <Box>
                    <Typography variant="h6">{workflow.name}</Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {workflow.description || 'No description provided.'}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Entity:</strong> {workflow.entity_type}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Trigger:</strong> {workflow.trigger_type}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    <Chip label={`Priority ${workflow.priority}`} size="small" />
                    <Chip label={workflow.is_active ? 'Active' : 'Inactive'} color={workflow.is_active ? 'success' : 'default'} size="small" />
                  </Stack>
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Stack direction="row" spacing={1}>
                  <Button variant="contained" onClick={() => handleSelectWorkflow(workflow)}>
                    View Executions
                  </Button>
                  <Button variant="outlined" onClick={() => openEditWorkflow(workflow)} disabled={isSaving}>
                    Edit
                  </Button>
                  <Button variant="outlined" onClick={() => triggerWorkflow(workflow.id)} disabled={isSaving}>
                    Trigger
                  </Button>
                  <Button variant="outlined" color="error" onClick={() => handleDelete(workflow.id)} disabled={isSaving}>
                    Delete
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {selectedWorkflow && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
              <Box>
                <Typography variant="h6">{selectedWorkflow.name}</Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {selectedWorkflow.description || 'Workflow details and recent executions.'}
                </Typography>
                <Typography variant="body2">
                  <strong>Entity:</strong> {selectedWorkflow.entity_type}
                </Typography>
                <Typography variant="body2">
                  <strong>Trigger:</strong> {selectedWorkflow.trigger_type}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" onClick={() => openEditWorkflow(selectedWorkflow)}>
                  Edit
                </Button>
                <Button variant="outlined" onClick={() => triggerWorkflow(selectedWorkflow.id)} disabled={isSaving}>
                  Trigger
                </Button>
                <Button variant="text" onClick={clearSelectedWorkflow}>
                  Close
                </Button>
              </Stack>
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Recent Executions
            </Typography>

            {isExecutionsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : executions.length === 0 ? (
              <Typography color="text.secondary">No executions available yet.</Typography>
            ) : (
              <Stack spacing={1}>
                {executions.map((execution) => (
                  <Card key={execution.id} variant="outlined" sx={{ p: 1 }}>
                    <Stack spacing={0.5}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {execution.status}
                      </Typography>
                      <Typography variant="body2">
                        Started: {new Date(execution.started_at).toLocaleString()}
                      </Typography>
                      <Typography variant="body2">
                        Finished: {execution.finished_at ? new Date(execution.finished_at).toLocaleString() : 'In progress'}
                      </Typography>
                      {execution.details && (
                        <Typography variant="caption" color="text.secondary">
                          {JSON.stringify(execution.details)}
                        </Typography>
                      )}
                    </Stack>
                  </Card>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={openEditor} onClose={() => setOpenEditor(false)} fullWidth maxWidth="md">
        <DialogTitle>{editorMode === 'edit' ? 'Edit Workflow' : 'Create Workflow'}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Define workflow configuration as JSON. Example structure is preloaded.
          </Typography>
          <TextField
            label="Workflow JSON"
            value={workflowJson}
            onChange={(e) => setWorkflowJson(e.target.value)}
            multiline
            minRows={12}
            fullWidth
            sx={{ width: '100%' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditor(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSaveWorkflow} variant="contained" disabled={isSaving}>
            {isSaving ? 'Saving...' : editorMode === 'edit' ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WorkflowManager;
