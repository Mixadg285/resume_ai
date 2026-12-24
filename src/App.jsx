import { useEffect, useRef, useState } from 'react';
import LoadingResults from './components/LoadingResults';
import Results from './components/Results';
import UploadBox from './components/UploadBox';
import { cleanFeedback } from './feedback';

const DEFAULT_ERROR = "We couldn't review your resume. Please try again.";
const MAX_FILE_MB = 5;

// The server checks too. Checking here avoids using up one of the visitor's daily uploads.
function getFileError(file) {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Please choose a PDF or DOCX file.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Please choose a file smaller than ${MAX_FILE_MB} MB.`;
  if (file.size === 0) return 'This file is empty. Please choose another one.';
  return null;
}

const App = () => {
  const topRef = useRef(null);
  const [fileName, setFileName] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);
  const [privacyNote, setPrivacyNote] = useState('');

  useEffect(() => {
    fetch('/api/config')
      .then((response) => response.json())
      .then((config) => setPrivacyNote(config.privacyNote))
      .catch((err) => console.error('Could not load settings:', err));
  }, []);

  const handleSelect = async (file) => {
    const fileError = getFileError(file);
    setFileName(file.name);
    setFeedback(null);
    setError(fileError);
    if (fileError) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();

      if (data.success) {
        setFeedback(cleanFeedback(data.feedback));
      } else {
        setError(data.error || DEFAULT_ERROR);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(DEFAULT_ERROR);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFileName(null);
    setFeedback(null);
    topRef.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:py-16 font-sans text-slate-800">
      <main className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-10 text-center">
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

          <UploadBox fileName={fileName} isUploading={isUploading} onSelect={handleSelect} />

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-800">
              {error}
            </p>
          )}

          <div className="mt-6 space-y-2 text-left text-sm text-slate-600 leading-relaxed">
            {privacyNote && (
              <p>
                <strong className="text-slate-800">Your privacy:</strong> {privacyNote}
              </p>
            )}
            <p>
              <strong className="text-slate-800">Please note:</strong> AI feedback can be wrong, so check it before
              changing your resume.
            </p>
          </div>
        </div>

        {isUploading && <LoadingResults />}
        {feedback && <Results feedback={feedback} onReset={handleReset} />}
      </main>
    </div>
  );
};

export default App;
