// Each icon is drawn in the text colour, with one highlighted part like the logo
const ICONS = {
  upload: ['M14 3H6v18h12V7ZM14 3v4h4', 'M12 17v-6M9.5 13.2 12 10.7l2.5 2.5'],
  rewrite: ['M4 20l1-4.5L16.5 4 20 7.5 8.5 19ZM14 6.5l3.5 3.5', 'M13 20h7'],
  fill: ['M4 5h16M4 19h9', 'M4 12h10M17 17l2 2 3-4'],
  wording: ['M4 5h16M4 19h10', 'M4 12h16'],
  structure: ['M4 4h16v16H4ZM10 9v11', 'M4 9h16'],
  results: ['M4 20h16M7 20v-6M12 20v-9', 'M17 20V5'],
  grammar: ['M3 17 7.5 6 12 17M4.7 13h5.6', 'M13.5 15l3 3L22 11'],
  up: ['M12 20V5M5.5 11.5 12 5l6.5 6.5'],
};

const Icon = ({ name, className = 'size-6' }) => {
  const [main, highlight] = ICONS[name];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={main} stroke="currentColor" />
      {highlight && <path d={highlight} className="stroke-marker" />}
    </svg>
  );
};

export default Icon;
