import { useRef, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, MenuItem, TextField, Stack, Alert, Typography, Box,
} from '@mui/material';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useApplyLeave, useMyBalance } from '../../hooks/useLeaves';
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
  const { data: balance } = useMyBalance();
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
      try {
        const { url } = await uploadCert(selectedFile);
        attachmentUrl = url;
      } catch {
        setFileError('Failed to upload certificate. Please try again.');
        return;
      }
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
            {balance && (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {([['CASUAL', balance.casualRemaining, balance.casualTotal], ['SICK', balance.sickRemaining, balance.sickTotal], ['EARNED', balance.earnedRemaining, balance.earnedTotal]] as [string, number, number][]).map(([type, remaining, total]) => (
                  <Box key={type} sx={{ px: 1.5, py: 0.5, borderRadius: 1, bgcolor: 'action.hover', textAlign: 'center', minWidth: 70 }}>
                    <Typography variant="caption" color="text.secondary" display="block">{type}</Typography>
                    <Typography variant="body2" fontWeight={700}>{remaining}<Typography component="span" variant="caption" color="text.secondary">/{total}</Typography></Typography>
                  </Box>
                ))}
              </Box>
            )}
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
