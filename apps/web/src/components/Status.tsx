import type { CSSProperties, ReactNode } from 'react';
import styles from './Status.module.css';

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export const TONE_COLOR: Record<Tone, string> = {
  ok: '#008000',
  warn: '#808000',
  danger: '#c00000',
  neutral: '#808080',
};

/** Win95 had no badges: a small coloured square and a label will do. */
export function Status({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={styles.led}
      style={{ '--tone': TONE_COLOR[tone] } as CSSProperties}
    >
      {children}
    </span>
  );
}
