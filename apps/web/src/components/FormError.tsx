import type { ReactNode } from 'react';
import styled from 'styled-components';

const Alert = styled.p`
  margin: 0;
  color: #c00;
`;

/** A form-level error, such as a wrong password or a server failure. */
export function FormError({ children }: { children: ReactNode }) {
  return children ? <Alert role="alert">{children}</Alert> : null;
}
