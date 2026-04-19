// File: frontend/src/components/AiSearchBox.tsx
// Purpose: Natural language search interface powered by AI
//
// Features:
// - Text input for natural language queries
// - Smart search suggestions
// - Query history
// - Loading states and error handling

import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  CircularProgress,
  Chip,
  Stack,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Delete as DeleteIcon, AutoFixHigh as AutoFixIcon } from '@mui/icons-material';
import { useAiSearch } from '../hooks/useAiSearch';

interface AiSearchBoxProps {
  entityType: string;
  tenantId: string;
  onSearch: (domain: any[][]) => void;
  placeholder?: string;
}

export const AiSearchBox: React.FC<AiSearchBoxProps> = ({
  entityType,
  tenantId,
  onSearch,
  placeholder = 'Search using natural language (e.g., "Find active leads with value over 100k")',
}) => {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { search, getRecommendations, clearHistory, results, history } =
    useAiSearch(entityType, tenantId);

  useEffect(() => {
    if (results.domain && results.domain.length > 0) {
      onSearch(results.domain);
    }
  }, [results.domain, onSearch]);

  const handleSearch = async (searchQuery: string = query) => {
    if (searchQuery.trim()) {
      await search(searchQuery);
      setQuery('');
    }
  };

  const handleGetSuggestions = async () => {
    setShowSuggestions(true);
    await getRecommendations();
  };

  const handleSuggestionClick = async (suggestion: string) => {
    await handleSearch(suggestion);
    setShowSuggestions(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      <Paper elevation={1}>
        <Box sx={{ p: 2 }}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <TextField
              fullWidth
              placeholder={placeholder}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={results.loading}
              variant="outlined"
              size="small"
              InputProps={{
                endAdornment: results.loading && (
                  <CircularProgress color="inherit" size={20} />
                ),
              }}
            />
            <Tooltip title="Get AI suggestions">
              <IconButton
                onClick={handleGetSuggestions}
                disabled={results.loading}
                color="primary"
              >
                <AutoFixIcon />
              </IconButton>
            </Tooltip>
          </Stack>

          {/* Search History */}
          {history.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                flexWrap="wrap"
              >
                <Typography variant="caption" color="textSecondary">
                  Recent:
                </Typography>
                {history.slice(0, 5).map((item, idx) => (
                  <Chip
                    key={idx}
                    label={item}
                    onClick={() => handleSearch(item)}
                    size="small"
                    variant="outlined"
                  />
                ))}
                {history.length > 5 && (
                  <Tooltip title="Clear history">
                    <IconButton
                      size="small"
                      onClick={clearHistory}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
            </Box>
          )}

          {/* Error Display */}
          {results.error && (
            <Typography
              variant="caption"
              color="error"
              sx={{ display: 'block', mt: 1 }}
            >
              {results.error}
            </Typography>
          )}
        </Box>
      </Paper>

      {/* Suggestions Dropdown */}
      {showSuggestions && results.suggestions.length > 0 && (
        <Paper
          elevation={3}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            mt: 1,
            zIndex: 1000,
          }}
        >
          <List dense>
            <ListItem>
              <ListItemText
                primary="Suggested Searches"
                primaryTypographyProps={{
                  variant: 'subtitle2',
                  color: 'textSecondary',
                }}
              />
            </ListItem>
            {results.suggestions.map((suggestion, idx) => (
              <ListItemButton
                key={idx}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <ListItemText
                  primary={suggestion}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
};