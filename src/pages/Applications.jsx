import { useState } from 'react';
import { Link } from 'react-router';
import { request } from '../api';
import { describeJob, STATUSES, statusChanges } from '../applications';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import StatusSelect from '../components/StatusSelect';
import { formatDate, formatDay } from '../feedback';
import { CARD, FOCUS, LIST, PRIMARY, TAG, TEXT_LINK } from '../styles';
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
        <p className={`${CARD} text-moss`}>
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
                  className={`border px-3 py-1.5 text-sm font-semibold transition motion-safe:active:scale-95 ${FOCUS} ${
                    filter === key
                      ? 'border-leaf-700 bg-leaf-700 text-white'
                      : 'border-edge bg-white hover:bg-leaf-200'
                  }`}
                >
                  {label} ({total})
                </button>
              ),
            )}
          </div>
          {shown.length === 0 && <p className="text-moss">No applications with this status.</p>}
          <ul className={LIST}>
            {shown.map((application) => {
              const { id, status, appliedOn, createdAt, requirements, isTailored } = application;
              const name = describeJob(application);
              return (
                <li
                  key={id}
                  className="grid items-center gap-x-6 gap-y-3 p-5 sm:px-8 sm:grid-cols-[1fr_9rem] md:grid-cols-[1fr_9rem_9rem]"
                >
                  <div className="min-w-0">
                    <Link to={`/applications/${id}`} className={`${TEXT_LINK} break-words`}>
                      {name}
                    </Link>
                    <p className="mt-1 text-sm text-moss">
                      {appliedOn ? `Applied ${formatDay(appliedOn)}` : `Added ${formatDate(createdAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:max-md:row-start-2 md:flex-col md:items-start">
                    {requirements && (
                      <p>
                        {requirements.met} of {requirements.total} requirements
                      </p>
                    )}
                    {isTailored && <span className={TAG}>Tailored resume</span>}
                  </div>
                  <StatusSelect
                    aria-label={`Status of ${name}`}
                    value={status}
                    onChange={(value) => handleStatus(application, value)}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Page>
  );
};

export default Applications;
