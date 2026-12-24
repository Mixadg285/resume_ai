import { useEffect, useRef, useState } from 'react';
import { postResume } from '../api';
import { cleanResume, fileNameFor, fillBlanks, listBlanks } from '../resume';
import ResumeSheet from './ResumeSheet';

const PRIMARY =
  'bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-500 disabled:cursor-wait text-white font-medium py-3 px-6 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

const ImprovedResume = ({ file, improvements }) => {
  const [resume, setResume] = useState(null);
  const [answers, setAnswers] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const headingRef = useRef(null);

  // Bring the new resume into view, and have screen readers announce it
  useEffect(() => {
    if (!resume) return;
    headingRef.current.focus({ preventScroll: true });
    headingRef.current.scrollIntoView();
  }, [resume]);

  const handleCreate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await postResume('/api/improve', file, { improvements: JSON.stringify(improvements) });
      setResume(cleanResume(data.resume));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleWord = async () => {
    setError(null);
    try {
      // Loaded only when needed, because it is large
      const { createDocx } = await import('../docx');
      const filled = fillBlanks(resume, answers);
      const url = URL.createObjectURL(await createDocx(filled));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileNameFor(filled)}.docx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      console.error('Could not create the Word file:', err);
      setError("We couldn't create the Word file. Please try again.");
    }
  };

  const handlePdf = () => {
    // Browsers suggest the page title as the file name
    const { title } = document;
    document.title = fileNameFor(fillBlanks(resume, answers));
    window.addEventListener('afterprint', () => (document.title = title), { once: true });
    window.print();
  };

  const errorMessage = error && (
    <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-red-800">
      {error}
    </p>
  );

  if (!resume) {
    return (
      <section className="no-print mt-4 bg-indigo-50 rounded-2xl border border-indigo-200 p-5 sm:p-8 text-center">
        <h2 className="text-xl font-bold text-slate-900">Want us to apply these improvements?</h2>
        <p className="mt-2 mb-5 text-slate-700">
          We'll rewrite your resume using this feedback, and leave blanks where only you know the answer.
        </p>
        <button type="button" onClick={handleCreate} disabled={isLoading} className={PRIMARY}>
          {isLoading ? 'Writing your resume...' : 'Create improved resume'}
        </button>
        <p role="status" className="mt-3 text-sm text-slate-600">
          {isLoading && 'This can take up to a minute when the site is busy.'}
        </p>
        {errorMessage}
      </section>
    );
  }

  const blanks = listBlanks(resume);
  const left = blanks.filter(({ key }) => !answers[key]?.trim()).length;

  return (
    <section className="mt-8 print:mt-0">
      <div className="no-print mb-4">
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-4 text-2xl font-bold text-slate-900 outline-none">
          Your improved resume
        </h2>
        <p className="mt-2 text-slate-700">
          <strong>Check every line before you send it.</strong> AI can change a meaning or leave something out, so compare
          it with your original.
          {blanks.length > 0 && ' Fill in the yellow blanks here, or later in Word.'}
        </p>
      </div>

      <ResumeSheet
        resume={resume}
        answers={answers}
        onAnswer={(key, value) => setAnswers((current) => ({ ...current, [key]: value }))}
      />

      <div className="no-print mt-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-5 text-center">
        {blanks.length > 0 && (
          <p role="status" className={`mb-4 font-medium ${left > 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
            {left > 0
              ? `${left} of ${blanks.length} blanks left. They'll show as "[write here]" in your download.`
              : 'All blanks are filled in.'}
          </p>
        )}
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <button type="button" onClick={handleWord} className={PRIMARY}>
            Download Word
          </button>
          <button type="button" onClick={handlePdf} className={PRIMARY}>
            Save as PDF
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600">For a PDF, choose "Save as PDF" in the print window.</p>
        {errorMessage}
      </div>
    </section>
  );
};

export default ImprovedResume;
