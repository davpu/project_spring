import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CreatePairingCodeResponse } from '@org/shared';
import { Button } from '../../ui/Button';
import { Frame } from '../../ui/Frame';
import { Dialog } from '../../components/Dialog';
import { FormError } from '../../components/FormError';
import { Actions, Muted, Stack } from '../../components/layout';
import { formatCountdown } from '../../lib/format';
import { describeError } from '../../api/client';
import { pairingCodeQuery } from '../../api/queries';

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
  const remaining = Date.parse(code.expiresAt) - now;
  const timedOut = remaining <= 0;
  const status = useQuery({ ...pairingCodeQuery(code.id), enabled: !timedOut });
  const isExpired = timedOut || status.data?.status === 'expired';
  const redeemed = status.data?.status === 'redeemed';
  // The effect below fires once per redemption, with the latest callback.
  const onPairedRef = useRef(onPaired);
  onPairedRef.current = onPaired;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (redeemed) onPairedRef.current();
  }, [redeemed]);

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
          <FormError>
            {status.error ? describeError(status.error) : null}
          </FormError>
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
