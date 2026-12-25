import { STATUSES } from '../applications';
import { INPUT } from '../styles';

const StatusSelect = ({ value, onChange, ...props }) => (
  <select {...props} value={value} onChange={(event) => onChange(event.target.value)} className={INPUT}>
    {Object.entries(STATUSES).map(([status, label]) => (
      <option key={status} value={status}>
        {label}
      </option>
    ))}
  </select>
);

export default StatusSelect;
