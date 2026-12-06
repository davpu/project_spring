import { useState } from 'react';
import { Button } from '../ui/Button';
import { TextField, type TextFieldProps } from './TextField';

export function PasswordField(
  props: Omit<TextFieldProps, 'type' | 'adornment'>,
) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      adornment={
        <Button
          type="button"
          style={{ minWidth: 64 }}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? 'Hide' : 'Show'}
        </Button>
      }
    />
  );
}
