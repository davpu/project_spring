import { useState } from 'react';
import type { CreatePairingCodeResponse } from '@org/shared';
import { z } from 'zod';
import { FormDialog } from '../../components/FormDialog';
import { TextField } from '../../components/TextField';
import { requiredText, useForm } from '../../lib/useForm';
import { pairing } from '../../api/endpoints';
import { CodeStep } from './CodeStep';

const GatewayNameSchema = z.object({ gatewayName: requiredText('a name', 80) });

export function PairDialog({
  onClose,
  onPaired,
}: {
  onClose: () => void;
  onPaired: () => void;
}) {
  const [code, setCode] = useState<CreatePairingCodeResponse | null>(null);
  const form = useForm(GatewayNameSchema, { gatewayName: '' }, async (values) =>
    setCode(await pairing.start(values)),
  );

  if (code) {
    return (
      <CodeStep
        code={code}
        onPaired={onPaired}
        onRestart={() => setCode(null)}
        onClose={onClose}
      />
    );
  }

  return (
    <FormDialog
      title="Pair a gateway"
      submitLabel="Get code"
      pending={form.pending}
      formError={form.formError}
      onSubmit={form.handleSubmit}
      onClose={onClose}
    >
      <TextField
        label="Gateway name:"
        placeholder="e.g. Balcony"
        hint="Choose a name that tells you where it is."
        autoFocus
        {...form.field('gatewayName')}
      />
    </FormDialog>
  );
}
