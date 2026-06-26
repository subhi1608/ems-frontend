import { Box, Paper } from '@mui/material';
import { ChangePasswordForm } from '../features/auth/ChangePasswordForm';
import { useNavigate } from '@tanstack/react-router';

export default function ChangePassword() {
  const navigate = useNavigate();
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
      <Paper sx={{ p: 4, width: 400 }}>
        <ChangePasswordForm onSuccess={() => navigate({ to: '/employees' })} />
      </Paper>
    </Box>
  );
}
