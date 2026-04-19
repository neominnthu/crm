import { useState, useCallback, useRef, useEffect } from 'react';

export interface FormFieldError {
  message: string;
  type?: string;
}

export interface FormErrors {
  [field: string]: FormFieldError | string;
}

export interface UseFormStateReturn {
  values: Record<string, any>;
  errors: FormErrors;
  touched: Record<string, boolean>;
  isSubmitting: boolean;
  isDirty: boolean;
  isValidating: boolean;
  setFieldValue: (field: string, value: any) => void;
  setFieldError: (field: string, error: string | null) => void;
  setFieldTouched: (field: string, touched?: boolean) => void;
  setErrors: (errors: FormErrors) => void;
  setSubmitting: (submitting: boolean) => void;
  setIsSubmitting: (submitting: boolean) => void;
  resetForm: (values?: Record<string, any>) => void;
  validateField: (field: string, value: any, validator?: (v: any) => FormFieldError | null) => void;
  getFieldProps: (fieldName: string) => {
    value: any;
    onChange: (value: any) => void;
    onBlur: () => void;
    error: boolean;
    helperText: string;
  };
  hasErrors: boolean;
  saveDraft: () => void;
  clearDraft: () => void;
  loadDraft: () => Record<string, any> | null;
}

interface UseFormStateOptions {
  initialValues?: Record<string, any>;
  draftKey?: string;
}

export function useFormState(
  optionsOrInitialValues: UseFormStateOptions | Record<string, any> = {},
): UseFormStateReturn {
  // Handle both old API (direct initialValues) and new API (options object)
  const isOptions = !Array.isArray(optionsOrInitialValues) && 
    ('initialValues' in optionsOrInitialValues || 'draftKey' in optionsOrInitialValues);
  const options = isOptions ? optionsOrInitialValues as UseFormStateOptions : 
    { initialValues: optionsOrInitialValues as Record<string, any> };
  const { initialValues = {}, draftKey } = options;

  const [values, setValues] = useState<Record<string, any>>(initialValues);
  const [errors, setErrorsState] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmittingState] = useState(false);
  const isValidating = false; // Not used in current implementation
  const initialValuesRef = useRef(initialValues);
  const autoSaveTimer = useRef<NodeJS.Timeout>();

  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValuesRef.current);

  // Auto-save draft every 3 seconds
  useEffect(() => {
    if (!draftKey || !isDirty) return;

    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }

    autoSaveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(values));
      } catch {
        console.error('Failed to save form draft');
      }
    }, 3000);

    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, [values, draftKey, isDirty]);

  const setFieldValue = useCallback((field: string, value: any) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  }, []);

  const setFieldError = useCallback((field: string, error: string | null) => {
    setErrorsState((prev) => {
      const newErrors = { ...prev };
      if (error) {
        newErrors[field] = error;
      } else {
        delete newErrors[field];
      }
      return newErrors;
    });
  }, []);

  const setFieldTouched = useCallback((field: string, isTouched = true) => {
    setTouched((prev) => ({ ...prev, [field]: isTouched }));
  }, []);

  const saveDraft = useCallback(() => {
    if (!draftKey) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(values));
    } catch {
      console.error('Failed to save draft');
    }
  }, [values, draftKey]);

  const clearDraft = useCallback(() => {
    if (!draftKey) return;
    try {
      localStorage.removeItem(draftKey);
    } catch {
      console.error('Failed to clear draft');
    }
  }, [draftKey]);

  const loadDraftData = useCallback((): Record<string, any> | null => {
    if (!draftKey) return null;
    try {
      const draft = localStorage.getItem(draftKey);
      return draft ? JSON.parse(draft) : null;
    } catch {
      return null;
    }
  }, [draftKey]);

  const resetForm = useCallback((newValues?: Record<string, any>) => {
    const vals = newValues || initialValues;
    setValues(vals);
    setErrorsState({});
    setTouched({});
    initialValuesRef.current = vals;
    clearDraft();
  }, [initialValues, draftKey, clearDraft]);

  const validateField = useCallback(
    (field: string, value: any, validator?: (v: any) => FormFieldError | null) => {
      if (validator) {
        const error = validator(value);
        setFieldError(field, error ? (typeof error === 'string' ? error : error.message) : null);
      }
    },
    [setFieldError],
  );

  const getFieldProps = useCallback(
    (fieldName: string) => {
      const fieldError = errors[fieldName];
      return {
        value: values[fieldName] ?? '',
        onChange: (value: any) => {
          setFieldValue(fieldName, value);
          setFieldTouched(fieldName, true);
        },
        onBlur: () => setFieldTouched(fieldName, true),
        error: Boolean(fieldError),
        helperText: typeof fieldError === 'string' ? fieldError : fieldError?.message || '',
      };
    },
    [values, errors, setFieldValue, setFieldTouched],
  );

  const hasErrors = Object.keys(errors).length > 0;

  return {
    values,
    errors,
    touched,
    isSubmitting,
    isDirty,
    isValidating,
    setFieldValue,
    setFieldError,
    setFieldTouched,
    setErrors: setErrorsState,
    setSubmitting: setIsSubmittingState,
    setIsSubmitting: setIsSubmittingState,
    resetForm,
    validateField,
    getFieldProps,
    hasErrors,
    saveDraft,
    clearDraft,
    loadDraft: loadDraftData,
  };
}
