import React, { useState } from 'react';
import {
  Box,
  Button,
  Container,
  MenuItem,
  Select,
  SelectChangeEvent,
  Tab,
  Tabs,
  TextField,
  Typography,
  Paper,
  Stack,
  Alert,
  CircularProgress,
} from '@mui/material';
import api, { setAuthToken, metadata as metadataApi, entities as entitiesApi } from '../services/api';
import EntityListView from './EntityListView';
import EntityDetailView from './EntityDetailView';
import WorkflowManager from './WorkflowManager';
import AuditViewer from './AuditViewer';
import DashboardLayout from './dashboard/DashboardLayout';
import { useDashboard } from '../hooks/useDashboard';
import { FieldMetadata } from './SchemaFormRenderer';

interface MetadataEntity {
  id: string;
  name: string;
  description?: string;
  fields: FieldMetadata[];
  relationships?: any[];
}

enum ViewMode {
  LOGIN = 'login',
  ENTITY_LIST = 'list',
  ENTITY_CREATE = 'create',
  ENTITY_EDIT = 'edit',
}

interface DynamicEntity {
  id: string;
  tenant_id: string;
  entity_type: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

const Dashboard: React.FC = () => {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<MetadataEntity[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<string>('');
  const [selectedEntityData, setSelectedEntityData] = useState<DynamicEntity | null>(null);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'info' | 'error' | 'success'>('info');
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.LOGIN);
  const [activeSection, setActiveSection] = useState<'dashboard' | 'entities' | 'workflows' | 'audit'>('dashboard');
  const [isLoading, setIsLoading] = useState(false);

  // Dashboard hook
  const {
    widgets,
    entityTypes,
    saveDashboardConfig,
  } = useDashboard();

  const handleLogin = async () => {
    try {
      setIsLoading(true);
      setMessage('');
      const response = await api.post('/auth/login', {
        email: loginEmail,
        password: loginPassword,
      });
      const accessToken = response.data.access_token;
      setToken(accessToken);
      setAuthToken(accessToken);
      setMessageType('success');
      setMessage('Login successful. Loading metadata...');
      await loadMetadata();
      setViewMode(ViewMode.ENTITY_LIST);
    } catch (error) {
      setMessageType('error');
      setMessage('Login failed. Check credentials and tenant context.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMetadata = async () => {
    try {
      setIsLoading(true);
      const response = await metadataApi.getEntities();
      setMetadata(response.data);
      if (response.data.length > 0) {
        setSelectedEntity(response.data[0].name);
      }
    } catch (error) {
      setMessageType('error');
      setMessage('Unable to load metadata. Ensure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setAuthToken(null);
    setMetadata([]);
    setSelectedEntity('');
    setLoginEmail('');
    setLoginPassword('');
    setViewMode(ViewMode.LOGIN);
    setActiveSection('dashboard');
    setMessage('');
  };

  const handleEntityChange = (event: SelectChangeEvent<string>) => {
    setSelectedEntity(event.target.value);
    setSelectedEntityData(null);
  };

  const handleSelectEntity = (entity: DynamicEntity) => {
    setSelectedEntityData(entity);
    setViewMode(ViewMode.ENTITY_EDIT);
  };

  const handleCreateNew = () => {
    setSelectedEntityData(null);
    setViewMode(ViewMode.ENTITY_CREATE);
  };

  const handleSaveEntity = (entity: DynamicEntity) => {
    setSelectedEntityData(entity);
    setMessageType('success');
    setMessage(`${selectedEntity} saved successfully!`);
    // Refresh list could be triggered here
  };

  const handleDeleteEntity = async (entityId: string) => {
    await entitiesApi.delete(selectedEntity, entityId);
    setSelectedEntityData(null);
    setViewMode(ViewMode.ENTITY_LIST);
    setMessageType('success');
    setMessage(`${selectedEntity} deleted successfully!`);
  };

  const handleBackToList = () => {
    setSelectedEntityData(null);
    setViewMode(ViewMode.ENTITY_LIST);
  };

  // Compute current entity metadata based on selectedEntity
  const currentMetadata = metadata.find((m) => m.name === selectedEntity);

  const renderSectionContent = () => {
    if (activeSection === 'dashboard') {
      return (
        <DashboardLayout
          widgets={widgets}
          entityTypes={entityTypes}
          onWidgetsChange={saveDashboardConfig}
        />
      );
    }
    if (activeSection === 'entities') {
      if (!currentMetadata) {
        return (
          <EntityListView
            entityType={selectedEntity}
            fields={[]}
            onSelectEntity={handleSelectEntity}
            onCreateNew={handleCreateNew}
            onDelete={handleDeleteEntity}
          />
        );
      }
      return (
        <Box>
          {viewMode === ViewMode.ENTITY_LIST && (
            <EntityListView
              entityType={selectedEntity}
              fields={currentMetadata.fields}
              onSelectEntity={handleSelectEntity}
              onCreateNew={handleCreateNew}
              onDelete={handleDeleteEntity}
            />
          )}

          {viewMode === ViewMode.ENTITY_CREATE && (
            <EntityDetailView
              entityType={selectedEntity}
              metadata={currentMetadata}
              onSave={handleSaveEntity}
              onBack={handleBackToList}
            />
          )}

          {viewMode === ViewMode.ENTITY_EDIT && selectedEntityData && (
            <EntityDetailView
              entityType={selectedEntity}
              entityId={selectedEntityData.id}
              metadata={currentMetadata}
              onSave={handleSaveEntity}
              onDelete={handleDeleteEntity}
              onBack={handleBackToList}
            />
          )}
        </Box>
      );
    }
    if (activeSection === 'workflows') {
      return <WorkflowManager />;
    }
    if (activeSection === 'audit') {
      return <AuditViewer />;
    }
    return (
      <Alert severity="warning">
        Please select a section to continue.
      </Alert>
    );
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        🚀 Modular CRM Dashboard
      </Typography>

      {/* Message Alert */}
      {message && (
        <Alert
          severity={messageType}
          onClose={() => setMessage('')}
          sx={{ mb: 2 }}
        >
          {message}
        </Alert>
      )}

      {/* Login View */}
      {token === null ? (
        <Paper sx={{ p: 3, maxWidth: 400, mx: 'auto' }}>
          <Typography variant="h6" gutterBottom>
            Sign In
          </Typography>
          <TextField
            fullWidth
            label="Email"
            margin="normal"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            disabled={isLoading}
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            margin="normal"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            disabled={isLoading}
          />
          <Button
            fullWidth
            variant="contained"
            onClick={handleLogin}
            sx={{ mt: 3 }}
            disabled={isLoading}
          >
            {isLoading ? <CircularProgress size={24} /> : 'Login'}
          </Button>

          {/* Demo Credentials */}
          <Typography variant="caption" display="block" sx={{ mt: 2, color: 'text.secondary' }}>
            Demo: user1@tenant1.com / hash
          </Typography>
        </Paper>
      ) : (
        <>
          {/* Navigation Bar */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              mb: 3,
              p: 2,
              bgcolor: '#f5f5f5',
              borderRadius: 1,
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems="center" spacing={2}>
              <Tabs
                value={activeSection}
                onChange={(_, value) => setActiveSection(value)}
                textColor="primary"
                indicatorColor="primary"
                sx={{ flex: 1 }}
              >
                <Tab value="dashboard" label="Dashboard" />
                <Tab value="entities" label="Entities" />
                <Tab value="workflows" label="Workflows" />
                <Tab value="audit" label="Audit" />
              </Tabs>
              <Button onClick={handleLogout} variant="outlined">
                Logout
              </Button>
            </Stack>
            {activeSection === 'entities' && (
              <Stack direction="row" spacing={2} alignItems="center">
                <Typography variant="subtitle1">Entity:</Typography>
                <Select
                  value={selectedEntity}
                  onChange={handleEntityChange}
                  sx={{ minWidth: 200 }}
                >
                  {metadata.map((entity) => (
                    <MenuItem key={entity.id} value={entity.name}>
                      {entity.name}
                    </MenuItem>
                  ))}
                </Select>
              </Stack>
            )}
          </Box>

          {/* Content Area */}
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ height: 'calc(100vh - 200px)' }}>
              {activeSection === 'dashboard' && (
                <DashboardLayout
                  widgets={widgets}
                  entityTypes={entityTypes}
                  onWidgetsChange={saveDashboardConfig}
                  onCreateNew={() => {
                    setActiveSection('entities');
                    setViewMode(ViewMode.ENTITY_CREATE);
                  }}
                  onSelectEntity={(entity) => {
                    setSelectedEntityData(entity);
                    setSelectedEntity(entity.entity_type);
                    setActiveSection('entities');
                    setViewMode(ViewMode.ENTITY_EDIT);
                  }}
                />
              )}

            </Box>
          )}

          {renderSectionContent()}
        </>
      )}
    </Container>
  );
};

export default Dashboard;