import { useState } from 'react';
import { Window, WindowContent, WindowHeader } from 'react95';
import { Button } from '../ui/Button';
import { Radio, RadioGroup } from '../ui/Radio';
import { Computer4 } from '@react95/icons/Computer4';
import styled from 'styled-components';

export type ShutdownChoice = 'shutdown' | 'restart' | 'logoff';

const CHOICES: { value: ShutdownChoice; label: string }[] = [
  { value: 'shutdown', label: 'Shut down the app?' },
  { value: 'restart', label: 'Restart the app?' },
  {
    value: 'logoff',
    label: 'Close all programs and log on as a different user?',
  },
];

/** Win95 had no transparency, so it greyed the screen with a dither pattern. */
const Dither = styled.div`
  display: grid;
  place-items: center;
  position: fixed;
  inset: 0;
  z-index: 1500;
  padding: 16px;
  background: repeating-conic-gradient(#000 0 25%, transparent 0 50%) 0 0 / 2px
    2px;
`;

const Header = styled(WindowHeader)`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Body = styled(WindowContent)`
  display: flex;
  gap: 16px;
`;

const Actions = styled.div`
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
`;

type ShutdownDialogProps = {
  onConfirm: (choice: ShutdownChoice) => void;
  onCancel: () => void;
};

export function ShutdownDialog({ onConfirm, onCancel }: ShutdownDialogProps) {
  const [choice, setChoice] = useState<ShutdownChoice>('shutdown');

  return (
    <Dither
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
    >
      <Window
        role="dialog"
        aria-modal="true"
        aria-labelledby="shutdown-title"
        style={{ maxWidth: 440 }}
      >
        <Header>
          <span id="shutdown-title">Shut Down Windows</span>
          <Button size="sm" square aria-label="Close" onClick={onCancel}>
            <span style={{ fontWeight: 'bold', transform: 'translateY(-1px)' }}>
              ×
            </span>
          </Button>
        </Header>
        <Body>
          <Computer4 variant="32x32_4" aria-hidden style={{ flexShrink: 0 }} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onConfirm(choice);
            }}
          >
            <p id="shutdown-question" style={{ marginBottom: 8 }}>
              Are you sure you want to:
            </p>
            <RadioGroup
              aria-labelledby="shutdown-question"
              value={choice}
              onValueChange={(value) => setChoice(value as ShutdownChoice)}
            >
              {CHOICES.map((c) => (
                <Radio key={c.value} value={c.value} label={c.label} />
              ))}
            </RadioGroup>
            <Actions>
              <Button type="submit" primary autoFocus style={{ width: 80 }}>
                Yes
              </Button>
              <Button type="button" style={{ width: 80 }} onClick={onCancel}>
                No
              </Button>
            </Actions>
          </form>
        </Body>
      </Window>
    </Dither>
  );
}
