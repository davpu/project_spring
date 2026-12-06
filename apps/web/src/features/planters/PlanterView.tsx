import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { Button } from '../../ui/Button';
import { EmptyNote } from '../../components/EmptyNote';
import { Loaded } from '../../components/Loaded';
import { Muted, Row, Stack } from '../../components/layout';
import { Tile } from '../../components/Tile';
import { METRIC_LABELS, formatRelative, formatValue } from '../../lib/format';
import { getThreshold, setThreshold, soilStatus } from '../../lib/moisture';
import { ApiError } from '../../api/client';
import { planterQuery } from '../../api/queries';
import { DeletePlanterDialog } from './DeletePlanterDialog';
import { MoistureBar } from './MoistureBar';
import { PlantsBox } from './PlantsBox';
import { ReadingsBox } from './ReadingsBox';
import { RenameDialog } from './RenameDialog';
import { SoilStatusText } from './SoilStatusText';
import { ThresholdBox } from './ThresholdBox';

const route = getRouteApi('/spring/planters/$planterId');

/** Remounted for each planter (see the route), so each starts from scratch. */
export function PlanterView() {
  const { planterId: id } = route.useParams();
  const navigate = useNavigate();
  const onBack = () => void navigate({ to: '/planters' });
  const planter = useQuery(planterQuery(id));
  const [threshold, setThresholdValue] = useState(() => getThreshold(id));
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const changeThreshold = (value: number) => {
    setThreshold(id, value);
    setThresholdValue(value);
  };

  const back = (
    <Button size="sm" onClick={onBack}>
      ← Back to planters
    </Button>
  );

  if (planter.error instanceof ApiError && planter.error.status === 404) {
    return (
      <Stack>
        <Row>{back}</Row>
        <EmptyNote title="Planter not found">
          It may have been deleted.
        </EmptyNote>
      </Stack>
    );
  }

  return (
    <Stack>
      <Loaded query={planter}>
        {(data) => {
          const now = Date.now();
          const status = soilStatus(data, threshold, now);
          const soil = data.latest.soilHumidity;
          const since = (time: string | undefined) =>
            time ? formatRelative(time, now) : 'no data yet';
          return (
            <>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row>
                  {back}
                  <b style={{ fontSize: 18 }}>{data.name}</b>
                  <SoilStatusText status={status} />
                  <Muted>via {data.gatewayName}</Muted>
                </Row>
                <Row style={{ gap: 4 }}>
                  <Button size="sm" onClick={() => setRenaming(true)}>
                    Rename...
                  </Button>
                  <Button size="sm" onClick={() => setDeleting(true)}>
                    Delete...
                  </Button>
                </Row>
              </Row>

              <Row style={{ alignItems: 'stretch' }}>
                <Tile
                  label={METRIC_LABELS.soilHumidity}
                  value={formatValue('soilHumidity', soil?.value)}
                  tone={status === 'dry' ? 'danger' : undefined}
                  note={
                    <Stack style={{ gap: 4 }}>
                      <MoistureBar value={soil?.value} threshold={threshold} />
                      <Muted>{since(soil?.time)}</Muted>
                    </Stack>
                  }
                />
                <Tile
                  label={METRIC_LABELS.airTemperature}
                  value={formatValue(
                    'airTemperature',
                    data.latest.airTemperature?.value,
                  )}
                  note={
                    <Muted>{since(data.latest.airTemperature?.time)}</Muted>
                  }
                />
                <Tile
                  label={METRIC_LABELS.airHumidity}
                  value={formatValue(
                    'airHumidity',
                    data.latest.airHumidity?.value,
                  )}
                  note={<Muted>{since(data.latest.airHumidity?.time)}</Muted>}
                />
              </Row>

              <ReadingsBox planterId={id} threshold={threshold} />
              <PlantsBox planter={data} />
              <ThresholdBox value={threshold} onChange={changeThreshold} />

              {renaming && (
                <RenameDialog
                  planter={data}
                  onClose={() => setRenaming(false)}
                  onSaved={() => setRenaming(false)}
                />
              )}
              {deleting && (
                <DeletePlanterDialog
                  planter={data}
                  onDeleted={onBack}
                  onCancel={() => setDeleting(false)}
                />
              )}
            </>
          );
        }}
      </Loaded>
    </Stack>
  );
}
