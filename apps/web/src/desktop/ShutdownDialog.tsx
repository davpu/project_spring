import { useRef, useState } from 'react';
import { Computer4 } from '@react95/icons/Computer4';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Radio, RadioGroup } from '../ui/Radio';
import styles from './ShutdownDialog.module.css';

export type ShutdownChoice = 'shutdown' | 'restart' | 'logoff';

const CHOICES: { value: ShutdownChoice; label: string }[] = [
  { value: 'shutdown', label: 'Shut down the app?' },
  { value: 'restart', label: 'Restart the app?' },
  {
    value: 'logoff',
    label: 'Close all programs and log on as a different user?',
  },
];

type ShutdownDialogProps = {
  onConfirm: (choice: ShutdownChoice) => void;
  onCancel: () => void;
};

export function ShutdownDialog({ onConfirm, onCancel }: ShutdownDialogProps) {
  const [choice, setChoice] = useState<ShutdownChoice>('shutdown');
  const yes = useRef<HTMLButtonElement>(null);

  return (
    <Dialog title="Shut Down Windows" onClose={onCancel} initialFocus={yes}>
      <div className={styles.body}>
        <Computer4 variant="32x32_4" aria-hidden className={styles.icon} />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(choice);
          }}
        >
          <p id="shutdown-question" className={styles.question}>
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
          <div className={styles.actions}>
            <Button ref={yes} type="submit" primary className={styles.button}>
              Yes
            </Button>
            <Button type="button" className={styles.button} onClick={onCancel}>
              No
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
