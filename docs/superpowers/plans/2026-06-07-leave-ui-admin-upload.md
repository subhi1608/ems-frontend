# Leave Management UI — Admin Controls & Certificate Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add admin user management (change role, assign manager via modal on the Employees page) and certificate upload (optional during leave apply, attachable to existing pending/approved requests).

**Architecture:** Admin controls fetch all leave-service users via `leaveClient` on modal open, patch role/manager independently on field change with no Save button. Certificate upload calls `POST /upload/certificate` first to get a URL, then attaches it — either inline during apply or via a small modal on existing PENDING/APPROVED requests (requires `PATCH /leaves/:id/certificate` on the backend, noted per task).

**Tech Stack:** React 18, TypeScript, MUI v5, React Query v5, react-hook-form v7 + zod, Vitest + Testing Library, axios, axios-mock-adapter

---

## File Map

### New Files
| Path | Responsibility |
|---|---|
| `src/services/leaveUsers.ts` | API calls: fetch all leave users, patch role, patch manager |
| `src/hooks/useLeaveUsers.ts` | React Query hooks wrapping leaveUsers service |
| `src/hooks/useLeaveUsers.test.ts` | Unit tests for useLeaveUsers hooks |
| `src/features/leaves/ManageUserModal.tsx` | Admin dialog: role select + manager select, auto-save on change |
| `src/services/upload.ts` | `uploadCertificate(file)` — multipart POST to `/upload/certificate` |
| `src/hooks/useUpload.ts` | `useUploadCertificate()` mutation hook |
| `src/hooks/useUpload.test.ts` | Unit tests for useUploadCertificate |
| `src/features/leaves/AttachCertificateModal.tsx` | Small dialog: file picker + submit for existing requests |

### Modified Files
| Path | Change |
|---|---|
| `src/types/index.ts` | Add `LeaveUser` interface |
| `src/features/employees/EmployeeTable.tsx` | Add optional `onManage` prop; show Manage button when prop is provided |
| `src/pages/Employees.tsx` | Pass `onManage` when logged-in user is ADMIN |
| `src/features/leaves/LeaveRequestForm.tsx` | Add optional file input; upload-then-submit when file selected |
| `src/services/leaves.ts` | Add `attachCertificate(id, url)` |
| `src/hooks/useLeaves.ts` | Add `useAttachCertificate()` mutation |
| `src/features/leaves/LeaveRequestTable.tsx` | Paperclip button on PENDING/APPROVED rows without attachmentUrl |

---

## Task 1: Add LeaveUser type and leaveUsers service

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/services/leaveUsers.ts`

- [ ] **Step 1: Add LeaveUser interface to types**

Open `src/types/index.ts` and append after the existing `LeaveBalance` interface (after line 76):

```ts
export interface LeaveUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  managerId: string | null;
}
```

- [ ] **Step 2: Create the leaveUsers service**

Create `src/services/leaveUsers.ts`:

```ts
import { leaveClient } from '../api/client';
import { LeaveUser, UserRole } from '../types';

export const fetchLeaveUsers = () =>
  leaveClient.get<LeaveUser[]>('/users').then(r => r.data);

export const patchUserRole = (id: string, role: UserRole) =>
  leaveClient.patch<LeaveUser>(`/users/${id}/role`, { role }).then(r => r.data);

export const patchUserManager = (id: string, managerId: string | null) =>
  leaveClient.patch<LeaveUser>(`/users/${id}/manager`, { managerId }).then(r => r.data);
```

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts src/services/leaveUsers.ts
git commit -m "feat: add LeaveUser type and leaveUsers service"
```

---

## Task 2: Add useLeaveUsers hooks and tests

**Files:**
- Create: `src/hooks/useLeaveUsers.ts`
- Create: `src/hooks/useLeaveUsers.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/hooks/useLeaveUsers.test.ts`:

