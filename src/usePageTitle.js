import { useEffect } from 'react';

const SITE = 'AI Resume Checker';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;
  }, [title]);
}
