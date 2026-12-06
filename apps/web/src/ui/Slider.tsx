import { Slider as BaseSlider } from '@base-ui/react/slider';
import styles from './Slider.module.css';

/** A Win95 trackbar for one number, usable with keys, mouse and touch. */
export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  className,
  'aria-label': ariaLabel,
}: {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  'aria-label': string;
}) {
  return (
    <BaseSlider.Root
      value={value}
      onValueChange={(next) => onValueChange(next as number)}
      min={min}
      max={max}
      step={step}
      className={className}
    >
      <BaseSlider.Control className={styles.control}>
        <BaseSlider.Track className={styles.track}>
          <BaseSlider.Thumb aria-label={ariaLabel} className={styles.thumb} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
