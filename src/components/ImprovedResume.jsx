import { useEffect, useRef, useState } from 'react';
import { cleanResume, fileNameFor, fillBlanks, listBlanks } from '../resume';
import { CARD, LEAF_CARD, PRIMARY } from '../styles';
import ErrorMessage from './ErrorMessage';
import ResumeSheet from './ResumeSheet';

/**
 * Creates an improved resume with onCreate, or shows a saved one.
 * onAnswersChange is called with everything written in the blanks. Children are shown above the resume.
 */
const ImprovedResume = ({
  saved,
  savedAnswers = {},
  onCreate,
  onAnswersChange,
  offerTitle = 'Want us to apply these improvements?',
  offerText = "We'll rewrite your resume using this feedback, and leave blanks where only you know the answer.",
  offerButton = 'Create improved resume',
  title = 'Your improved resume',
  fileSuffix,
  children,
}) => {
  const [resume, setResume] = useState(() => (saved ? cleanResume(saved) : null));
  const [answers, setAnswers] = useState(savedAnswers);
  const [isNew, setIsNew] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const headingRef = useRef(null);

  // Bring the new resume into view, and have screen readers announce it
  useEffect(() => {
    if (!isNew) return;
    headingRef.current.focus({ preventScroll: true });
    headingRef.current.scrollIntoView();
  }, [isNew]);

  const handleCreate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResume(cleanResume(await onCreate()));
      setIsNew(true);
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
      link.download = `${fileNameFor(filled, fileSuffix)}.docx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      console.error('Could not create the Word file:', err);
      setError("We couldn't create the Word file. Please try again.");
    }
  };

  const handlePdf = () => {
    // Browsers suggest the page title as the file name
    const pageTitle = document.title;
    document.title = fileNameFor(fillBlanks(resume, answers), fileSuffix);
    window.addEventListener('afterprint', () => (document.title = pageTitle), { once: true });
    window.print();
  };

  const handleAnswer = (key, value) => {
    const updated = { ...answers, [key]: value };
    setAnswers(updated);
    onAnswersChange?.(updated);
  };

  if (!resume) {
    return (
      <section className={`${LEAF_CARD} no-print bg-leaf-200 text-center`}>
        <h2 className="text-xl font-bold">{offerTitle}</h2>
        <p className="mt-2 mb-5">{offerText}</p>
        <button type="button" onClick={handleCreate} disabled={isLoading} className={PRIMARY}>
          {isLoading ? 'Writing your resume...' : offerButton}
        </button>
        <p role="status" className="mt-3 text-sm">
          {isLoading && 'This can take up to a minute when the site is busy.'}
        </p>
        <ErrorMessage>{error}</ErrorMessage>
      </section>
    );
  }

  const blanks = listBlanks(resume);
  const left = blanks.filter(({ key }) => !answers[key]?.trim()).length;

  return (
    <section>
      <div className="no-print mb-4">
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-6 text-2xl font-bold outline-none">
          {title}
        </h2>
        <p className="mt-2 text-moss">
          <strong>Check every line before you send it.</strong> AI can change a meaning or leave something out, so compare
          it with your original.
          {blanks.length > 0 && ' Fill in the yellow blanks here, or later in Word.'}
        </p>
        {children}
      </div>

      <ResumeSheet
        title={title}
        resume={resume}
        answers={answers}
        onAnswer={handleAnswer}
      />

      <div className={`${CARD} no-print mt-4 text-center`}>
        {blanks.length > 0 && (
          <p role="status" className={`mb-4 font-semibold ${left > 0 ? 'text-amber-800' : 'text-leaf-700'}`}>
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
        <p className="mt-3 text-sm text-moss">For a PDF, choose "Save as PDF" in the print window.</p>
        <ErrorMessage>{error}</ErrorMessage>
      </div>
    </section>
  );
};

export default ImprovedResume;
