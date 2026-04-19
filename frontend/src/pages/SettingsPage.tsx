import React from 'react';
import { Box, Container, Typography, Tabs, Tab, Alert } from '@mui/material';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../hooks/useAuth';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = (props) => {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`settings-tabpanel-${index}`}
      aria-labelledby={`settings-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const [tabValue, setTabValue] = React.useState(0);
  const { user } = useAuth();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AppLayout>
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box mb={3}>
          <Typography variant="h4" component="h1">
            Settings
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Manage your account and organization settings
          </Typography>
        </Box>

        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label="Profile" id="settings-tab-0" aria-controls="settings-tabpanel-0" />
          {isAdmin && (
            <>
              <Tab label="Organization" id="settings-tab-1" aria-controls="settings-tabpanel-1" />
              <Tab label="Roles & Permissions" id="settings-tab-2" aria-controls="settings-tabpanel-2" />
              <Tab label="Feature Toggles" id="settings-tab-3" aria-controls="settings-tabpanel-3" />
            </>
          )}
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Box>
            <Typography variant="h6" mb={2}>
              User Profile
            </Typography>
            <Alert severity="info">
              Email: {user?.email}
            </Alert>
            <Alert severity="info" sx={{ mt: 2 }}>
              Role: {user?.role}
            </Alert>
            <Alert severity="info" sx={{ mt: 2 }}>
              Organization ID: {user?.tenantId}
            </Alert>
            <Typography variant="body2" sx={{ mt: 3 }}>
              Profile management coming soon...
            </Typography>
          </Box>
        </TabPanel>

        {isAdmin && (
          <>
            <TabPanel value={tabValue} index={1}>
              <Box>
                <Typography variant="h6" mb={2}>
                  Organization Settings
                </Typography>
                <Typography variant="body2">
                  Organization management and configuration coming soon...
                </Typography>
              </Box>
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
              <Box>
                <Typography variant="h6" mb={2}>
                  Roles & Permissions
                </Typography>
                <Typography variant="body2">
                  Role-based access control management coming soon...
                </Typography>
              </Box>
            </TabPanel>

            <TabPanel value={tabValue} index={3}>
              <Box>
                <Typography variant="h6" mb={2}>
                  Feature Toggles
                </Typography>
                <Typography variant="body2">
                  Feature management and toggles coming soon...
                </Typography>
              </Box>
            </TabPanel>
          </>
        )}

        {!isAdmin && (
          <TabPanel value={tabValue} index={1}>
            <Alert severity="warning">
              You need admin privileges to access organization settings.
            </Alert>
          </TabPanel>
        )}
      </Container>
    </AppLayout>
  );
};
