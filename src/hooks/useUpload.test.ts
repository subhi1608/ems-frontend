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

beforeEach(() => { vi.clearAllMocks(); });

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
