import { Link, useNavigate, useParams } from 'react-router';
import { request } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import ImprovedResume from '../components/ImprovedResume';
import Page from '../components/Page';
import Results from '../components/Results';
import SideBySide from '../components/SideBySide';
import { cleanFeedback, formatDate } from '../feedback';
import { SECONDARY, TEXT_LINK } from '../styles';
import { useLoaded } from '../useLoaded';
import { useSaveAnswers } from '../useSaveAnswers';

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
  const { saveError, save } = useSaveAnswers(`/api/resumes/${id}/answers`);

  return (
    <Page title={fileName}>
      <p className="no-print -mt-4 mb-6 text-moss">Checked on {formatDate(createdAt)}</p>
      <SideBySide
        feedback={<Results feedback={feedback} onReset={() => navigate('/')} />}
        resume={
          <>
            {feedback.improvements.length > 0 && (improved || canImprove) && (
              <ImprovedResume
                saved={improved}
                savedAnswers={answers}
                onCreate={async () => (await request('POST', `/api/resumes/${id}/improve`)).resume}
                onAnswersChange={save}
              />
            )}
            <ErrorMessage>{saveError}</ErrorMessage>
            {canImprove && (
              <p className="no-print mt-6 text-center">
                <Link to={`/applications/new?resume=${id}`} className={`${SECONDARY} inline-block`}>
                  Match this resume to a job
                </Link>
              </p>
            )}
          </>
        }
      />
      <BackLink />
    </Page>
  );
};

const BackLink = () => (
  <p className="no-print mt-8">
    <Link to="/dashboard" className={TEXT_LINK}>
      Back to my resumes
    </Link>
  </p>
);

export default SavedResume;
