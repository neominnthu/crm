import { useState, useCallback, useRef, useEffect } from 'react';

interface AsyncValidationResult {
  validating: boolean;
  error?: string;
  valid?: boolean;
}

/**
 * Debounced async validation hook
 */
export const useAsyncValidation = (
  validator: (value: any) => Promise<{ valid: boolean; error?: string }>,
  debounceMs: number = 500
): {
  validate: (value: any) => Promise<AsyncValidationResult>;
  result: AsyncValidationResult;
} => {
  const [result, setResult] = useState<AsyncValidationResult>({ validating: false });
  const debounceTimer = useRef<NodeJS.Timeout>();
  const abortController = useRef<AbortController>(new AbortController());

  const validate = useCallback(
    async (value: any): Promise<AsyncValidationResult> => {
      // Clear previous timeout
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      return new Promise((resolve) => {
        setResult({ validating: true });

        debounceTimer.current = setTimeout(async () => {
          try {
            const validationResult = await validator(value);
            const newResult: AsyncValidationResult = {
              validating: false,
              valid: validationResult.valid,
              error: validationResult.error,
            };
            setResult(newResult);
            resolve(newResult);
          } catch (err) {
            const newResult: AsyncValidationResult = {
              validating: false,
              error: 'Validation failed',
            };
            setResult(newResult);
            resolve(newResult);
          }
        }, debounceMs);
      });
    },
    [validator, debounceMs]
  );

  useEffect(() => {
    const abortCtrl = abortController.current;
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
      abortCtrl.abort();
    };
  }, []);

  return { validate, result };
};
