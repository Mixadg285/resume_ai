import { CARD } from '../styles';

const GROUPS = [
  { status: 'missing', title: 'Not in your resume', color: 'text-red-800' },
  { status: 'partly', title: 'Partly shown', color: 'text-amber-800' },
  { status: 'met', title: 'Shown', color: 'text-emerald-800' },
];

/** How a resume compares with a job ad. */
const MatchResult = ({ match: { requirements, keywords } }) => {
  const met = requirements.filter(({ status }) => status === 'met').length;
  return (
    <section aria-labelledby="match-heading" className={`${CARD} no-print mt-4`}>
      <h2 id="match-heading" className="text-xl font-bold text-slate-900">
        Your resume shows {met} of {requirements.length} requirements
      </h2>
      <p className="mt-2 text-slate-700">
        If you have something that's missing, add it to your resume and check it again. If you don't, leave it out.
      </p>

      {GROUPS.map(({ status, title, color }) => {
        const items = requirements.filter((item) => item.status === status);
        return (
          items.length > 0 && (
            <div key={status} className="mt-6">
              <h3 className={`mb-2 font-semibold ${color}`}>
                {title} ({items.length})
              </h3>
              <ul className="list-disc pl-5 space-y-2 text-slate-700">
                {items.map(({ requirement, evidence }, i) => (
                  <li key={i} className="break-words">
                    {requirement}
                    {evidence && <span className="block text-sm text-slate-600">Your resume says: "{evidence}"</span>}
                  </li>
                ))}
              </ul>
            </div>
          )
        );
      })}

      {keywords.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-semibold text-slate-900">Words from the ad to consider</h3>
          <p className="text-slate-700">
            {keywords.join(', ')}. Use them only where they describe something you've really done.
          </p>
        </div>
      )}
      <p className="mt-6 text-sm text-slate-600">
        AI can miss things or misjudge them. This shows what your resume says, not your chances of getting the job.
      </p>
    </section>
  );
};

export default MatchResult;
