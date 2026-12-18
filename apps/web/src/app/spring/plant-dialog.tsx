import { useId } from 'react';
import type { PlantDto } from '@org/shared';
import { SelectNative } from 'react95';
import { z } from 'zod';
import { PLANT_CATALOG, findPlantByName, findPlantInCatalog } from '../../lib/plant-catalog';
import { FieldRow, TextField } from '../../components/text-field';
import { FormDialog } from '../../components/win95';
import { useForm } from '../../lib/use-form';
import { plants } from '../api/api';

// Options for the plant select box.
// The first option is an empty placeholder, so the user must choose a plant.
const OPTIONS = [
  { value: '', label: '— choose a plant —' },
  ...PLANT_CATALOG.map((p) => ({ value: p.id, label: p.name })),
];

// Validation rules for the form.
const PlantFormSchema = z.object({
  // The selected catalog ID must exist in the catalog.
  catalogId: z
    .string()
    .refine((id) => findPlantInCatalog(id) !== undefined, 'Choose a plant'),
  // Planting date is optional. If it is filled in, it must be YYYY-MM-DD.
  plantedAt: z
    .string()
    .refine(
      (value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value),
      'Enter a valid date',
    ),
});

// Dialog for adding a new plant, or editing an existing one (when `plant` is set).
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
  // Unique ID so the label and the select box are linked.
  const selectId = useId();

  const form = useForm(
    PlantFormSchema,
    {
      // When editing, find the catalog entry that matches the saved name.
      // If nothing matches, start with an empty selection.
      catalogId: findPlantByName(plant?.species ?? '')?.id ?? '',
      plantedAt: plant?.plantedAt ?? '',
    },
    async (values) => {
      // Get the full catalog entry for the chosen ID.
      const item = findPlantInCatalog(values.catalogId);
      if (!item) return;

      // Send the name and lifecycle from the catalog, so the user does not type them.
      const body = {
        species: item.name,
        lifecycle: item.lifecycle,
        plantedAt: values.plantedAt || null,
      };

      // Update the existing plant, or create a new one in this planter.
      if (plant) await plants.update(plant.id, body);
      else await plants.create(planterId, body);

      onSaved();
    },
  );

  // Shortcut for the select box field.
  const catalog = form.field('catalogId');

  return (
    <FormDialog
      title={plant ? 'Edit plant' : 'Add a plant'}
      submitLabel={plant ? 'Save' : 'Add'}
      pending={form.pending}
      formError={form.formError}
      onSubmit={form.handleSubmit}
      onClose={onClose}
    >
      {/* Plant select box, with the validation message below it */}
      <FieldRow label="Plant:" id={selectId}>
        <SelectNative
          id={selectId}
          name={catalog.name}
          value={catalog.value}
          options={OPTIONS}
          onChange={(option) =>
            catalog.onChange({ target: { value: option.value } })
          }
          width="100%"
        />
        {catalog.error && <span role="alert">{catalog.error}</span>}
      </FieldRow>

      {/* Optional planting date */}
      <TextField label="Planted on:" type="date" {...form.field('plantedAt')} />
    </FormDialog>
  );
}