const LEAF = 'M58 6H38A32 32 0 0 0 6 38V58H26A32 32 0 0 0 58 26Z';

/** A leaf that is also a sheet of paper, with one line highlighted. */
const Logo = ({ className = 'text-leaf-700' }) => (
  <svg aria-hidden="true" viewBox="0 0 64 64" className={`size-8 shrink-0 transition-transform duration-300 motion-safe:group-hover:-rotate-12 ${className}`}>
    <path d={LEAF} fill="currentColor" />
    <path d="M28 23H47M17 44H36" className="stroke-white" strokeWidth="5" />
    <path d="M17 33.5H47" className="stroke-marker" strokeWidth="8" />
  </svg>
);

export default Logo;
