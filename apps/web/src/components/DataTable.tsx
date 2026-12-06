import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../ui/cx';
import styles from './DataTable.module.css';

/** The Win95 table with a couple of column helpers shared by the lists. */

export function Cell({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cx(styles.cell, className)} {...props} />;
}

/** A right-aligned number, digits lined up. */
export function Num({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cx(styles.cell, styles.num, className)} {...props} />;
}

/** Buttons at the end of a row. */
export function ActionCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td className={cx(styles.cell, styles.action, className)} {...props} />
  );
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cx(styles.row, className)} {...props} />;
}

export function DataTable({
  columns,
  children,
}: {
  columns: { label: ReactNode; numeric?: boolean; hidden?: boolean }[];
  children: ReactNode;
}) {
  return (
    <div className={styles.scroll}>
      <div className={styles.frame}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.row}>
              {columns.map((column, i) => (
                <th
                  key={i}
                  className={styles.head}
                  style={column.numeric ? { textAlign: 'right' } : undefined}
                >
                  <div>
                    {column.hidden ? (
                      <span className="visually-hidden">{column.label}</span>
                    ) : (
                      column.label
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={styles.body}>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
