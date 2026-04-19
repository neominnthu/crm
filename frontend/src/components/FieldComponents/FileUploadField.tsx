import React, { useState } from 'react';
import {
  Box,
  FormHelperText,
  FormControl,
  Typography,
  Chip,
  Stack,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import { FieldMetadata } from '../SchemaFormRenderer';

interface FileUploadFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  field,
  value,
  error,
  onChange,
  disabled,
  readOnly,
}) => {
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  const allowedTypes = field.validationRules?.accept?.split(',') || ['*/*'];
  const maxSize = field.validationRules?.max_size || 5242880; // 5MB default

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    const isAllowed = allowedTypes.some(
      (type: string) => type === '*/*' || file.type === type || file.name.endsWith(type.replace('.*', ''))
    );

    if (!isAllowed) {
      onChange(undefined);
      setPreview(null);
      return;
    }

    // Validate file size
    if (file.size > maxSize) {
      onChange(undefined);
      setPreview(null);
      return;
    }

    onChange({
      name: file.name,
      type: file.type,
      size: file.size,
      lastModified: file.lastModified,
    });

    // Generate preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemove = () => {
    onChange(undefined);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <FormControl fullWidth margin="normal" error={!!error}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {formatLabel(field.name)} {field.required && '*'}
      </Typography>

      <Box
        sx={{
          border: '2px dashed #ccc',
          borderRadius: 1,
          p: 3,
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'border-color 0.3s',
          '&:hover': {
            borderColor: '#1976d2',
          },
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={handleFileSelect}
          disabled={disabled || readOnly}
          accept={allowedTypes.join(',')}
        />
        <CloudUploadIcon sx={{ fontSize: 48, color: '#999', mb: 1 }} />
        <Typography variant="body2">Click to upload or drag and drop</Typography>
        <Typography variant="caption" color="textSecondary">
          Max size: {(maxSize / 1024 / 1024).toFixed(1)}MB
        </Typography>
      </Box>

      {value && (
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          {preview && (
            <Box
              component="img"
              src={preview}
              sx={{ maxWidth: 100, maxHeight: 100, borderRadius: 1 }}
            />
          )}
          <Chip
            label={value.name}
            variant="outlined"
            onDelete={handleRemove}
            deleteIcon={<DeleteIcon />}
            disabled={disabled || readOnly}
          />
        </Stack>
      )}

      {error && <FormHelperText>{error}</FormHelperText>}
    </FormControl>
  );
};
