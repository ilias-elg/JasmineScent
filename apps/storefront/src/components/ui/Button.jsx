import { Link } from 'react-router';
import { magnetic } from '../../lib/effects.js';

const BASE =
  'fx-button label inline-flex min-h-12 items-center justify-center gap-3 rounded-xs px-8 disabled:cursor-not-allowed disabled:opacity-75';

const VARIANTS = {
  solid: 'bg-charcoal text-ivory',
  outline: 'border border-charcoal text-charcoal',
  light: 'border border-ivory/70 text-ivory',
  rose: 'bg-blush text-charcoal',
};

/** A link when given `to`, otherwise a button. */
export function Button({ to, variant = 'solid', className = '', type = 'button', ...props }) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`;
  if (to) return <Link to={to} className={classes} {...magnetic} {...props} />;
  return <button type={type} className={classes} {...magnetic} {...props} />;
}