```ts
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, type Mock } from 'vitest';
import { createElement } from 'react';
import { useLeaveUsers, usePatchUserRole, usePatchUserManager } from './useLeaveUsers';
import * as leaveUsersService from '../services/leaveUsers';
import type { LeaveUser } from '../types';

vi.mock('../services/leaveUsers');

const mockUsers: LeaveUser[] = [
  { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'EMPLOYEE', managerId: null },
  { id: 'u2', name: 'Bob', email: 'bob@test.com', role: 'MANAGER', managerId: null },
];

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

beforeEach(() => vi.clearAllMocks());

describe('useLeaveUsers', () => {
  it('returns leave users from the service', async () => {
    (leaveUsersService.fetchLeaveUsers as Mock).mockResolvedValue(mockUsers);
    const { result } = renderHook(() => useLeaveUsers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockUsers);
  });
});

describe('usePatchUserRole', () => {
  it('calls patchUserRole with correct args', async () => {
    (leaveUsersService.patchUserRole as Mock).mockResolvedValue({ ...mockUsers[0], role: 'MANAGER' });
    const { result } = renderHook(() => usePatchUserRole(), { wrapper });
    result.current.mutate({ id: 'u1', role: 'MANAGER' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(leaveUsersService.patchUserRole).toHaveBeenCalledWith('u1', 'MANAGER');
  });
});

describe('usePatchUserManager', () => {
  it('calls patchUserManager with correct args', async () => {
    (leaveUsersService.patchUserManager as Mock).mockResolvedValue({ ...mockUsers[0], managerId: 'u2' });
    const { result } = renderHook(() => usePatchUserManager(), { wrapper });
    result.current.mutate({ id: 'u1', managerId: 'u2' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(leaveUsersService.patchUserManager).toHaveBeenCalledWith('u1', 'u2');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd C:\AWS\Projects\EMS\frontend
npx vitest run src/hooks/useLeaveUsers.test.ts
```

Expected: FAIL — `useLeaveUsers`, `usePatchUserRole`, `usePatchUserManager` not found.

- [ ] **Step 3: Implement useLeaveUsers hooks**

Create `src/hooks/useLeaveUsers.ts`:

```ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchLeaveUsers, patchUserRole, patchUserManager } from '../services/leaveUsers';
import { UserRole } from '../types';

export function useLeaveUsers() {
  return useQuery({ queryKey: ['leaveUsers'], queryFn: fetchLeaveUsers });
}

export function usePatchUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => patchUserRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaveUsers'] }),
  });
}

export function usePatchUserManager() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, managerId }: { id: string; managerId: string | null }) =>
      patchUserManager(id, managerId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaveUsers'] }),
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/hooks/useLeaveUsers.test.ts
```

Expected: 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useLeaveUsers.ts src/hooks/useLeaveUsers.test.ts
git commit -m "feat: add useLeaveUsers hooks"
```

---

## Task 3: Build ManageUserModal

**Files:**
- Create: `src/features/leaves/ManageUserModal.tsx`

- [ ] **Step 1: Create ManageUserModal**

Create `src/features/leaves/ManageUserModal.tsx`:

```tsx
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, MenuItem, TextField, Stack, Alert, CircularProgress, Typography,
} from '@mui/material';
import { useLeaveUsers, usePatchUserRole, usePatchUserManager } from '../../hooks/useLeaveUsers';
import { Employee } from '../../types';
import type { UserRole } from '../../types';

const ROLES: UserRole[] = ['EMPLOYEE', 'MANAGER', 'ADMIN'];

interface Props {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
}

