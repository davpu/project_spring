import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import '../ui/global.css';
import { Providers } from '../app/Providers';
import { Gallery } from './Gallery';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Providers>
      <Gallery />
    </Providers>
  </StrictMode>,
);
