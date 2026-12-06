import type { PlanterDto } from '@org/shared';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useDeletePlanter } from '../../api/mutations';

export function DeletePlanterDialog({
  planter,
  onDeleted,
  onCancel,
}: {
  planter: Pick<PlanterDto, 'id' | 'name'>;
  onDeleted: () => void;
  onCancel: () => void;
}) {
  const deletePlanter = useDeletePlanter();
  return (
    <ConfirmDialog
      title="Delete planter"
      confirmLabel="Delete"
      onConfirm={async () => {
        await deletePlanter.mutateAsync(planter.id);
        onDeleted();
      }}
      onCancel={onCancel}
    >
      Delete <b>{planter.name}</b> with its plants and all of its readings? This
      cannot be undone. If the node keeps sending data, the planter will show up
      again, empty.
    </ConfirmDialog>
  );
}
