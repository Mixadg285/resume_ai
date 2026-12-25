import { useEffect, useRef, useState } from 'react';
import { feedbackToText, getBand } from '../feedback';
import { CARD, LEAF_CARD, PRIMARY, SECONDARY } from '../styles';
import ScoreRing from './ScoreRing';

const COPY_LABELS = { idle: 'Copy feedback', copied: 'Copied', failed: "Couldn't copy" };

const Results = ({ feedback, onReset, isNew = false }) => {
  const { score, summary, strengths, improvements } = feedback;
  const { label, color } = getBand(score);
  const headingRef = useRef(null);
  const [copyState, setCopyState] = useState('idle');

  // Bring new results into view, and have screen readers announce them
  useEffect(() => {
    if (!isNew) return;
    headingRef.current.focus({ preventScroll: true });
    headingRef.current.closest('section').scrollIntoView();
  }, [isNew]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(feedbackToText(feedback));
      setCopyState('copied');
    } catch (err) {
      console.error('Could not copy:', err);
      setCopyState('failed');
    }
  };

  return (
    <section aria-labelledby="results-heading" className="no-print h-full scroll-mt-6 space-y-4">
      <div className={`${LEAF_CARD} bg-white flex flex-col sm:flex-row items-center gap-5 sm:gap-8 text-center sm:text-left`}>
        <ScoreRing score={score} />
        <div>
          <h2 id="results-heading" ref={headingRef} tabIndex={-1} className={`text-xl font-bold outline-none ${color}`}>
            <span className="sr-only">Resume score: {score} out of 100. </span>
            {label}
          </h2>
          <p className="mt-2 text-moss leading-relaxed">{summary}</p>
        </div>
      </div>

      {strengths.length > 0 && (
        <div className={CARD}>
          <h3 className="text-lg font-semibold mb-4">Strengths</h3>
          <ul className="space-y-3 text-moss">
            {strengths.map((item, i) => (
              <li key={i} className="flex gap-3">
                <Marker className="bg-leaf-200 text-leaf-700">✓</Marker>
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* On wide screens, these stay in view next to the resume */}
      <div className="space-y-4 lg:sticky lg:top-24">
        {improvements.length > 0 && (
          <div className={CARD}>
            <h3 className="text-lg font-semibold">Areas for improvement</h3>
            <p className="mb-4 text-sm text-moss">Most important first</p>
            <ol className="space-y-3 text-moss">
              {improvements.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <Marker className="bg-marker">{i + 1}</Marker>
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" onClick={handleCopy} className={`${SECONDARY} flex-1`}>
            <span aria-live="polite">{COPY_LABELS[copyState]}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className={`${PRIMARY} flex-1`}
          >
            Review another resume
          </button>
        </div>
      </div>
    </section>
  );
};

const Marker = ({ className, children }) => (
  <span
    aria-hidden="true"
    className={`size-6 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold ${className}`}
  >
    {children}
  </span>
);

export default Results;
