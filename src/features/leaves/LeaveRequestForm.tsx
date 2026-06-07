import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, MenuItem, TextField, Stack, Alert,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useApplyLeave } from '../../hooks/useLeaves';
import { LeaveType } from '../../types';

const LEAVE_TYPES: LeaveType[] = ['CASUAL', 'SICK', 'EARNED'];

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
  const { mutate, isPending, error } = useApplyLeave();
  const { control, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'CASUAL', startDate: '', endDate: '', reason: '' },
  });

  const onSubmit = (data: FormData) => {
    mutate(data, {
      onSuccess: () => { reset(); onClose(); },
    });
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Apply for Leave</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{(error as Error).message}</Alert>}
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
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isPending}>
            {isPending ? 'Submitting…' : 'Submit'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
