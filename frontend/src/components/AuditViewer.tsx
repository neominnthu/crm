import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { audit } from '../services/api';

const entityTypes = ['Deal', 'Contact', 'Account', 'Opportunity', 'Task'];

type AuditHistoryMode = 'entity' | 'user' | 'field';

const AuditViewer: React.FC = () => {
  const [entityType, setEntityType] = useState('Deal');
  const [entityId, setEntityId] = useState('');
  const [userId, setUserId] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [mode, setMode] = useState<AuditHistoryMode>('entity');
  const [history, setHistory] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      setError(null);
      let response;

      if (mode === 'user') {
        if (!userId) {
          setError('User ID is required for user activity.');
          return;
        }
        response = await audit.userActivity(userId, startDate || undefined, endDate || undefined);
        setHistory(response.data.data || response.data);
        return;
      }

      if (mode === 'field') {
        if (!fieldName) {
          setError('Field name is required for field changes.');
          return;
        }
        response = await audit.fieldChanges(entityType, fieldName, 100);
        setHistory(response.data.data || response.data);
        return;
      }

      if (!entityId) {
        setError('Entity ID is required to fetch history.');
        return;
      }
      response = await audit.history(entityType, entityId);
      setHistory(response.data.data || response.data);
    } catch (err) {
      setError('Unable to fetch audit trail.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setIsStatsLoading(true);
      setError(null);
      const response = await audit.stats();
      setStats(response.data.data || response.data);
    } catch (err) {
      setError('Unable to fetch audit statistics.');
    } finally {
      setIsStatsLoading(false);
    }
  };

  const exportAuditTrail = async () => {
    try {
      setIsExporting(true);
      setError(null);
      const response = await audit.export(entityType);
      const data = response.data.data || response.data;
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-trail-${entityType || 'all'}-${new Date().toISOString()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Unable to export audit trail.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Audit Trail & Activity
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {mode === 'user' ? 'User Activity' : mode === 'field' ? 'Field Changes' : 'Entity History'}
          </Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                label="History Mode"
                select
                value={mode}
                fullWidth
                onChange={(e) => setMode(e.target.value as AuditHistoryMode)}
              >
                <MenuItem value="entity">Entity History</MenuItem>
                <MenuItem value="user">User Activity</MenuItem>
                <MenuItem value="field">Field Changes</MenuItem>
              </TextField>
            </Grid>
            {mode !== 'user' && (
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Entity Type"
                  select
                  value={entityType}
                  fullWidth
                  onChange={(e) => setEntityType(e.target.value)}
                >
                  {entityTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}
            {mode === 'entity' && (
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Entity ID"
                  value={entityId}
                  onChange={(e) => setEntityId(e.target.value)}
                  fullWidth
                />
              </Grid>
            )}
            {mode === 'user' && (
              <Grid item xs={12} sm={4}>
                <TextField
                  label="User ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  fullWidth
                />
              </Grid>
            )}
            {mode === 'field' && (
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Field Name"
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  fullWidth
                />
              </Grid>
            )}
            <Grid item xs={12} sm={4}>
              <Button variant="contained" fullWidth onClick={fetchHistory} disabled={isLoading}>
                {isLoading ? 'Loading...' : 'Fetch History'}
              </Button>
            </Grid>
          </Grid>
          {mode === 'user' && (
            <Grid container spacing={2} alignItems="center" sx={{ mt: 2 }}>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Start Date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  label="End Date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          )}

          <Box sx={{ mt: 3 }}>
            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : history.length === 0 ? (
              <Typography color="text.secondary">No records found.</Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Timestamp</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Entity</TableCell>
                    <TableCell>Changes</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((record) => (
                    <TableRow key={record.id || `${record.entity_id}-${record.action}-${record.created_at}`}>
                      <TableCell>{new Date(record.created_at).toLocaleString()}</TableCell>
                      <TableCell>{record.user?.email || 'System'}</TableCell>
                      <TableCell>{record.action}</TableCell>
                      <TableCell>{`${record.entity_type}:${record.entity_id}`}</TableCell>
                      <TableCell>
                        {record.changed_fields && record.changed_fields.length > 0
                          ? record.changed_fields.join(', ')
                          : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h6">Audit Statistics</Typography>
              <Typography variant="caption" color="text.secondary">
                Export filters by selected entity type
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={fetchStats} disabled={isStatsLoading}>
                {isStatsLoading ? 'Refreshing...' : 'Refresh'}
              </Button>
              <Button variant="contained" onClick={exportAuditTrail} disabled={isExporting}>
                {isExporting ? 'Exporting...' : 'Export'}
              </Button>
            </Stack>
          </Stack>

          {isStatsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : stats ? (
            <Stack spacing={1}>
              <Typography>
                <strong>Total Changes:</strong> {stats.total_changes ?? 'N/A'}
              </Typography>
              <Typography>
                <strong>Creates:</strong> {stats.creates ?? 'N/A'}
              </Typography>
              <Typography>
                <strong>Updates:</strong> {stats.updates ?? 'N/A'}
              </Typography>
              <Typography>
                <strong>Deletes:</strong> {stats.deletes ?? 'N/A'}
              </Typography>
              <Typography>
                <strong>Top Users:</strong> {Array.isArray(stats.top_users) ? stats.top_users.map((user: any) => `${user[0]} (${user[1]})`).join(', ') : 'N/A'}
              </Typography>
              <Typography>
                <strong>Top Entities:</strong> {Array.isArray(stats.top_entities) ? stats.top_entities.map((entity: any) => `${entity[0]} (${entity[1]})`).join(', ') : 'N/A'}
              </Typography>
            </Stack>
          ) : (
            <Typography color="text.secondary">Fetch audit stats to review system activity.</Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default AuditViewer;
