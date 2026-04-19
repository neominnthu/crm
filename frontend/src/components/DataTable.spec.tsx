/**
 * DataTable Component Tests
 * Demonstrates usage of advanced filtering, export, and bulk operations
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import DataTable, { DynamicEntity } from './DataTable';
import { FieldMetadata } from './SchemaFormRenderer';

// Mock data
const mockFields: FieldMetadata[] = [
  { id: '1', name: 'first_name', type: 'string', label: 'First Name', required: true },
  { id: '2', name: 'email', type: 'email', label: 'Email', required: true },
  { id: '3', name: 'amount', type: 'number', label: 'Amount', required: false },
  { id: '4', name: 'status', type: 'enum', label: 'Status', required: false, enumValues: ['lead', 'prospect', 'customer'] },
  { id: '5', name: 'created_at', type: 'date', label: 'Created', required: false },
];

const mockData: DynamicEntity[] = [
  {
    id: '1',
    tenant_id: 'tenant-1',
    entity_type: 'Contact',
    data: {
      first_name: 'John',
      email: 'john@example.com',
      amount: 50000,
      status: 'customer',
    },
    created_at: '2026-01-15',
    updated_at: '2026-04-18',
  },
  {
    id: '2',
    tenant_id: 'tenant-1',
    entity_type: 'Contact',
    data: {
      first_name: 'Jane',
      email: 'jane@example.com',
      amount: 75000,
      status: 'prospect',
    },
    created_at: '2026-02-20',
    updated_at: '2026-04-18',
  },
  {
    id: '3',
    tenant_id: 'tenant-1',
    entity_type: 'Contact',
    data: {
      first_name: 'Bob',
      email: 'bob@example.com',
      amount: 25000,
      status: 'lead',
    },
    created_at: '2026-03-10',
    updated_at: '2026-04-18',
  },
];

describe('DataTable Component', () => {
  const mockCallbacks = {
    onSelectEntity: jest.fn(),
    onCreateNew: jest.fn(),
    onDelete: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render table with data', () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
          onDelete={mockCallbacks.onDelete}
        />
      );

      // Check header
      expect(screen.getByText('Contact (3)')).toBeInTheDocument();

      // Check data rows
      expect(screen.getByText('John')).toBeInTheDocument();
      expect(screen.getByText('Jane')).toBeInTheDocument();
      expect(screen.getByText('Bob')).toBeInTheDocument();
    });

    it('should render empty state when no data', () => {
      render(
        <DataTable
          entityType="Contact"
          data={[]}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      expect(screen.getByText('No records found')).toBeInTheDocument();
    });

    it('should display loading spinner', () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          isLoading={true}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('Text Search', () => {
    it('should filter data by text search', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      const searchInput = screen.getByPlaceholderText('Search...');
      fireEvent.change(searchInput, { target: { value: 'Jane' } });

      await waitFor(() => {
        expect(screen.getByText('Jane')).toBeInTheDocument();
        expect(screen.queryByText('John')).not.toBeInTheDocument();
      });
    });
  });

  describe('Domain Filtering', () => {
    it('should parse domain filter syntax', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      const filterInput = screen.getByPlaceholderText(/Domain filter/);
      fireEvent.change(filterInput, { target: { value: "amount > 30000 AND status = 'customer'" } });

      await waitFor(() => {
        // Should show only John (amount=50000, status=customer)
        expect(screen.getByText('John')).toBeInTheDocument();
        expect(screen.queryByText('Jane')).not.toBeInTheDocument();
      });
    });

    it('should display error for invalid filter syntax', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      const filterInput = screen.getByPlaceholderText(/Domain filter/);
      fireEvent.change(filterInput, { target: { value: 'invalid @#$' } });

      await waitFor(() => {
        expect(screen.getByText(/Invalid filter syntax/)).toBeInTheDocument();
      });
    });
  });

  describe('Bulk Operations', () => {
    it('should select and deselect rows', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
          onDelete={mockCallbacks.onDelete}
        />
      );

      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[1]); // Select first row

      await waitFor(() => {
        expect(screen.getByText(/1 selected/)).toBeInTheDocument();
      });
    });

    it('should select all rows with header checkbox', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
          onDelete={mockCallbacks.onDelete}
        />
      );

      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[0]); // Click header checkbox

      await waitFor(() => {
        expect(screen.getByText(/3 selected/)).toBeInTheDocument();
      });
    });

    it('should delete selected rows', async () => {
      mockCallbacks.onDelete.mockResolvedValueOnce(undefined);

      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
          onDelete={mockCallbacks.onDelete}
        />
      );

      // Select a row
      const checkboxes = screen.getAllByRole('checkbox');
      fireEvent.click(checkboxes[1]);

      // Click delete button
      await waitFor(() => {
        const deleteButton = screen.getByText('Delete');
        fireEvent.click(deleteButton);
      });

      // Confirm delete in dialog
      await waitFor(() => {
        const confirmButton = screen.getByRole('button', { name: 'Delete' });
        fireEvent.click(confirmButton);
      });

      expect(mockCallbacks.onDelete).toHaveBeenCalled();
    });
  });

  describe('Export', () => {
    it('should export data to CSV', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      // Click more options menu
      const menuButton = screen.getByRole('button', { name: /More options/ });
      fireEvent.click(menuButton);

      // Click export CSV
      const exportCsvOption = screen.getByText(/Export CSV/);
      fireEvent.click(exportCsvOption);

      // Should create download link
      expect(document.createElement).toHaveBeenCalled();
    });
  });

  describe('Sorting', () => {
    it('should sort by column click', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      // Click on "First Name" header to sort
      const header = screen.getByText('First Name');
      fireEvent.click(header);

      // Should show up arrow
      await waitFor(() => {
        expect(header.textContent).toContain('▲');
      });
    });
  });

  describe('Row Actions', () => {
    it('should call onSelectEntity when edit button clicked', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      // Find first row's edit button
      const editButtons = screen.getAllByTitle('Edit');
      fireEvent.click(editButtons[0]);

      expect(mockCallbacks.onSelectEntity).toHaveBeenCalledWith(mockData[0]);
    });

    it('should call onDelete for single row delete', async () => {
      mockCallbacks.onDelete.mockResolvedValueOnce(undefined);

      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
          onDelete={mockCallbacks.onDelete}
        />
      );

      // Find first row's delete button
      const deleteButtons = screen.getAllByTitle('Delete');
      fireEvent.click(deleteButtons[0]);

      // Confirm in dialog
      await waitFor(() => {
        const confirmButton = screen.getByRole('button', { name: 'Delete' });
        fireEvent.click(confirmButton);
      });

      expect(mockCallbacks.onDelete).toHaveBeenCalledWith(['1']);
    });
  });

  describe('New Record Creation', () => {
    it('should call onCreateNew when button clicked', () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      const newButton = screen.getByText('New');
      fireEvent.click(newButton);

      expect(mockCallbacks.onCreateNew).toHaveBeenCalled();
    });
  });

  describe('Filter Clearing', () => {
    it('should clear all filters', async () => {
      render(
        <DataTable
          entityType="Contact"
          data={mockData}
          fields={mockFields}
          onSelectEntity={mockCallbacks.onSelectEntity}
          onCreateNew={mockCallbacks.onCreateNew}
        />
      );

      // Add search term
      const searchInput = screen.getByPlaceholderText('Search...');
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Clear button should appear
      await waitFor(() => {
        const clearButton = screen.getByRole('button', { name: /Clear all filters/ });
        fireEvent.click(clearButton);
      });

      // Search should be cleared
      expect((searchInput as HTMLInputElement).value).toBe('');
    });
  });
});
