import type { PlanterDetailDto } from '@org/shared';
import { z } from 'zod';
import { FormDialog } from '../../components/FormDialog';
import { TextField } from '../../components/TextField';
import { requiredText, useForm } from '../../lib/useForm';
import { useRenamePlanter } from '../../api/mutations';

const RenameSchema = z.object({ name: requiredText('a name', 80) });

export function RenameDialog({
  planter,
  onClose,
  onSaved,
}: {
  planter: PlanterDetailDto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const rename = useRenamePlanter();
  const form = useForm(
    RenameSchema,
    { name: planter.name },
    async ({ name }) => {
      await rename.mutateAsync({ id: planter.id, name });
      onSaved();
    },
  );
  return (
    <FormDialog
      title="Rename planter"
      submitLabel="Save"
      pending={form.pending}
      formError={form.formError}
      onSubmit={form.handleSubmit}
      onClose={onClose}
    >
      <TextField label="Name:" autoFocus {...form.field('name')} />
    </FormDialog>
  );
}
