/** A text box in place of a missing fact. It turns from yellow to green once something is written. */
const Blank = ({ label, placeholder, value, onChange, className = '' }) => (
  <>
    <input
      type="text"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={`Write here: ${label}`}
      size={Math.max(value.length || placeholder.length, 6)}
      className={`highlight print:hidden max-w-full field-sizing-content px-1 text-ink placeholder:text-ink focus:outline-2 focus:outline-ink ${
        value.trim() ? 'is-filled' : ''
      } ${className}`}
    />
    <span className="hidden print:inline">{value.trim() || placeholder}</span>
  </>
);

export default Blank;
