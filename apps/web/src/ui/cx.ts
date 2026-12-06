/** Joins the class names that are set, e.g. `cx(styles.button, primary && styles.primary)`. */
export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');
