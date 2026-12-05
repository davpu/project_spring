import styled from 'styled-components';

/** Small layout primitives shared by the Spring views. */

export const Muted = styled.span`
  color: ${({ theme }) => theme.materialTextDisabled};
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const Actions = styled(Row)`
  justify-content: flex-end;
  margin-top: 16px;
`;

export const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const Centered = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px;
`;
