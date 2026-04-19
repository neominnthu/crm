// File: frontend/src/components/AiSummarizer.tsx
// Purpose: AI-powered document summarization component
//
// Features:
// - Summarize entity content
// - Display summaries with formatting
// - Copy to clipboard
// - Loading and error states

import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import api from '../services/api';

interface AiSummarizerProps {
  entityType: string;
  entityId: string;
  tenantId: string;
  content: string;
  onClose?: () => void;
}

export const AiSummarizer: React.FC<AiSummarizerProps> = ({
  entityType,
  entityId,
  tenantId,
  content,
  onClose,
}) => {
  const [summary, setSummary] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);

  // onClose is available for potential use (disable linting for now)
  void onClose;

  const summarizeContent = useCallback(async () => {
    if (!content?.trim()) {
      setSummary('');
      return;
    }

    setLoading(true);
    setError(undefined);

    try {
      const response = await api.post('/ai/summarize', {
        content,
        entityType,
        entityId,
        tenantId,
      });

      setSummary(response.data?.summary || '');
    } catch (err) {
      setError('Failed to summarize content');
    } finally {
      setLoading(false);
    }
  }, [content, entityType, entityId, tenantId]);

  // Auto-summarize on mount and when content changes
  useEffect(() => {
    summarizeContent();
  }, [summarizeContent]);

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
        <Stack alignItems="center" spacing={1}>
          <CircularProgress />
          <Typography variant="caption" color="textSecondary">
            Generating summary...
          </Typography>
        </Stack>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error">
        {error}
        <Button size="small" onClick={summarizeContent} sx={{ ml: 2 }}>
          Retry
        </Button>
      </Alert>
    );
  }

  if (!summary) {
    return (
      <Typography variant="body2" color="textSecondary">
        No summary available
      </Typography>
    );
  }

  return (
    <Card variant="outlined" sx={{ bgcolor: 'background.default' }}>
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          sx={{ mb: 1 }}
        >
          <Typography variant="subtitle2" color="textSecondary">
            AI Summary
          </Typography>
          <Stack direction="row" spacing={0.5}>
            <Tooltip title={copied ? 'Copied!' : 'Copy'}>
              <IconButton
                size="small"
                onClick={handleCopy}
                color={copied ? 'success' : 'default'}
              >
                <CopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Regenerate">
              <IconButton size="small" onClick={summarizeContent}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
        <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
          {summary}
        </Typography>
      </CardContent>
    </Card>
  );
};

/**
 * Dialog version for standalone summaries
 */
export const AiSummarizerDialog: React.FC<AiSummarizerProps & { open: boolean }> = ({
  open,
  onClose,
  ...props
}) => {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="h6">AI Summary</Typography>
          <IconButton
            onClick={onClose}
            size="small"
            sx={{ ml: 'auto' }}
          >
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <AiSummarizer {...props} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};