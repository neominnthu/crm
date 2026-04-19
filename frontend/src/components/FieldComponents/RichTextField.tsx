import React, { useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Stack,
  Typography,
  FormControl,
  FormHelperText,
} from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface RichTextFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const RichTextField: React.FC<RichTextFieldProps> = ({
  field,
  value,
  error,
  onChange,
  onBlur,
  disabled,
  readOnly,
}) => {
  const [showPreview, setShowPreview] = useState(false);

  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  const renderMarkdown = (text: string): React.ReactNode => {
    // Simple markdown parsing: **bold**, *italic*, `code`, # headers, - lists
    const html = text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code style="background: #f0f0f0; padding: 2px 4px; border-radius: 3px;">$1</code>')
      .replace(/^### (.+)$/gm, '<h3 style="margin: 12px 0 8px 0;">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 style="margin: 16px 0 8px 0;">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 style="margin: 20px 0 8px 0;">$1</h1>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.+<\/li>)/s, '<ul style="margin: 8px 0; padding-left: 20px;">$1</ul>')
      .replace(/\n/g, '<br />');

    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <FormControl fullWidth error={!!error} margin="normal">
      <Stack spacing={1}>
        <Typography variant="subtitle2">
          {formatLabel(field.name)} {field.required && '*'}
        </Typography>

        <Stack direction="row" spacing={1}>
          <Button
            variant={!showPreview ? 'contained' : 'outlined'}
            size="small"
            onClick={() => setShowPreview(false)}
          >
            Edit
          </Button>
          <Button
            variant={showPreview ? 'contained' : 'outlined'}
            size="small"
            onClick={() => setShowPreview(true)}
          >
            Preview
          </Button>
        </Stack>

        {!showPreview && (
          <TextField
            fullWidth
            multiline
            rows={6}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled || readOnly}
            placeholder="Use **bold**, *italic*, `code`, # headers, - lists"
            variant="outlined"
          />
        )}

        {showPreview && (
          <Box
            sx={{
              border: '1px solid #ddd',
              borderRadius: 1,
              p: 2,
              minHeight: 200,
              backgroundColor: '#fafafa',
            }}
          >
            {renderMarkdown(value || '')}
          </Box>
        )}

        {error && <FormHelperText error>{error}</FormHelperText>}
      </Stack>
    </FormControl>
  );
};
