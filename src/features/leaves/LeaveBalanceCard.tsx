import { Box, Card, CardContent, Typography, LinearProgress } from '@mui/material';
import { LeaveBalance, LeaveType } from '../../types';

interface Props { balance: LeaveBalance }

const LEAVE_LABELS: Record<LeaveType, string> = {
  CASUAL: 'Casual',
  SICK: 'Sick',
  EARNED: 'Earned',
};

interface BalanceRow { type: LeaveType; used: number; total: number; remaining: number }

export function LeaveBalanceCard({ balance }: Props) {
  const rows: BalanceRow[] = [
    { type: 'CASUAL', used: balance.casualUsed, total: balance.casualTotal, remaining: balance.casualRemaining },
    { type: 'SICK',   used: balance.sickUsed,   total: balance.sickTotal,   remaining: balance.sickRemaining   },
    { type: 'EARNED', used: balance.earnedUsed, total: balance.earnedTotal, remaining: balance.earnedRemaining },
  ];

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
      {rows.map(({ type, used, total, remaining }) => (
        <Card key={type} sx={{ minWidth: 180, flex: 1 }}>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary">{LEAVE_LABELS[type]} Leave</Typography>
            <Typography variant="h4" sx={{ my: 1 }}>{remaining}</Typography>
            <Typography variant="caption" color="text.secondary">remaining of {total}</Typography>
            <LinearProgress
              variant="determinate"
              value={total > 0 ? (used / total) * 100 : 0}
              sx={{ mt: 1 }}
            />
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
