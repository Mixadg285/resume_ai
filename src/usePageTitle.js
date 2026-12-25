import { useEffect } from 'react';

const SITE = 'Resuleaf';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE}: a better resume, without the made-up parts`;
  }, [title]);
}
