import { useState } from 'react';
import { Link } from 'react-router';
import { request } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import { formatDate, getBand } from '../feedback';
import { CARD, LIST, PRIMARY, TAG, TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';

const Dashboard = () => {
  const { data, error, setData } = useLoaded('/api/resumes');
  const [deleteError, setDeleteError] = useState(null);

  const handleDelete = async ({ id, fileName }) => {
    if (!window.confirm(`Delete "${fileName}" and its review? Applications that used it keep their match and tailored resume. This can't be undone.`)) return;
    setDeleteError(null);
    try {
      await request('DELETE', `/api/resumes/${id}`);
      setData(({ resumes }) => ({ resumes: resumes.filter((resume) => resume.id !== id) }));
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  return (
    <Page title="My resumes">
      {!data && !error && <p role="status">Loading your resumes...</p>}
      <ErrorMessage>{error ?? deleteError}</ErrorMessage>

      {data?.resumes.length === 0 && (
        <div className={`${CARD} text-center`}>
          <p className="mb-6 text-moss">Nothing here yet. Resumes you check while signed in are saved here.</p>
          <Link to="/" className={`${PRIMARY} inline-block`}>
            Check a resume
          </Link>
        </div>
      )}

      {data?.resumes.length > 0 && (
        <>
          <ul className={LIST}>
            {data.resumes.map((resume) => (
              <li key={resume.id} className="flex items-center gap-4 sm:gap-6 p-5 sm:px-8">
                <p className={`w-12 shrink-0 text-center text-3xl font-bold ${getBand(resume.score).color}`}>
                  <span className="sr-only">Score: </span>
                  {resume.score}
                </p>
                <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0">
                    <Link to={`/resumes/${resume.id}`} className={`${TEXT_LINK} break-words`}>
                      {resume.fileName}
                    </Link>
                    <p className="mt-1 text-sm text-moss">Checked {formatDate(resume.createdAt)}</p>
                  </div>
                  {resume.isImproved && <span className={TAG}>Improved version</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(resume)}
                  aria-label={`Delete ${resume.fileName}`}
                  className="rounded px-2 py-2 text-sm font-medium text-red-800 hover:underline focus-visible:outline-2 focus-visible:outline-red-800"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <Link to="/" className={`${PRIMARY} mt-6 inline-block`}>
            Check another resume
          </Link>
        </>
      )}
    </Page>
  );
};

export default Dashboard;
