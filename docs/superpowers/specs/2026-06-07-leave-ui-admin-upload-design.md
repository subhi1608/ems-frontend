# Leave Management UI — Admin Controls & Certificate Upload Design
**Date:** 2026-06-07
**Status:** Approved

---

## Overview

Two features added to the existing React/MUI frontend (`C:\AWS\Projects\EMS\frontend`):

1. **Admin User Management** — admin can assign manager and change role for any employee, accessed via a modal on the existing Employees page.
2. **Certificate Upload** — employees can attach a medical/sick certificate when applying for leave, or attach one to an existing pending/approved request.

Both features use the existing `leaveClient` axios instance (pointed at the leave-management Spring Boot service on port 3002).

---

## Feature 1: Admin User Management

### New Files

| File | Purpose |
|---|---|
| `src/features/leaves/ManageUserModal.tsx` | Dialog for changing role and assigning manager |
| `src/hooks/useLeaveUsers.ts` | React Query hooks: fetch leave users, patch role, patch manager |
| `src/services/leaveUsers.ts` | API calls to leave-service user endpoints |

### Changed Files

| File | Change |
|---|---|
| `src/features/employees/EmployeeTable.tsx` | Add "Manage" icon button column, visible to ADMIN only; opens `ManageUserModal` |
| `src/types/index.ts` | Add `LeaveUser` interface |

### New Type

```ts
export interface LeaveUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  managerId: string | null;
}
```

### API Surface (leave-service)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/users?email={email}` | Find leave-service user by email |
| GET | `/api/v1/users` | List all users (used to populate manager select) |
| PATCH | `/api/v1/users/:id/role` | Change user role |
| PATCH | `/api/v1/users/:id/manager` | Assign manager |

### Modal Behaviour

1. Opens triggered by clicking "Manage" icon on an employee row (ADMIN only).
2. On open: calls `GET /api/v1/users?email={email}` to resolve the leave-service user.
3. Shows two fields:
   - **Role** select: `EMPLOYEE | MANAGER | ADMIN` — pre-filled with current role
   - **Manager** select: list of users with `role === MANAGER` — pre-filled with current manager
4. Each field saves independently on change via separate `PATCH` calls (no explicit Save button).
5. Loading and error states shown inline within the modal.
6. The salary-management employee data in `EmployeeTable` is never mutated.

---

## Feature 2: Certificate Upload

### New Files

| File | Purpose |
|---|---|
| `src/services/upload.ts` | `uploadCertificate(file)` — multipart POST to `/api/v1/upload/certificate` |
| `src/hooks/useUpload.ts` | `useUploadCertificate()` mutation hook |
| `src/features/leaves/AttachCertificateModal.tsx` | Small dialog for attaching certificate to an existing request |

### Changed Files

| File | Change |
|---|---|
| `src/features/leaves/LeaveRequestForm.tsx` | Add optional file picker; upload-then-submit if file selected |
| `src/features/leaves/LeaveRequestTable.tsx` | Add paperclip icon on eligible rows; opens `AttachCertificateModal` |
| `src/services/leaves.ts` | Add `attachCertificate(id, url)` — PATCH `/leaves/:id/certificate` |
| `src/hooks/useLeaves.ts` | Add `useAttachCertificate()` mutation, invalidates `['leaves', 'mine']` |

### Apply Form Upload Flow

1. Optional file input at the bottom of `LeaveRequestForm`.
2. On submit with file: call `uploadCertificate(file)` first → get URL → include in `applyLeave` payload.
3. On submit without file: submit as before.
4. Upload errors shown inline in the form.

### Attach-Later Flow (History Table)

- Paperclip icon shown on rows where `status === 'PENDING' || status === 'APPROVED'` and `attachmentUrl === null`.
- Clicking opens `AttachCertificateModal` with a file picker and Submit button.
- On submit: `uploadCertificate(file)` → `attachCertificate(id, url)` → invalidate query.

### File Constraints

- Accepted types: `image/jpeg`, `image/png`, `application/pdf`
- Max size: 5MB
- Validated client-side before upload; clear error message shown if violated.

### Backend Dependency

`PATCH /api/v1/leaves/:id/certificate` does not exist yet in the Spring Boot service. This endpoint must be added before the attach-later flow works. The apply-form upload works as soon as `POST /api/v1/upload/certificate` is live.

---

## What Is Not In Scope

- Admin viewing/managing leave requests beyond what `LeaveApprovalPanel` already handles
- Notifications UI
- Leave calendar view
- Any changes to the salary-management backend

---

## Component Dependency Map

```
Employees.tsx
  └── EmployeeTable.tsx  (modified)
        └── ManageUserModal.tsx  (new)
              └── useLeaveUsers.ts  (new)
                    └── leaveUsers.ts  (new)

Leaves.tsx  (unchanged)
  ├── LeaveRequestForm.tsx  (modified)
  │     └── useUploadCertificate → upload.ts  (new)
  └── LeaveRequestTable.tsx  (modified)
        └── AttachCertificateModal.tsx  (new)
              ├── useUploadCertificate → upload.ts
              └── useAttachCertificate → leaves.ts  (modified)
```
