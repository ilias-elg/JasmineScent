import { Link } from 'react-router';

const BASE =
  'label inline-flex min-h-12 items-center justify-center gap-3 rounded-xs px-8 transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-45';

const VARIANTS = {
  solid: 'bg-charcoal text-ivory hover:bg-smoke',
  outline: 'border border-charcoal text-charcoal hover:bg-charcoal hover:text-ivory',
  light: 'border border-ivory/70 text-ivory hover:bg-ivory hover:text-charcoal',
};

/** A link when given `to`, otherwise a button. */
export function Button({ to, variant = 'solid', className = '', type = 'button', ...props }) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`;
  if (to) return <Link to={to} className={classes} {...props} />;
  return <button type={type} className={classes} {...props} />;
}
