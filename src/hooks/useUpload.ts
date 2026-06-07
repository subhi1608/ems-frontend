import { useMutation } from '@tanstack/react-query';
import { uploadCertificate } from '../services/upload';

export function useUploadCertificate() {
  return useMutation({
    mutationFn: (file: File) => uploadCertificate(file),
  });
}
