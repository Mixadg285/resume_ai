import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { request } from '../api';
import { describeJob, statusChanges } from '../applications';
import ErrorMessage from '../components/ErrorMessage';
import ImprovedResume from '../components/ImprovedResume';
import MatchResult from '../components/MatchResult';
import Page from '../components/Page';
import SideBySide from '../components/SideBySide';
import StatusSelect from '../components/StatusSelect';
import { CARD, DANGER, INPUT, LABEL, PRIMARY, TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';
import { useSaveAnswers } from '../useSaveAnswers';

const Application = () => {
  const { id } = useParams();
  const { data, error } = useLoaded(`/api/applications/${id}`);

  if (!data) {
    return (
      <Page key="loading" title="Application">
        {error ? <ErrorMessage>{error}</ErrorMessage> : <p role="status">Loading your application...</p>}
        <BackLink />
      </Page>
    );
  }
  return <Loaded key={id} application={data.application} />;
};

const Loaded = ({ application }) => {
  const { id, resumeId, resumeName, jobAd, match, tailored, answers } = application;
  const path = `/api/applications/${id}`;
  const navigate = useNavigate();
  const [details, setDetails] = useState(application);
  const [addedTerms, setAddedTerms] = useState(tailored?.addedTerms ?? []);
  const [deleteError, setDeleteError] = useState(null);
  const { saveError, save } = useSaveAnswers(`${path}/answers`);

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${describeJob(details)}" and its tailored resume? This can't be undone.`)) return;
    try {
      await request('DELETE', path);
      navigate('/applications', { replace: true });
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const hasResume = match && (tailored || resumeId);
  const tracking = (
    <>
      <Details path={path} details={details} onSaved={setDetails} />

      {jobAd && (
        <details className={`${CARD} no-print mt-4`}>
          <summary className="cursor-pointer font-semibold">Job ad</summary>
          <p className="mt-4 whitespace-pre-line break-words text-moss">{jobAd}</p>
        </details>
      )}
    </>
  );

  return (
    <Page title={describeJob(details)}>
      {hasResume ? (
        <SideBySide
          feedback={<MatchResult match={match} />}
          resume={
            <>
              <ImprovedResume
                saved={tailored?.resume}
                savedAnswers={answers}
                onCreate={async () => {
                  const result = await request('POST', `${path}/tailor`);
                  setAddedTerms(result.tailored.addedTerms);
                  return result.tailored.resume;
                }}
                onAnswersChange={save}
                offerTitle="Want a resume tailored to this job?"
                offerText="We'll bring your most relevant experience forward, using only what's in your resume and what you've added to its blanks."
                offerButton="Create tailored resume"
                title="Your tailored resume"
                fileSuffix={details.company}
              >
                {addedTerms.length > 0 && (
                  <p className="mt-3 bg-marker px-4 py-3">
                    <strong>Check these words:</strong> {addedTerms.join(', ')}. They're in the job ad but not in your resume, so
                    remove them in Word unless they're true for you.
                  </p>
                )}
              </ImprovedResume>
              <ErrorMessage>{saveError}</ErrorMessage>
            </>
          }
        >
          {tracking}
        </SideBySide>
      ) : (
        <div className="max-w-4xl space-y-6">
          {match && <MatchResult match={match} />}
          {tracking}
        </div>
      )}

      <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          {resumeId && (
            <Link to={`/resumes/${resumeId}`} className={`${TEXT_LINK} block break-words`}>
              Based on {resumeName}
            </Link>
          )}
          <BackLink />
        </div>
        <button type="button" onClick={handleDelete} className={DANGER}>
          Delete application
        </button>
      </div>
      <ErrorMessage>{deleteError}</ErrorMessage>
    </Page>
  );
};

const FIELDS = ['role', 'company', 'status', 'appliedOn', 'notes'];

const Details = ({ path, details, onSaved }) => {
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((name) => [name, details[name]])));
  const [state, setState] = useState({ message: '', error: null });

  const change = (changes) => {
    setForm((current) => ({ ...current, ...changes }));
    setState({ message: 'You have unsaved changes.', error: null });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setState({ message: 'Saving...', error: null });
    try {
      await request('PATCH', path, form);
      onSaved((current) => ({ ...current, ...form }));
      setState({ message: 'Saved.', error: null });
    } catch (err) {
      setState({ message: '', error: err.message });
    }
  };

  const input = (name, label, props) => (
    <div>
      <label htmlFor={name} className={LABEL}>
        {label}
      </label>
      <input
        id={name}
        value={form[name] ?? ''}
        onChange={(event) => change({ [name]: event.target.value })}
        className={INPUT}
        {...props}
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className={`${CARD} no-print space-y-4`}>
      <h2 className="text-xl font-bold">Track this application</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:max-xl:grid-cols-1">
        {input('role', 'Role', { required: true, maxLength: 200 })}
        {input('company', 'Company', { maxLength: 200 })}
        <div>
          <label htmlFor="status" className={LABEL}>
            Status
          </label>
          <StatusSelect id="status" value={form.status} onChange={(status) => change(statusChanges(form, status))} />
        </div>
        {input('appliedOn', 'Applied on', {
          type: 'date',
          onChange: (event) => change({ appliedOn: event.target.value || null }),
        })}
      </div>
      <div>
        <label htmlFor="notes" className={LABEL}>
          Notes
        </label>
        <textarea
          id="notes"
          rows={3}
          maxLength={5000}
          value={form.notes}
          onChange={(event) => change({ notes: event.target.value })}
          className={INPUT}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={PRIMARY}>
          Save
        </button>
        <p role="status" className="text-moss">
          {state.message}
        </p>
      </div>
      <ErrorMessage>{state.error}</ErrorMessage>
    </form>
  );
};

const BackLink = () => (
  <Link to="/applications" className={`${TEXT_LINK} inline-block`}>
    Back to applications
  </Link>
);

export default Application;
