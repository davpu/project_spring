import { useEffect, useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient, trackQueryBusy } from '../api/query-client';

export function Providers({ children }: { children: ReactNode }) {
  // One cache per mounted app, so each test render starts empty.
  const [queryClient] = useState(createQueryClient);
  useEffect(() => trackQueryBusy(queryClient), [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
