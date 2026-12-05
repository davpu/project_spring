import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreatePlantRequest, PlantDto } from '@org/shared';
import { gateways, planters, plants } from './endpoints';
import { keys } from './queries';

/**
 * Every write the app makes, each with the queries it invalidates. The
 * returned promise of `mutateAsync` settles once the refetch is done, so a
 * dialog that awaits it closes onto fresh data.
 */

export function useRenamePlanter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      planters.rename(id, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.planters }),
  });
}

export function useDeletePlanter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => planters.remove(id),
    // Not the planter's own detail: refetching it would only 404.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.planterList }),
        queryClient.invalidateQueries({ queryKey: keys.gateways }),
      ]),
  });
}

export function useSavePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      planterId,
      plantId,
      body,
    }: {
      planterId: string;
      /** Set to update an existing plant, omitted to add one. */
      plantId?: string;
      body: CreatePlantRequest;
    }) =>
      plantId ? plants.update(plantId, body) : plants.create(planterId, body),
    onSuccess: (_plant, { planterId }) =>
      queryClient.invalidateQueries({ queryKey: keys.planter(planterId) }),
  });
}

export function useRemovePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (plant: PlantDto) => plants.remove(plant.id),
    onSuccess: (_result, plant) =>
      queryClient.invalidateQueries({
        queryKey: keys.planter(plant.planterId),
      }),
  });
}

export function useUnpairGateway() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gateways.remove(id),
    // Unpairing deletes the gateway's planters too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.gateways }),
        queryClient.invalidateQueries({ queryKey: keys.planters }),
      ]),
  });
}
