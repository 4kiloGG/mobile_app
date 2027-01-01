import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** A client without retries, and the wrapper that provides it to a hook or screen under test. */
export function queryWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}
