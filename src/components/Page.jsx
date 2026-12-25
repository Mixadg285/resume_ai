import { useEffect, useRef } from 'react';
import { usePageTitle } from '../usePageTitle';

/** A page with a heading, which gets focus so screen readers announce the new page. */
const Page = ({ title, children }) => {
  const headingRef = useRef(null);
  usePageTitle(title);

  useEffect(() => {
    headingRef.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="no-print mb-6 text-3xl font-bold text-slate-900 tracking-tight outline-none break-words"
      >
        {title}
      </h1>
      {children}
    </>
  );
};

export default Page;
