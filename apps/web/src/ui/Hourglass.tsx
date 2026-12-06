import hourglass from '../assets/hourglass.gif';

/** The animated Win95 hourglass. Decorative: label the busy area instead. */
export function Hourglass({ size = 30 }: { size?: number }) {
  return (
    <img
      src={hourglass}
      alt=""
      width={size}
      height={size}
      style={{ display: 'inline-block' }}
    />
  );
}
