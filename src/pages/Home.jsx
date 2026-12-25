import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { postResume } from '../api';
import ErrorMessage from '../components/ErrorMessage';
import ExampleResume from '../components/ExampleResume';
import { HomeSections } from '../components/HomeSections';
import ImprovedResume from '../components/ImprovedResume';
import LoadingResults from '../components/LoadingResults';
import Results from '../components/Results';
import SideBySide from '../components/SideBySide';
import UploadBox from '../components/UploadBox';
import { cleanFeedback } from '../feedback';
import { useSession } from '../session';
import { TEXT_LINK, WIDE } from '../styles';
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
      <div className="no-print bg-leaf-200">
        <div className={`${WIDE} grid lg:grid-cols-2 items-center gap-12 lg:gap-[5vw] pt-8 pb-16 sm:pb-20`}>
          <div className="min-w-0">
            <h1
              ref={topRef}
              tabIndex={-1}
              className="text-[2.6rem] sm:text-6xl lg:text-[5.2vw] min-[120rem]:text-[6.25rem] font-extrabold leading-none tracking-tighter outline-none"
            >
              A better resume, without the made-up parts.
            </h1>
            <p className="mt-6 mb-7 max-w-[46ch] text-xl 2xl:text-2xl leading-normal">
              Get clear feedback and a stronger version of your resume. Where a fact is missing, we leave a blank for
              you to fill in.
            </p>

            <UploadBox fileName={file?.name} isUploading={isUploading} onSelect={handleSelect} />
            <ErrorMessage>{error}</ErrorMessage>

            {!isPending && privacyNote && (
              <p className="mt-4">
                {!user && "Free, and you don't need an account. "}
                {privacyNote}{' '}
                {user
                  ? "Your review and your resume's text are saved to your account until you delete them. We never keep the file."
                  : "We don't save it."}
              </p>
            )}
            <p className="mt-2">AI feedback can be wrong, so check it before changing your resume.</p>
          </div>
          {isUploading ? <LoadingResults /> : <ExampleResume />}
        </div>
      </div>

      {feedback && (
        <div className={`${WIDE} print:max-w-none print:p-0 pt-8 pb-20`}>
          <SideBySide
            feedback={<Results feedback={feedback} onReset={handleReset} isNew />}
            resume={
              feedback.improvements.length > 0 && (
                <ImprovedResume
                  onCreate={async () => {
                    const improvements = JSON.stringify(feedback.improvements);
                    return (await postResume('/api/improve', file, { improvements })).resume;
                  }}
                />
              )
            }
          />
          {!user && signIn.length > 0 && (
            <p className="no-print mt-6 text-center text-moss">
              Want to keep your reviews?{' '}
              <Link to="/sign-in" className={TEXT_LINK}>
                Sign in
              </Link>{' '}
              before your next one, and we'll save it for you.
            </p>
          )}
        </div>
      )}

      {!isPending && (
        <HomeSections isSignedIn={Boolean(user)} hasAccounts={signIn.length > 0} privacyNote={privacyNote} />
      )}
    </>
  );
};

export default Home;
