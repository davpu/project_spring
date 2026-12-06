import { Button } from '../../ui/Button';
import { GroupBox } from '../../ui/GroupBox';
import { TextInput } from '../../ui/TextInput';
import { Muted, Row, Stack } from '../../components/layout';
import { DEFAULT_THRESHOLD } from '../../lib/moisture';

export function ThresholdBox({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <GroupBox label="Moisture limit">
      <Stack>
        <Muted>
          The planter is flagged as needing water when the soil drops below this
          level. The limit is saved in this browser.
        </Muted>
        <Row>
          {/* react95's Slider relies on findDOMNode, gone in React 19. */}
          <input
            type="range"
            min={0}
            max={100}
            value={value}
            aria-label="Moisture limit slider"
            style={{ flex: '1 1 160px', accentColor: '#000080' }}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <TextInput
            type="number"
            min={0}
            max={100}
            value={value}
            style={{ width: 90 }}
            aria-label="Moisture limit"
            onChange={(event) => {
              // An emptied field is not "0"; wait for a number.
              if (event.target.value === '') return;
              const next = Number(event.target.value);
              if (Number.isFinite(next))
                onChange(Math.min(100, Math.max(0, Math.round(next))));
            }}
          />
          <span>%</span>
          <Button size="sm" onClick={() => onChange(DEFAULT_THRESHOLD)}>
            Reset
          </Button>
        </Row>
      </Stack>
    </GroupBox>
  );
}
