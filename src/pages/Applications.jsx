import { useState } from 'react';
import { Link } from 'react-router';
import { request } from '../api';
import { describeJob, STATUSES, statusChanges } from '../applications';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import StatusSelect from '../components/StatusSelect';
import { formatDate, formatDay } from '../feedback';
import { CARD, PRIMARY, TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';

const Applications = () => {
  const { data, error, setData } = useLoaded('/api/applications');
  const [filter, setFilter] = useState('all');
  const [updateError, setUpdateError] = useState(null);

  const all = data?.applications ?? [];
  const shown = filter === 'all' ? all : all.filter(({ status }) => status === filter);
  const count = (status) => all.filter((application) => application.status === status).length;

  const handleStatus = async (application, status) => {
    const changes = statusChanges(application, status);
    setUpdateError(null);
    try {
      await request('PATCH', `/api/applications/${application.id}`, changes);
      setData(({ applications }) => ({
        applications: applications.map((item) => (item.id === application.id ? { ...item, ...changes } : item)),
      }));
    } catch (err) {
      setUpdateError(err.message);
    }
  };

  return (
    <Page title="Applications">
      {!data && !error && <p role="status">Loading your applications...</p>}
      <ErrorMessage>{error ?? updateError}</ErrorMessage>

      {data && (
        <Link to="/applications/new" className={`${PRIMARY} mb-6 inline-block`}>
          Add an application
        </Link>
      )}

      {data && all.length === 0 && (
        <p className={`${CARD} text-slate-700`}>
          Nothing here yet. Paste a job ad to see how your resume matches it, then keep track of how it goes.
        </p>
      )}

      {all.length > 0 && (
        <>
          <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
            {[['all', 'All', all.length], ...Object.entries(STATUSES).map(([key, label]) => [key, label, count(key)])].map(
              ([key, label, total]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    filter === key
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {label} ({total})
                </button>
              ),
            )}
          </div>
          {shown.length === 0 && <p className="text-slate-700">No applications with this status.</p>}
          <ul className="space-y-3">
            {shown.map((application) => (
              <li key={application.id} className={`${CARD} flex flex-col sm:flex-row sm:items-center gap-4`}>
                <div className="min-w-0 flex-1">
                  <Link to={`/applications/${application.id}`} className={`${TEXT_LINK} break-words`}>
                    {describeJob(application)}
                  </Link>
                  <p className="mt-1 text-sm text-slate-600">
                    {[
                      application.appliedOn
                        ? `Applied ${formatDay(application.appliedOn)}`
                        : `Added ${formatDate(application.createdAt)}`,
                      application.requirements &&
                        `${application.requirements.met} of ${application.requirements.total} requirements shown`,
                      application.isTailored && 'Tailored resume ready',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="sm:w-36">
                  <StatusSelect
                    aria-label={`Status of ${describeJob(application)}`}
                    value={application.status}
                    onChange={(status) => handleStatus(application, status)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
};

export default Applications;
