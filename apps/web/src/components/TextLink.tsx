import styled from 'styled-components';

/** A button that looks like a Win95 hyperlink, for navigating inside the app. */
export const TextLink = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: ${({ theme }) => theme.anchor};
  font: inherit;
  text-decoration: underline;
`;
