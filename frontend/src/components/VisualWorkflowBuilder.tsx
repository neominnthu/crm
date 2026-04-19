import React, { useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
  IconButton,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface WorkflowStep {
  id: string;
  type: 'trigger' | 'condition' | 'action';
  config: any;
  label: string;
}

interface SortableItemProps {
  id: string;
  step: WorkflowStep;
  onUpdate: (stepId: string, updates: Partial<WorkflowStep>) => void;
  onDelete: (stepId: string) => void;
}

const SortableItem: React.FC<SortableItemProps> = ({ id, step, onUpdate, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const renderStepConfig = (step: WorkflowStep) => {
    switch (step.type) {
      case 'trigger':
        return (
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Trigger Type</InputLabel>
              <Select
                value={step.config.type || ''}
                onChange={(e) => onUpdate(step.id, {
                  config: { ...step.config, type: e.target.value }
                })}
              >
                {triggerTypes.map(type => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {step.config.type === 'on_update' && (
              <TextField
                label="Fields to Watch (comma-separated)"
                value={step.config.fields?.join(', ') || ''}
                onChange={(e) => onUpdate(step.id, {
                  config: {
                    ...step.config,
                    fields: e.target.value.split(',').map((s: string) => s.trim())
                  }
                })}
                fullWidth
              />
            )}
          </Box>
        );

      case 'condition':
        return (
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Condition Type</InputLabel>
              <Select
                value={step.config.type || ''}
                onChange={(e) => onUpdate(step.id, {
                  config: { ...step.config, type: e.target.value }
                })}
              >
                {conditionTypes.map(type => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {step.config.type === 'field_equals' && (
              <>
                <TextField
                  label="Field Name"
                  value={step.config.field || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, field: e.target.value }
                  })}
                  fullWidth
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="Expected Value"
                  value={step.config.value || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, value: e.target.value }
                  })}
                  fullWidth
                />
              </>
            )}
            {step.config.type === 'domain' && (
              <TextField
                label="Domain Query (e.g., status = 'won' AND amount > 1000)"
                value={step.config.domain || ''}
                onChange={(e) => onUpdate(step.id, {
                  config: { ...step.config, domain: e.target.value }
                })}
                fullWidth
                multiline
                rows={3}
              />
            )}
          </Box>
        );

      case 'action':
        return (
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Action Type</InputLabel>
              <Select
                value={step.config.type || ''}
                onChange={(e) => onUpdate(step.id, {
                  config: { ...step.config, type: e.target.value }
                })}
              >
                {actionTypes.map(type => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {step.config.type === 'create_record' && (
              <>
                <TextField
                  label="Target Entity Type"
                  value={step.config.target_entity || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, target_entity: e.target.value }
                  })}
                  fullWidth
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="Data (JSON)"
                  value={JSON.stringify(step.config.data || {}, null, 2)}
                  onChange={(e) => {
                    try {
                      const data = JSON.parse(e.target.value);
                      onUpdate(step.id, {
                        config: { ...step.config, data }
                      });
                    } catch (err) {
                      // Invalid JSON, ignore
                    }
                  }}
                  fullWidth
                  multiline
                  rows={4}
                />
              </>
            )}
            {step.config.type === 'send_email' && (
              <>
                <TextField
                  label="To Email"
                  value={step.config.to || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, to: e.target.value }
                  })}
                  fullWidth
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="Subject"
                  value={step.config.subject || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, subject: e.target.value }
                  })}
                  fullWidth
                  sx={{ mb: 2 }}
                />
                <TextField
                  label="Message"
                  value={step.config.body || ''}
                  onChange={(e) => onUpdate(step.id, {
                    config: { ...step.config, body: e.target.value }
                  })}
                  fullWidth
                  multiline
                  rows={3}
                />
              </>
            )}
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      elevation={2}
      sx={{ p: 2, cursor: 'grab', '&:active': { cursor: 'grabbing' } }}
      {...attributes}
      {...listeners}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" alignItems="center" spacing={1}>
          <Chip
            label={step.type.toUpperCase()}
            color={
              step.type === 'trigger' ? 'primary' :
              step.type === 'condition' ? 'warning' : 'success'
            }
            size="small"
          />
          <Typography variant="subtitle1">{step.label}</Typography>
        </Stack>
        <IconButton
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(step.id);
          }}
          color="error"
        >
          <DeleteIcon />
        </IconButton>
      </Stack>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>Configure {step.type}</Typography>
        </AccordionSummary>
        <AccordionDetails>
          {renderStepConfig(step)}
        </AccordionDetails>
      </Accordion>
    </Paper>
  );
};

