export const STATUSES = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

/** Today's date where the visitor is, as YYYY-MM-DD. */
export function today() {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** What to change when the status does. The first time it moves past "saved", the applied date is filled in. */
export const statusChanges = ({ appliedOn }, status) => ({
  status,
  ...(status !== 'saved' && !appliedOn && { appliedOn: today() }),
});

export const describeJob = ({ role, company }) => (company ? `${role} at ${company}` : role);
