import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from './api';

const DELAY_MS = 600;

/** Saves what the user writes in the blanks shortly after they stop typing, or when they leave the page. */
export function useSaveAnswers(path) {
  const [saveError, setSaveError] = useState(null);
  const waiting = useRef(null);

  const flush = useCallback(() => {
    if (!waiting.current) return;
    const { timer, answers } = waiting.current;
    clearTimeout(timer);
    waiting.current = null;
    request('PUT', path, answers)
      .then(() => setSaveError(null))
      .catch(() => setSaveError("We couldn't save what you wrote. Download your resume before leaving this page."));
  }, [path]);

  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  const save = (answers) => {
    clearTimeout(waiting.current?.timer);
    waiting.current = { answers, timer: setTimeout(flush, DELAY_MS) };
  };

  return { saveError, save };
}
