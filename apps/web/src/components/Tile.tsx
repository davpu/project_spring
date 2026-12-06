import type { ReactNode } from 'react';
import { Frame } from '../ui/Frame';
import { Muted, Stack } from './layout';
import { TONE_COLOR, type Tone } from './Status';

/** A labelled value in a sunken frame, for the top row of a view. */
export function Tile({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: Tone;
}) {
  return (
    <Frame variant="well" style={{ padding: '8px 12px', flex: '1 1 160px' }}>
      <Stack style={{ gap: 4 }}>
        <Muted>{label}</Muted>
        <span
          style={{
            fontSize: 22,
            fontWeight: 'bold',
            color: tone ? TONE_COLOR[tone] : undefined,
          }}
        >
          {value}
        </span>
        {note && <div style={{ fontSize: 14 }}>{note}</div>}
      </Stack>
    </Frame>
  );
}
