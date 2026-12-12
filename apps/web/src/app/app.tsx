import { LiveProvider } from './api/live';
import { Desktop } from './desktop/desktop';
import { SessionProvider } from './session';

export function App() {
  return (
    <SessionProvider>
      <LiveProvider>
        <Desktop />
      </LiveProvider>
    </SessionProvider>
  );
}

export default App;
