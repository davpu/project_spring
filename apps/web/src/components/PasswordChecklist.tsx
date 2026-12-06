import { PASSWORD_RULES } from '@org/shared';
import { cx } from '../ui/cx';
import styles from './PasswordChecklist.module.css';

export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className={styles.list} aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.id} className={cx(styles.rule, met && styles.met)}>
            {rule.label}
            <span className="visually-hidden">{met ? ' (met)' : ''}</span>
          </li>
        );
      })}
    </ul>
  );
}
