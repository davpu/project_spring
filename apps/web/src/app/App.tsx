import { Desktop } from '../desktop/Desktop';
import { SessionProvider } from './session/SessionProvider';

export function App() {
  return (
    <SessionProvider>
      <Desktop />
    </SessionProvider>
  );
}

export default App;
