import type { ReactNode } from 'react';
import { Password1010 } from '@react95/icons/Password1010';
import { Button } from '../../ui/Button';
import styled from 'styled-components';

/** Icon | prompt and fields | buttons, like the Win95 "Welcome to Windows" logon. */
const Dialog = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px;
  --label-width: 136px;
`;

const Main = styled.div`
  display: flex;
  flex: 1 1 280px;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
`;

const Prompt = styled.p`
  margin: 0 0 4px;
`;

const Buttons = styled.div`
  display: flex;
  flex: 0 0 104px;
  flex-direction: column;
  gap: 8px;

  @media (max-width: 479px) {
    flex: 1 1 100%;
    flex-direction: row;
    justify-content: flex-end;
  }
`;

type LogonDialogProps = {
  label: string;
  prompt: ReactNode;
  onSubmit: (e: { preventDefault: () => void }) => void;
  pending?: boolean;
  /** Omitted when there is nothing to cancel to. */
  onCancel?: () => void;
  extraButtons?: ReactNode;
  children?: ReactNode;
};

export function LogonDialog({
  label,
  prompt,
  onSubmit,
  pending = false,
  onCancel,
  extraButtons,
  children,
}: LogonDialogProps) {
  return (
    <Dialog noValidate aria-label={label} onSubmit={onSubmit}>
      <Password1010
        variant="32x32_4"
        aria-hidden
        style={{ width: 48, height: 48, imageRendering: 'pixelated' }}
      />
      <Main>
        <Prompt>{prompt}</Prompt>
        {children}
      </Main>
      <Buttons>
        <Button type="submit" primary fullWidth disabled={pending}>
          OK
        </Button>
        {onCancel && (
          <Button type="button" fullWidth onClick={onCancel}>
            Cancel
          </Button>
        )}
        {extraButtons}
      </Buttons>
    </Dialog>
  );
}
