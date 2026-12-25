import { useEffect, useRef, useState } from 'react';

/** Holds back the highlighter animation (see index.css) on the blanks inside until they are scrolled to. */
const DrawWhenSeen = (props) => {
  const ref = useRef(null);
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsSeen(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -25% 0px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} data-unseen={isSeen ? undefined : ''} {...props} />;
};

export default DrawWhenSeen;