export function ManageUserModal({ open, employee, onClose }: Props) {
  const { data: users = [], isLoading, error } = useLeaveUsers();
  const { mutate: patchRole, isPending: rolePending, error: roleError } = usePatchUserRole();
  const { mutate: patchManager, isPending: managerPending, error: managerError } = usePatchUserManager();

  const leaveUser = users.find(u => u.email === employee?.email);
  const managers = users.filter(u => u.role === 'MANAGER' || u.role === 'ADMIN');

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Manage User — {employee?.full_name}</DialogTitle>
      <DialogContent>
        {isLoading && <CircularProgress size={24} />}
        {error && <Alert severity="error" sx={{ mb: 2 }}>Failed to load user data.</Alert>}
        {!isLoading && !leaveUser && !error && (
          <Alert severity="warning">No leave account found for this employee.</Alert>
        )}
        {leaveUser && (
          <Stack spacing={3} sx={{ mt: 1 }}>
            {(roleError || managerError) && (
              <Alert severity="error">
                {(roleError as Error | null)?.message ?? (managerError as Error | null)?.message}
              </Alert>
            )}
            <TextField
              select
              label="Role"
              value={leaveUser.role}
              disabled={rolePending}
              onChange={e =>
                patchRole({ id: leaveUser.id, role: e.target.value as UserRole })
              }
            >
              {ROLES.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
            <TextField
              select
              label="Manager"
              value={leaveUser.managerId ?? ''}
              disabled={managerPending}
              onChange={e =>
                patchManager({ id: leaveUser.id, managerId: e.target.value || null })
              }
            >
              <MenuItem value="">— None —</MenuItem>
              {managers
                .filter(m => m.id !== leaveUser.id)
                .map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)
              }
            </TextField>
            <Typography variant="caption" color="text.secondary">
              Changes save automatically on selection.
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/features/leaves/ManageUserModal.tsx
git commit -m "feat: add ManageUserModal for admin role and manager assignment"
```

---

## Task 4: Wire ManageUserModal into EmployeeTable and Employees page

**Files:**
- Modify: `src/features/employees/EmployeeTable.tsx`
- Modify: `src/pages/Employees.tsx`

- [ ] **Step 1: Add onManage prop to EmployeeTable**

In `src/features/employees/EmployeeTable.tsx`, update the `Props` interface and `columns` definition:

```tsx
import { Box, Button, Chip, CircularProgress, Typography } from '@mui/material';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { Employee } from '../../types';
import { formatCurrency } from '../../lib/formatCurrency';

interface Props {
  employees: Employee[]; total: number; page: number; pageSize: number; loading: boolean;
  onPageChange: (page: number, pageSize: number) => void;
  onEdit: (emp: Employee) => void;
  onDeactivate: (id: string) => void;
  onManage?: (emp: Employee) => void;
}

function NoRowsOverlay() {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" gap={0.5}>
      <Typography variant="body2" color="text.secondary">No employees match the current filters</Typography>
      <Typography variant="caption" color="text.disabled">Try adjusting your search or status filter</Typography>
    </Box>
  );
}

export function EmployeeTable({
  employees, total, page, pageSize, loading, onPageChange, onEdit, onDeactivate, onManage,
}: Props) {
  if (loading) return <Box display="flex" justifyContent="center" p={4}><CircularProgress /></Box>;

  const columns: GridColDef<Employee>[] = [
    { field: 'full_name', headerName: 'Name', flex: 1, minWidth: 150, disableColumnMenu: true },
    { field: 'job_title', headerName: 'Job Title', flex: 1, width: 250, sortable: false, disableColumnMenu: true },
    { field: 'country', headerName: 'Country', width: 90, disableColumnMenu: true },
    {
      field: 'salary', headerName: 'Salary', width: 120, disableColumnMenu: true,
      renderCell: ({ value }) => typeof value === 'number' ? formatCurrency(value) : '',
    },
    {
      field: 'employment_type', headerName: 'Type', width: 120, sortable: false, disableColumnMenu: true,
      renderCell: ({ value }) => (value as string)?.replace('_', ' ') ?? '',
    },
    {
      field: 'is_active', headerName: 'Status', width: 100, sortable: false, disableColumnMenu: true,
      renderCell: ({ value }) => (
        <Chip label={value ? 'Active' : 'Inactive'} color={value ? 'success' : 'default'} size="small" />
      ),
    },
    {
      field: 'actions', headerName: 'Actions', width: onManage ? 260 : 200, sortable: false, disableColumnMenu: true,
      renderCell: ({ row }) => (
        <Box display="flex" gap={1}>
          <Button size="small" variant="outlined" aria-label="Edit" onClick={() => onEdit(row)}>Edit</Button>
          {row.is_active && (
            <Button size="small" variant="outlined" color="error" aria-label="Deactivate" onClick={() => onDeactivate(row.id)}>
              Deactivate
            </Button>
          )}
          {onManage && (
            <Button size="small" variant="outlined" color="secondary" aria-label="Manage" startIcon={<ManageAccountsIcon />}
              onClick={() => onManage(row)}>
              Manage
            </Button>
          )}
        </Box>
      ),
    },
  ];

  return (
    <DataGrid
      rows={employees}
      columns={columns}
      rowCount={total}
      pageSizeOptions={[10, 25, 50]}
      paginationModel={{ page: page - 1, pageSize }}
      paginationMode="server"
      onPaginationModelChange={({ page: p, pageSize: ps }) => onPageChange(p + 1, ps)}
      disableRowSelectionOnClick
      autoHeight
      disableVirtualization
      slots={{ noRowsOverlay: NoRowsOverlay }}
    />
  );
}
```

- [ ] **Step 2: Wire ManageUserModal in Employees page**

In `src/pages/Employees.tsx`, add the `ManageUserModal` import, `manageEmployee` state, and pass `onManage` to `EmployeeTable`:

```tsx
import { useState, useEffect } from 'react';
import { Alert, Button, MenuItem, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { PageLayout } from '../components/PageLayout';
import { EmployeeTable } from '../features/employees/EmployeeTable';
import { EmployeeModal } from '../features/employees/EmployeeModal';
import { ConfirmDeactivateModal } from '../features/employees/ConfirmDeactivateModal';
import { ManageUserModal } from '../features/leaves/ManageUserModal';
import {
  useEmployees, useCreateEmployee, useUpdateEmployee,
  useDeactivateEmployee, useDepartments,
} from '../hooks/useEmployees';
import { useAuthStore } from '../store/authStore';
import { Employee, CreateEmployeeInput, EmployeeFilters } from '../types';
import { COUNTRIES, DEFAULT_PAGE_SIZE } from '../lib/constants';

type Snack = { open: boolean; message: string; severity: 'success' | 'error' };

export default function Employees() {
  const { user } = useAuthStore();
  const [filters, setFilters] = useState<EmployeeFilters>({ page: 1, limit: DEFAULT_PAGE_SIZE, is_active: true });
  const [searchInput, setSearchInput] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingDeactivate, setPendingDeactivate] = useState<{ id: string; name: string } | null>(null);
  const [manageEmployee, setManageEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: searchInput || undefined, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);
  const [editEmployee, setEditEmployee] = useState<Employee | undefined>();
  const [snack, setSnack] = useState<Snack>({ open: false, message: '', severity: 'success' });

  const { data, isLoading } = useEmployees(filters);
  const { data: departments = [] } = useDepartments();
  const createMutation = useCreateEmployee();
  const updateMutation = useUpdateEmployee();
  const deactivateMutation = useDeactivateEmployee();

  const notify = (message: string, severity: 'success' | 'error' = 'success') =>
    setSnack({ open: true, message, severity });

  const handleConfirmDeactivate = () => {
    if (!pendingDeactivate) return;
    deactivateMutation.mutate(pendingDeactivate.id, {
      onSuccess: () => { notify('Employee deactivated.'); setPendingDeactivate(null); },
      onError: () => { notify('Failed to deactivate employee.', 'error'); setPendingDeactivate(null); },
    });
  };

  const handleSubmit = async (values: CreateEmployeeInput) => {
    try {
      if (editEmployee) {
        await updateMutation.mutateAsync({ id: editEmployee.id, input: values });
        notify('Employee updated.');
      } else {
        await createMutation.mutateAsync(values);
        notify('Employee added.');
      }
      setModalOpen(false);
      setEditEmployee(undefined);
    } catch {
      notify('Something went wrong. Please try again.', 'error');
    }
  };

  return (
    <PageLayout>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Employees</Typography>
        <Button variant="contained" onClick={() => { setEditEmployee(undefined); setModalOpen(true); }}>
          Add Employee
        </Button>
      </Stack>
      <Stack direction="row" spacing={2} mb={2}>
        <TextField size="small" label="Search" value={searchInput}
          onChange={e => setSearchInput(e.target.value)} />
        <TextField select size="small" label="Country" value={filters.country ?? ''} sx={{ minWidth: 100 }}
          onChange={e => setFilters(f => ({ ...f, country: e.target.value || undefined, page: 1 }))}>
          <MenuItem value="">All</MenuItem>
          {COUNTRIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Status"
          value={filters.is_active === undefined ? '' : String(filters.is_active)} sx={{ minWidth: 110 }}
          onChange={e => setFilters(f => ({
            ...f,
            is_active: e.target.value === '' ? undefined : e.target.value === 'true',
            page: 1,
          }))}>
          <MenuItem value="true">Active</MenuItem>
          <MenuItem value="false">Former</MenuItem>
          <MenuItem value="">All</MenuItem>
        </TextField>
      </Stack>
      <EmployeeTable
        employees={data?.employees ?? []}
        total={data?.total ?? 0}
        page={filters.page ?? 1}
        pageSize={filters.limit ?? DEFAULT_PAGE_SIZE}
        loading={isLoading}
        onPageChange={(page, pageSize) => setFilters(f => ({ ...f, page, limit: pageSize }))}
        onEdit={emp => { setEditEmployee(emp); setModalOpen(true); }}
        onDeactivate={id => {
          const emp = data?.employees.find(e => e.id === id);
          setPendingDeactivate({ id, name: emp?.full_name ?? 'this employee' });
        }}
        onManage={user?.role === 'ADMIN' ? emp => setManageEmployee(emp) : undefined}
      />
      <ConfirmDeactivateModal
        open={pendingDeactivate !== null}
        employeeName={pendingDeactivate?.name ?? ''}
        isLoading={deactivateMutation.isPending}
        onCancel={() => setPendingDeactivate(null)}
        onConfirm={handleConfirmDeactivate}
      />
      <EmployeeModal
        open={modalOpen}
        mode={editEmployee ? 'edit' : 'create'}
        employee={editEmployee}
        departments={departments}
        onClose={() => { setModalOpen(false); setEditEmployee(undefined); }}
        onSubmit={handleSubmit}
      />
      <ManageUserModal
        open={manageEmployee !== null}
        employee={manageEmployee}
        onClose={() => setManageEmployee(null)}
      />
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snack.severity} variant="filled" sx={{ width: '100%' }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </PageLayout>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Run existing tests to confirm no regressions**

```bash
npx vitest run src/features/employees
```

Expected: all existing employee tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/employees/EmployeeTable.tsx src/pages/Employees.tsx src/features/leaves/ManageUserModal.tsx
git commit -m "feat: add Manage button to EmployeeTable and wire ManageUserModal for ADMIN"
```

---

## Task 5: Add upload service and hook

**Files:**
- Create: `src/services/upload.ts`
- Create: `src/hooks/useUpload.ts`
- Create: `src/hooks/useUpload.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/hooks/useUpload.test.ts`:

```ts
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, type Mock } from 'vitest';
import { createElement } from 'react';
import { useUploadCertificate } from './useUpload';
import * as uploadService from '../services/upload';

vi.mock('../services/upload');

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

beforeEach(() => vi.clearAllMocks());

describe('useUploadCertificate', () => {
  it('calls uploadCertificate with the file and returns the url', async () => {
    const mockFile = new File(['pdf'], 'test.pdf', { type: 'application/pdf' });
    (uploadService.uploadCertificate as Mock).mockResolvedValue({ url: '/uploads/test.pdf' });

    const { result } = renderHook(() => useUploadCertificate(), { wrapper });
    act(() => { result.current.mutate(mockFile); });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(uploadService.uploadCertificate).toHaveBeenCalledWith(mockFile);
    expect(result.current.data).toEqual({ url: '/uploads/test.pdf' });
  });

  it('exposes error when upload fails', async () => {
    const mockFile = new File(['pdf'], 'test.pdf', { type: 'application/pdf' });
    (uploadService.uploadCertificate as Mock).mockRejectedValue(new Error('Upload failed'));

    const { result } = renderHook(() => useUploadCertificate(), { wrapper });
    act(() => { result.current.mutate(mockFile); });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect((result.current.error as Error).message).toBe('Upload failed');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/hooks/useUpload.test.ts
```

Expected: FAIL — `useUploadCertificate` not found.

- [ ] **Step 3: Create the upload service**

Create `src/services/upload.ts`:

```ts
import { leaveClient } from '../api/client';

export const uploadCertificate = (file: File): Promise<{ url: string }> => {
  const form = new FormData();
  form.append('file', file);
  return leaveClient.post<{ url: string }>('/upload/certificate', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
};
```

- [ ] **Step 4: Create the upload hook**

Create `src/hooks/useUpload.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { uploadCertificate } from '../services/upload';

export function useUploadCertificate() {
  return useMutation({
    mutationFn: (file: File) => uploadCertificate(file),
  });
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run src/hooks/useUpload.test.ts
```

Expected: 2 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/services/upload.ts src/hooks/useUpload.ts src/hooks/useUpload.test.ts
git commit -m "feat: add certificate upload service and hook"
```

---

## Task 6: Add optional file picker to LeaveRequestForm

**Files:**
- Modify: `src/features/leaves/LeaveRequestForm.tsx`

- [ ] **Step 1: Update LeaveRequestForm with file picker**

Replace the full contents of `src/features/leaves/LeaveRequestForm.tsx`:

```tsx
import { useRef, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, MenuItem, TextField, Stack, Alert, Typography, Box,
} from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useApplyLeave } from '../../hooks/useLeaves';
import { useUploadCertificate } from '../../hooks/useUpload';
import { LeaveType } from '../../types';

const LEAVE_TYPES: LeaveType[] = ['CASUAL', 'SICK', 'EARNED'];
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const schema = z.object({
  type: z.enum(['CASUAL', 'SICK', 'EARNED'] as const),
  startDate: z.string().min(1, 'Required'),
  endDate: z.string().min(1, 'Required'),
  reason: z.string().min(5, 'Reason must be at least 5 characters'),
}).refine(d => d.endDate >= d.startDate, {
  message: 'End date must be on or after start date',
  path: ['endDate'],
});

type FormData = z.infer<typeof schema>;

interface Props { open: boolean; onClose: () => void }

export function LeaveRequestForm({ open, onClose }: Props) {
  const { mutate: applyLeave, isPending: applyPending, error: applyError } = useApplyLeave();
  const { mutateAsync: uploadCert, isPending: uploadPending } = useUploadCertificate();
  const { control, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'CASUAL', startDate: '', endDate: '', reason: '' },
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setFileError(null);
    if (!file) { setSelectedFile(null); return; }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileError('Only JPEG, PNG, or PDF files are allowed.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setFileError('File must be 5MB or smaller.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const onSubmit = async (data: FormData) => {
    let attachmentUrl: string | undefined;
    if (selectedFile) {
      const { url } = await uploadCert(selectedFile);
      attachmentUrl = url;
    }
    applyLeave({ ...data, attachmentUrl }, {
      onSuccess: () => { reset(); setSelectedFile(null); onClose(); },
    });
  };

  const isPending = applyPending || uploadPending;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Apply for Leave</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {applyError && <Alert severity="error">{(applyError as Error).message}</Alert>}
            <Controller name="type" control={control} render={({ field }) => (
              <TextField {...field} select label="Leave Type" error={!!errors.type} helperText={errors.type?.message}>
                {LEAVE_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            )} />
            <Controller name="startDate" control={control} render={({ field }) => (
              <TextField {...field} type="date" label="Start Date" InputLabelProps={{ shrink: true }}
                error={!!errors.startDate} helperText={errors.startDate?.message} />
            )} />
            <Controller name="endDate" control={control} render={({ field }) => (
              <TextField {...field} type="date" label="End Date" InputLabelProps={{ shrink: true }}
                error={!!errors.endDate} helperText={errors.endDate?.message} />
            )} />
            <Controller name="reason" control={control} render={({ field }) => (
              <TextField {...field} label="Reason" multiline rows={3}
                error={!!errors.reason} helperText={errors.reason?.message} />
            )} />
            <Box>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <Button
                variant="outlined"
                size="small"
                startIcon={<AttachFileIcon />}
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? selectedFile.name : 'Attach Certificate (optional)'}
              </Button>
              {fileError && (
                <Typography variant="caption" color="error" display="block" sx={{ mt: 0.5 }}>
                  {fileError}
                </Typography>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { reset(); setSelectedFile(null); setFileError(null); onClose(); }}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isPending || !!fileError}>
            {uploadPending ? 'Uploading…' : applyPending ? 'Submitting…' : 'Submit'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/features/leaves/LeaveRequestForm.tsx
git commit -m "feat: add optional certificate file picker to LeaveRequestForm"
```

---

## Task 7: Add attachCertificate service and hook

**Note:** This task adds the frontend for attaching a certificate to an existing leave request. It requires `PATCH /api/v1/leaves/:id/certificate` on the Spring Boot backend. The frontend can be merged now; the feature becomes active once the backend endpoint is deployed.

**Files:**
- Modify: `src/services/leaves.ts`
- Modify: `src/hooks/useLeaves.ts`

- [ ] **Step 1: Add attachCertificate to leaves service**

In `src/services/leaves.ts`, append after the last line:

```ts
export const attachCertificate = (id: string, attachmentUrl: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/certificate`, { attachmentUrl }).then(r => r.data);
```

The full file should now read:

```ts
import { leaveClient } from '../api/client';
import { LeaveRequest, LeaveBalance, ApplyLeaveInput } from '../types';

export const applyLeave = (input: ApplyLeaveInput) =>
  leaveClient.post<LeaveRequest>('/leaves', input).then(r => r.data);

export const getMyLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves').then(r => r.data);

export const getTeamLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves/team').then(r => r.data);

export const getAllLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves/admin').then(r => r.data);

export const approveLeave = (id: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/approve`).then(r => r.data);

export const rejectLeave = (id: string, managerComment: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/reject`, { managerComment }).then(r => r.data);

export const cancelLeave = (id: string) =>
  leaveClient.delete<LeaveRequest>(`/leaves/${id}`).then(r => r.data);

export const getMyBalance = () =>
  leaveClient.get<LeaveBalance>('/leaves/balance').then(r => r.data);

export const attachCertificate = (id: string, attachmentUrl: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/certificate`, { attachmentUrl }).then(r => r.data);
```

- [ ] **Step 2: Add useAttachCertificate hook to useLeaves.ts**

In `src/hooks/useLeaves.ts`, append after the last hook:

```ts
export function useAttachCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, url }: { id: string; url: string }) => attachCertificate(id, url),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves', 'mine'] }),
  });
}
```

Also add `attachCertificate` to the import line at the top:

```ts
import {
  getMyLeaves, getTeamLeaves, getAllLeaves,
  getMyBalance, applyLeave, approveLeave, rejectLeave, cancelLeave, attachCertificate,
} from '../services/leaves';
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/services/leaves.ts src/hooks/useLeaves.ts
git commit -m "feat: add attachCertificate service call and useAttachCertificate hook"
```

---

## Task 8: Build AttachCertificateModal and wire into LeaveRequestTable

**Files:**
- Create: `src/features/leaves/AttachCertificateModal.tsx`
- Modify: `src/features/leaves/LeaveRequestTable.tsx`

- [ ] **Step 1: Create AttachCertificateModal**

Create `src/features/leaves/AttachCertificateModal.tsx`:

```tsx
import { useRef, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Alert, Typography, Box,
} from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useUploadCertificate } from '../../hooks/useUpload';
import { useAttachCertificate } from '../../hooks/useLeaves';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface Props {
  open: boolean;
  leaveId: string | null;
  onClose: () => void;
}

export function AttachCertificateModal({ open, leaveId, onClose }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { mutateAsync: uploadCert, isPending: uploadPending, error: uploadError } = useUploadCertificate();
  const { mutate: attach, isPending: attachPending, error: attachError } = useAttachCertificate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setFileError(null);
    if (!file) { setSelectedFile(null); return; }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileError('Only JPEG, PNG, or PDF files are allowed.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setFileError('File must be 5MB or smaller.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile || !leaveId) return;
    const { url } = await uploadCert(selectedFile);
    attach({ id: leaveId, url }, {
      onSuccess: () => { setSelectedFile(null); setFileError(null); onClose(); },
    });
  };

  const handleClose = () => { setSelectedFile(null); setFileError(null); onClose(); };
  const isPending = uploadPending || attachPending;
  const serverError = (uploadError as Error | null)?.message ?? (attachError as Error | null)?.message;

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>Attach Certificate</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <Button
            variant="outlined"
            size="small"
            startIcon={<AttachFileIcon />}
            onClick={() => fileInputRef.current?.click()}
          >
            {selectedFile ? selectedFile.name : 'Choose file'}
          </Button>
          {fileError && (
            <Typography variant="caption" color="error" display="block" sx={{ mt: 0.5 }}>
              {fileError}
            </Typography>
          )}
          {!fileError && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              JPEG, PNG, or PDF · max 5MB
            </Typography>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!selectedFile || !!fileError || isPending}
          onClick={handleSubmit}
        >
          {uploadPending ? 'Uploading…' : attachPending ? 'Saving…' : 'Attach'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

- [ ] **Step 2: Add paperclip button to LeaveRequestTable**

Replace the full contents of `src/features/leaves/LeaveRequestTable.tsx`:

```tsx
import { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, IconButton, Tooltip, Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { LeaveRequest, LeaveStatus } from '../../types';
import { useCancelLeave } from '../../hooks/useLeaves';
import { AttachCertificateModal } from './AttachCertificateModal';

const STATUS_COLORS: Record<LeaveStatus, 'warning' | 'success' | 'error' | 'default'> = {
  PENDING:   'warning',
  APPROVED:  'success',
  REJECTED:  'error',
  CANCELLED: 'default',
};

interface Props {
  leaves: LeaveRequest[];
  showEmployee?: boolean;
}

export function LeaveRequestTable({ leaves, showEmployee = false }: Props) {
  const { mutate: cancel } = useCancelLeave();
  const [attachTarget, setAttachTarget] = useState<string | null>(null);

  if (leaves.length === 0) {
    return <Typography color="text.secondary" sx={{ py: 2 }}>No leave requests found.</Typography>;
  }

  return (
    <>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              {showEmployee && <TableCell>Employee</TableCell>}
              <TableCell>Type</TableCell>
              <TableCell>From</TableCell>
              <TableCell>To</TableCell>
              <TableCell>Days</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {leaves.map((row) => (
              <TableRow key={row.id}>
                {showEmployee && <TableCell>{row.employeeName}</TableCell>}
                <TableCell>{row.type}</TableCell>
                <TableCell>{row.startDate}</TableCell>
                <TableCell>{row.endDate}</TableCell>
                <TableCell>{row.totalDays}</TableCell>
                <TableCell>
                  <Chip label={row.status} color={STATUS_COLORS[row.status]} size="small" />
                </TableCell>
                <TableCell sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {row.reason}
                </TableCell>
                <TableCell>
                  {row.status === 'PENDING' && !showEmployee && (
                    <Tooltip title="Cancel">
                      <IconButton size="small" onClick={() => cancel(row.id)}>
                        <CancelIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {(row.status === 'PENDING' || row.status === 'APPROVED') &&
                    !row.attachmentUrl && !showEmployee && (
                    <Tooltip title="Attach Certificate">
                      <IconButton size="small" onClick={() => setAttachTarget(row.id)}>
                        <AttachFileIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <AttachCertificateModal
        open={attachTarget !== null}
        leaveId={attachTarget}
        onClose={() => setAttachTarget(null)}
      />
    </>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Run all tests**

```bash
npx vitest run
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/leaves/AttachCertificateModal.tsx src/features/leaves/LeaveRequestTable.tsx
git commit -m "feat: add AttachCertificateModal and paperclip button in LeaveRequestTable"
```

---

## Backend Checklist (before testing attach-later flow end-to-end)

The apply-form upload works as soon as `POST /api/v1/upload/certificate` is live on the Spring Boot service (port 3002).

The attach-later flow additionally requires this endpoint on the leave-management backend:

```
PATCH /api/v1/leaves/{id}/certificate
Authorization: Bearer <token>
Body: { "attachmentUrl": "string" }
```

Rules:
- Only the leave owner (EMPLOYEE role) can attach to their own request
- Only PENDING or APPROVED requests can have a certificate attached
- Returns the updated `LeaveResponse` or `400` if status is REJECTED/CANCELLED
