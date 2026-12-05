import { useEffect, useRef, useState } from 'react';
import type { CreatePairingCodeResponse } from '@org/shared';
import { Button, Frame } from 'react95';
import { Dialog } from '../../components/Dialog';
import { FormError } from '../../components/FormError';
import { Actions, Muted, Stack } from '../../components/layout';
import { formatCountdown } from '../../lib/format';
import { pairing } from '../../api/endpoints';
import { describeError } from '../../api/client';

const POLL_MS = 2000;

/** Shows the code, then waits until the gateway has redeemed it. */
export function CodeStep({
  code,
  onPaired,
  onRestart,
  onClose,
}: {
  code: CreatePairingCodeResponse;
  onPaired: () => void;
  onRestart: () => void;
  onClose: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [expired, setExpired] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const remaining = Date.parse(code.expiresAt) - now;
  const isExpired = expired || remaining <= 0;
  // The parent re-renders on its own schedule; the poll must not restart with it.
  const onPairedRef = useRef(onPaired);
  onPairedRef.current = onPaired;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (isExpired) return;
    const controller = new AbortController();
    const id = setInterval(() => {
      pairing
        .status(code.id, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setPollError(null);
          if (result.status === 'redeemed') onPairedRef.current();
          if (result.status === 'expired') setExpired(true);
        })
        .catch((err: unknown) => {
          if (!controller.signal.aborted) setPollError(describeError(err));
        });
    }, POLL_MS);
    return () => {
      clearInterval(id);
      controller.abort();
    };
  }, [code.id, isExpired]);

  return (
    <Dialog title="Pair a gateway" onClose={onClose}>
      {isExpired ? (
        <p role="status" style={{ margin: 0 }}>
          This code has expired. Get a new one to continue.
        </p>
      ) : (
        <Stack style={{ alignItems: 'center' }}>
          <p style={{ margin: 0, alignSelf: 'flex-start' }}>
            Enter this code on your gateway:
          </p>
          <Frame
            variant="well"
            aria-label="Pairing code"
            style={{
              padding: '12px 24px',
              fontSize: 32,
              fontWeight: 'bold',
              letterSpacing: '0.12em',
              fontFamily: 'ui-monospace, Consolas, monospace',
            }}
          >
            {code.code}
          </Frame>
          <Muted role="status">
            Waiting for the gateway... expires in {formatCountdown(remaining)}
          </Muted>
          <FormError>{pollError}</FormError>
        </Stack>
      )}
      <Actions>
        <Button onClick={onClose} style={{ width: 90 }}>
          Close
        </Button>
        {isExpired && (
          <Button primary onClick={onRestart}>
            Get a new code
          </Button>
        )}
      </Actions>
    </Dialog>
  );
}
