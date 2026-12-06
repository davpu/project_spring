import { useEffect, useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import isPropValid from '@emotion/is-prop-valid';
import { StyleSheetManager, ThemeProvider } from 'styled-components';
import original from 'react95/dist/themes/original';
import { createQueryClient, trackQueryBusy } from '../api/query-client';

// react95 targets styled-components v5, which filtered non-HTML props itself;
// v6 forwards everything unless told otherwise.
function shouldForwardProp(propName: string, target: unknown) {
  return typeof target === 'string' ? isPropValid(propName) : true;
}

export function Providers({ children }: { children: ReactNode }) {
  // One cache per mounted app, so each test render starts empty.
  const [queryClient] = useState(createQueryClient);
  useEffect(() => trackQueryBusy(queryClient), [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <StyleSheetManager shouldForwardProp={shouldForwardProp}>
        <ThemeProvider theme={original}>{children}</ThemeProvider>
      </StyleSheetManager>
    </QueryClientProvider>
  );
}
