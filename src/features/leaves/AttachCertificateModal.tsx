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
    let url: string;
    try {
      const result = await uploadCert(selectedFile);
      url = result.url;
    } catch {
      setFileError('Failed to upload certificate. Please try again.');
      return;
    }
    attach({ id: leaveId, url }, {
      onSuccess: () => { setSelectedFile(null); setFileError(null); onClose(); },
    });
  };

  const handleClose = () => { setSelectedFile(null); setFileError(null); onClose(); };
  const isPending = uploadPending || attachPending;
  const serverError = (attachError as Error | null)?.message;

  void uploadError; // intentionally not shown via serverError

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
