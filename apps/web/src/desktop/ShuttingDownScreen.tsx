import { Splash } from './Splash';

export function ShuttingDownScreen() {
  return (
    <Splash>
      <p style={{ margin: 0, fontSize: 24 }}>
        Please wait while the app shuts down.
      </p>
    </Splash>
  );
}
