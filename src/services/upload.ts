import { leaveClient } from '../api/client';

export const uploadCertificate = (file: File): Promise<{ url: string }> => {
  const form = new FormData();
  form.append('file', file);
  return leaveClient.post<{ url: string }>('/upload/certificate', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
};
