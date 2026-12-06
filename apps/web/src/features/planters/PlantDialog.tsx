import { useId } from 'react';
import { PLANT_LIFECYCLES, type PlantDto } from '@org/shared';
import { z } from 'zod';
import { FieldRow } from '../../components/FieldRow';
import { FormDialog } from '../../components/FormDialog';
import { TextField } from '../../components/TextField';
import { Select } from '../../ui/Select';
import { requiredText, useForm } from '../../lib/useForm';
import { useSavePlant } from '../../api/mutations';

const LIFECYCLE_OPTIONS = PLANT_LIFECYCLES.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

const PlantFormSchema = z.object({
  species: requiredText('the species', 120),
  lifecycle: z.enum(PLANT_LIFECYCLES),
  /** Empty, or `YYYY-MM-DD` from the date input. */
  plantedAt: z
    .string()
    .refine(
      (value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value),
      'Enter a valid date',
    ),
});

/** Adds a plant to a planter, or edits one when `plant` is given. */
export function PlantDialog({
  planterId,
  plant,
  onClose,
  onSaved,
}: {
  planterId: string;
  plant?: PlantDto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const lifecycleId = useId();
  const savePlant = useSavePlant();
  const form = useForm(
    PlantFormSchema,
    {
      species: plant?.species ?? '',
      lifecycle: plant?.lifecycle ?? 'perennial',
      plantedAt: plant?.plantedAt ?? '',
    },
    async (values) => {
      const body = {
        species: values.species,
        lifecycle: values.lifecycle,
        plantedAt: values.plantedAt || null,
      };
      await savePlant.mutateAsync({ planterId, plantId: plant?.id, body });
      onSaved();
    },
  );
  const lifecycle = form.field('lifecycle');

  return (
    <FormDialog
      title={plant ? 'Edit plant' : 'Add a plant'}
      submitLabel={plant ? 'Save' : 'Add'}
      pending={form.pending}
      formError={form.formError}
      onSubmit={form.handleSubmit}
      onClose={onClose}
    >
      <TextField
        label="Species:"
        placeholder="e.g. Basil"
        autoFocus
        {...form.field('species')}
      />
      <FieldRow label="Lifecycle:" id={lifecycleId}>
        <Select
          id={lifecycleId}
          name={lifecycle.name}
          value={lifecycle.value}
          options={LIFECYCLE_OPTIONS}
          onChange={(event) =>
            lifecycle.onChange({ target: { value: event.target.value } })
          }
          fullWidth
        />
      </FieldRow>
      <TextField label="Planted on:" type="date" {...form.field('plantedAt')} />
    </FormDialog>
  );
}
