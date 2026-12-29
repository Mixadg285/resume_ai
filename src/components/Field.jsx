import { useId } from 'react';
import { INPUT, LABEL } from '../styles';

/** A labelled text box. Other props go to the input. */
const Field = ({ label, hint, ...props }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input id={id} aria-describedby={hint && `${id}-hint`} required className={INPUT} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-moss">
          {hint}
        </p>
      )}
    </div>
  );
};

export const PasswordField = (props) => (
  <Field type="password" minLength={8} maxLength={128} hint="At least 8 characters." autoComplete="new-password" {...props} />
);

export default Field;