interface VisualWorkflowBuilderProps {
  open: boolean;
  onClose: () => void;
  onSave: (workflow: any) => void;
  initialWorkflow?: any;
}

const triggerTypes = [
  { value: 'on_create', label: 'When Record Created' },
  { value: 'on_update', label: 'When Record Updated' },
  { value: 'on_delete', label: 'When Record Deleted' },
  { value: 'manual', label: 'Manual Trigger' },
];

const conditionTypes = [
  { value: 'field_equals', label: 'Field Equals' },
  { value: 'field_changed', label: 'Field Changed' },
  { value: 'domain', label: 'Domain Query' },
];

const actionTypes = [
  { value: 'create_record', label: 'Create Record' },
  { value: 'update_record', label: 'Update Record' },
  { value: 'send_email', label: 'Send Email' },
  { value: 'call_webhook', label: 'Call Webhook' },
  { value: 'log_activity', label: 'Log Activity' },
];

const VisualWorkflowBuilder: React.FC<VisualWorkflowBuilderProps> = ({
  open,
  onClose,
  onSave,
  initialWorkflow,
}) => {
  const [name, setName] = useState(initialWorkflow?.name || '');
  const [description, setDescription] = useState(initialWorkflow?.description || '');
  const [entityType, setEntityType] = useState(initialWorkflow?.entity_type || 'Deal');
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [isActive] = useState(initialWorkflow?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const addStep = useCallback((type: 'trigger' | 'condition' | 'action') => {
    const newStep: WorkflowStep = {
      id: `step_${Date.now()}`,
      type,
      config: {},
      label: `New ${type}`,
    };
    setSteps(prev => [...prev, newStep]);
  }, []);

  const updateStep = useCallback((stepId: string, updates: Partial<WorkflowStep>) => {
    setSteps(prev => prev.map(step =>
      step.id === stepId ? { ...step, ...updates } : step
    ));
  }, []);

  const deleteStep = useCallback((stepId: string) => {
    setSteps(prev => prev.filter(step => step.id !== stepId));
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSteps((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }, []);

  const generateWorkflowJson = useCallback(() => {
    const triggers = steps.filter(s => s.type === 'trigger');
    const conditions = steps.filter(s => s.type === 'condition');
    const actions = steps.filter(s => s.type === 'action');

    if (triggers.length === 0) {
      setError('Workflow must have at least one trigger');
      return null;
    }

    if (actions.length === 0) {
      setError('Workflow must have at least one action');
      return null;
    }

    const workflow = {
      name,
      description,
      entity_type: entityType,
      trigger_type: triggers[0].config.type || 'manual',
      trigger_config: triggers[0].config,
      conditions: conditions.map(c => c.config),
      actions: actions.map(a => a.config),
      is_active: isActive,
      priority: 10,
      error_handling: 'stop',
      max_retries: 3,
    };

    return workflow;
  }, [name, description, entityType, steps, isActive]);

  const handleSave = () => {
    const workflow = generateWorkflowJson();
    if (workflow) {
      onSave(workflow);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Visual Workflow Builder</Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addStep('trigger')}
            >
              Add Trigger
            </Button>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addStep('condition')}
            >
              Add Condition
            </Button>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addStep('action')}
            >
              Add Action
            </Button>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Workflow Settings</Typography>
                <Stack spacing={2}>
                  <TextField
                    label="Workflow Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    label="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    fullWidth
                    multiline
                    rows={2}
                  />
                  <TextField
                    label="Entity Type"
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value)}
                    fullWidth
                  />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Workflow Steps</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Drag and drop to reorder steps. Configure each step below.
                </Typography>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                    <Stack spacing={2}>
                      {steps.map((step) => (
                        <SortableItem
                          key={step.id}
                          id={step.id}
                          step={step}
                          onUpdate={updateStep}
                          onDelete={deleteStep}
                        />
                      ))}
                    </Stack>
                  </SortableContext>
                </DndContext>

                {steps.length === 0 && (
                  <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                    No steps added yet. Use the buttons above to add triggers, conditions, and actions.
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!name || steps.length === 0}
        >
          Save Workflow
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default VisualWorkflowBuilder;