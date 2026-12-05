import styled from 'styled-components';
import { Black } from './screen-styles';
import { Splash } from './Splash';

const Title = styled.h1`
  margin: 0;
  font-size: clamp(28px, 6vw, 56px);
  font-weight: bold;
`;

export function BootScreen({ stage }: { stage: 'starting' | 'splash' }) {
  if (stage === 'starting') {
    return (
      <Black role="status" style={{ placeItems: 'start', padding: 16 }}>
        Starting Spring 95...
      </Black>
    );
  }
  return (
    <Splash>
      <Title>Spring 95</Title>
    </Splash>
  );
}
