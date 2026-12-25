import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { postResume } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import ImprovedResume from '../components/ImprovedResume';
import LoadingResults from '../components/LoadingResults';
import Results from '../components/Results';
import UploadBox from '../components/UploadBox';
import { cleanFeedback } from '../feedback';
import { useSession } from '../session';
import { TEXT_LINK } from '../styles';
import { usePageTitle } from '../usePageTitle';

const MAX_FILE_MB = 5;

// The server checks too. Checking here avoids using up one of the visitor's daily uploads.
function getFileError(file) {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Please choose a PDF or DOCX file.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Please choose a file smaller than ${MAX_FILE_MB} MB.`;
  if (file.size === 0) return 'This file is empty. Please choose another one.';
  return null;
}

const Home = () => {
  const navigate = useNavigate();
  const { user, isPending, signIn, privacyNote } = useSession();
  const topRef = useRef(null);
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);
  usePageTitle();

  const handleSelect = async (selected) => {
    const fileError = getFileError(selected);
    setFile(selected);
    setFeedback(null);
    setError(fileError);
    if (fileError) return;

    setIsUploading(true);
    try {
      const data = await postResume('/api/review', selected);
      // Signed-in visitors get an ID, because the review was saved
      if (data.id) navigate(`/resumes/${data.id}`);
      else setFeedback(cleanFeedback(data.feedback));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setFeedback(null);
    topRef.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <div className="no-print bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-10 text-center">
        <h1
          ref={topRef}
          tabIndex={-1}
          className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4 tracking-tight outline-none"
        >
          Let's make your resume shine.
        </h1>
        <p className="text-lg text-slate-600 leading-relaxed max-w-lg mx-auto mb-8">
          Upload your current draft, and we'll provide gentle, actionable feedback to help you stand out.
        </p>

        <UploadBox fileName={file?.name} isUploading={isUploading} onSelect={handleSelect} />

        <ErrorMessage>{error}</ErrorMessage>

        <div className="mt-6 space-y-2 text-left text-sm text-slate-600 leading-relaxed">
          {!isPending && privacyNote && (
            <p>
              <strong className="text-slate-800">Your privacy:</strong> {privacyNote}{' '}
              {user
                ? "Your review and your resume's text are saved to your account until you delete them. We don't keep the file."
                : "We don't save it."}
            </p>
          )}
          <p>
            <strong className="text-slate-800">Please note:</strong> AI feedback can be wrong, so check it before
            changing your resume.
          </p>
        </div>
      </div>

      {isUploading && <LoadingResults />}
      {feedback && (
        <>
          <Results feedback={feedback} onReset={handleReset} isNew />
          {feedback.improvements.length > 0 && (
            <ImprovedResume
              onCreate={async () => {
                const improvements = JSON.stringify(feedback.improvements);
                return (await postResume('/api/improve', file, { improvements })).resume;
              }}
            />
          )}
          {!user && signIn.length > 0 && (
            <p className="no-print mt-6 text-center text-slate-700">
              Want to keep your reviews?{' '}
              <Link to="/sign-in" className={TEXT_LINK}>
                Sign in
              </Link>{' '}
              before your next one, and we'll save it for you.
            </p>
          )}
        </>
      )}
    </>
  );
};

export default Home;
