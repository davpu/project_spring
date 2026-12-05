import type { ReactNode } from 'react';
import styled from 'styled-components';

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export const TONE_COLOR: Record<Tone, string> = {
  ok: '#008000',
  warn: '#808000',
  danger: '#c00000',
  neutral: '#808080',
};

const Led = styled.span<{ $tone: Tone }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;

  &::before {
    content: '';
    width: 10px;
    height: 10px;
    border: 1px solid #000;
    background: ${({ $tone }) => TONE_COLOR[$tone]};
  }
`;

/** Win95 had no badges: a small coloured square and a label will do. */
export function Status({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return <Led $tone={tone}>{children}</Led>;
}
