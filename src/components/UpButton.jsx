import { useEffect, useState } from 'react';
import { scrollToTop } from '../scroll';
import { FOCUS } from '../styles';
import Icon from './Icon';

/** Appears after scrolling down. Goes last in the page, so that it stops above the footer. */
const UpButton = () => {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const update = () => setIsShown(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <div className="no-print sticky bottom-0 z-10 h-0 self-end">
      <button
        type="button"
        onClick={scrollToTop}
        inert={!isShown}
        aria-label="Back to top"
        className={`group absolute bottom-4 right-4 grid size-12 place-items-center rounded-tl-2xl rounded-br-2xl border-2 border-white bg-leaf-700 text-white hover:bg-leaf-800 motion-safe:active:scale-90 transition duration-300 ${FOCUS} ${
          isShown ? '' : 'opacity-0 motion-safe:translate-y-6'
        }`}
      >
        <Icon name="up" className="size-6 transition-transform duration-200 motion-safe:group-hover:-translate-y-1" />
      </button>
    </div>
  );
};

export default UpButton;
