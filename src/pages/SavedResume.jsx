import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { request } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import ImprovedResume from '../components/ImprovedResume';
import Page from '../components/Page';
import Results from '../components/Results';
import { cleanFeedback, formatDate } from '../feedback';
import { TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';

const SAVE_DELAY_MS = 600;

const SavedResume = () => {
  const { id } = useParams();
  const { data, error } = useLoaded(`/api/resumes/${id}`);

  if (!data) {
    return (
      <Page key="loading" title="Your review">
        {error ? <ErrorMessage>{error}</ErrorMessage> : <p role="status">Loading your review...</p>}
        <BackLink />
      </Page>
    );
  }
  return <Loaded key={id} resume={data.resume} />;
};

const Loaded = ({ resume }) => {
  const { id, fileName, createdAt, improved, answers, canImprove } = resume;
  const navigate = useNavigate();
  const feedback = cleanFeedback(resume.feedback);
  const { saveError, save } = useSaveAnswers(id);

  return (
    <Page title={fileName}>
      <p className="no-print -mt-4 mb-6 text-slate-600">Checked on {formatDate(createdAt)}</p>
      <Results feedback={feedback} onReset={() => navigate('/')} />
      {feedback.improvements.length > 0 && (improved || canImprove) && (
        <ImprovedResume
          saved={improved}
          savedAnswers={answers}
          onCreate={async () => (await request('POST', `/api/resumes/${id}/improve`)).resume}
          onAnswersChange={save}
        />
      )}
      <ErrorMessage>{saveError}</ErrorMessage>
      <BackLink />
    </Page>
  );
};

/** Saves what the user writes in the blanks shortly after they stop typing, or when they leave the page. */
function useSaveAnswers(id) {
  const [saveError, setSaveError] = useState(null);
  const waiting = useRef(null);

  const flush = useCallback(() => {
    if (!waiting.current) return;
    const { timer, answers } = waiting.current;
    clearTimeout(timer);
    waiting.current = null;
    request('PUT', `/api/resumes/${id}/answers`, answers)
      .then(() => setSaveError(null))
      .catch(() => setSaveError("We couldn't save what you wrote. Download your resume before leaving this page."));
  }, [id]);

  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  const save = (answers) => {
    clearTimeout(waiting.current?.timer);
    waiting.current = { answers, timer: setTimeout(flush, SAVE_DELAY_MS) };
  };

  return { saveError, save };
}

const BackLink = () => (
  <p className="no-print mt-8">
    <Link to="/dashboard" className={TEXT_LINK}>
      Back to my resumes
    </Link>
  </p>
);

export default SavedResume;
