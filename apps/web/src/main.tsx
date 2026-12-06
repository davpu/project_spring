import { StrictMode } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import * as ReactDOM from 'react-dom/client';
import './ui/global.css';
import { Providers } from './app/Providers';
import { createAppRouter } from './app/router';

const router = createAppRouter();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
