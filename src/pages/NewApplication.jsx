import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { request } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import { formatDate } from '../feedback';
import { CARD, INPUT, LABEL, PRIMARY, SECONDARY, TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';

const MAX_AD_LENGTH = 8000;

const EXAMPLE_AD = `For example:

Junior Web Developer
Example Studio, Remote

What you'll do
- Build websites using React

What we're looking for
- Good knowledge of JavaScript`;

const NewApplication = () => {
  const { data, error } = useLoaded('/api/resumes');
  return (
    <Page title="Add an application">
      {!data && !error && <p role="status">Loading your resumes...</p>}
      <ErrorMessage>{error}</ErrorMessage>
      {data && (
        <>
          <MatchForm resumes={data.resumes} />
          <TrackForm />
        </>
      )}
    </Page>
  );
};

const MatchForm = ({ resumes }) => {
  const [params] = useSearchParams();
  const [resumeId, setResumeId] = useState(
    () => (resumes.find(({ id }) => id === params.get('resume')) ?? resumes[0])?.id,
  );
  const [jobAd, setJobAd] = useState('');
  const { isBusy, error, submit } = useAdd('/api/applications/match');
  const length = jobAd.trim().length;

  return (
    <section className={CARD}>
      <h2 className="text-lg font-semibold text-slate-900">Match a resume to a job ad</h2>
      {resumes.length === 0 ? (
        <p className="mt-2 text-slate-700">
          <Link to="/" className={TEXT_LINK}>
            Check a resume
          </Link>{' '}
          first, then come back to match it to a job.
        </p>
      ) : (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit({ resumeId, jobAd });
          }}
        >
          <div>
            <label htmlFor="resume" className={LABEL}>
              Resume
            </label>
            <select id="resume" value={resumeId} onChange={(event) => setResumeId(event.target.value)} className={INPUT}>
              {resumes.map(({ id, fileName, createdAt }) => (
                <option key={id} value={id}>
                  {fileName} ({formatDate(createdAt)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="job-ad" className={LABEL}>
              Job ad
            </label>
            <textarea
              id="job-ad"
              required
              minLength={100}
              rows={11}
              placeholder={EXAMPLE_AD}
              value={jobAd}
              onChange={(event) => setJobAd(event.target.value)}
              aria-describedby="job-ad-hint"
              className={`${INPUT} placeholder:text-slate-500`}
            />
            <p id="job-ad-hint" className={`mt-1 text-sm ${length > MAX_AD_LENGTH ? 'text-red-800' : 'text-slate-600'}`}>
              {length > MAX_AD_LENGTH
                ? `This is too long. Please remove ${(length - MAX_AD_LENGTH).toLocaleString()} characters.`
                : "Copy the text of the job posting, not the link. Include the job title, company, duties and requirements. It's sent to the AI with your resume's text."}
            </p>
          </div>
          <button type="submit" disabled={isBusy || length > MAX_AD_LENGTH} className={PRIMARY}>
            {isBusy ? 'Comparing...' : 'See how it matches'}
          </button>
          <p role="status" className="text-sm text-slate-600">
            {isBusy && 'This can take up to a minute when the site is busy.'}
          </p>
          <ErrorMessage>{error}</ErrorMessage>
        </form>
      )}
    </section>
  );
};

const TrackForm = () => {
  const { isBusy, error, submit } = useAdd('/api/applications');
  return (
    <section className={`${CARD} mt-4`}>
      <h2 className="text-lg font-semibold text-slate-900">Or just keep track of it</h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit(Object.fromEntries(new FormData(event.target)));
        }}
      >
        <div>
          <label htmlFor="role" className={LABEL}>
            Role
          </label>
          <input id="role" name="role" required maxLength={200} className={INPUT} />
        </div>
        <div>
          <label htmlFor="company" className={LABEL}>
            Company
          </label>
          <input id="company" name="company" required maxLength={200} className={INPUT} />
        </div>
        <button type="submit" disabled={isBusy} className={SECONDARY}>
          Add without matching
        </button>
        <ErrorMessage>{error}</ErrorMessage>
      </form>
    </section>
  );
};

/** Creates an application, then opens it. */
function useAdd(path) {
  const navigate = useNavigate();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (body) => {
    setIsBusy(true);
    setError(null);
    try {
      const { id } = await request('POST', path, body);
      navigate(`/applications/${id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setIsBusy(false);
    }
  };
  return { isBusy, error, submit };
}

export default NewApplication;
