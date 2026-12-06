import { useState } from 'react';
import type { PlantDto, PlanterDetailDto } from '@org/shared';
import { Button } from '../../ui/Button';
import { GroupBox } from '../../ui/GroupBox';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyNote } from '../../components/EmptyNote';
import { Muted, Row, Stack } from '../../components/layout';
import { formatDate } from '../../lib/format';
import { useRemovePlant } from '../../api/mutations';
import { PlantDialog } from './PlantDialog';

export function PlantsBox({ planter }: { planter: PlanterDetailDto }) {
  const [editing, setEditing] = useState<PlantDto | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<PlantDto | null>(null);
  const removePlant = useRemovePlant();

  return (
    <GroupBox label="Plants">
      <Stack>
        {planter.plants.length === 0 ? (
          <EmptyNote title="No plants in this planter yet">
            Add what grows here so you remember what it is.
          </EmptyNote>
        ) : (
          <Stack style={{ gap: 6 }}>
            {planter.plants.map((plant) => (
              <Row key={plant.id} style={{ justifyContent: 'space-between' }}>
                <div>
                  <b>{plant.species}</b>
                  <br />
                  <Muted>
                    {plant.lifecycle}
                    {plant.plantedAt
                      ? `, planted ${formatDate(plant.plantedAt)}`
                      : ''}
                  </Muted>
                </div>
                <Row style={{ gap: 4 }}>
                  <Button size="sm" onClick={() => setEditing(plant)}>
                    Edit
                  </Button>
                  <Button size="sm" onClick={() => setToDelete(plant)}>
                    Remove
                  </Button>
                </Row>
              </Row>
            ))}
          </Stack>
        )}
        <Row style={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => setEditing('new')}>Add plant...</Button>
        </Row>
      </Stack>

      {editing && (
        <PlantDialog
          planterId={planter.id}
          plant={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Remove plant"
          confirmLabel="Remove"
          onConfirm={async () => {
            await removePlant.mutateAsync(toDelete);
            setToDelete(null);
          }}
          onCancel={() => setToDelete(null)}
        >
          Remove <b>{toDelete.species}</b> from this planter? The readings stay.
        </ConfirmDialog>
      )}
    </GroupBox>
  );
}
