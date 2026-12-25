import { Link } from 'react-router';
import { WIDE } from '../styles';
import Logo from './Logo';

const LINK =
  'rounded py-2 underline underline-offset-4 hover:text-leaf-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

const Footer = () => (
  <footer className="no-print bg-ink text-white">
    <div className={`${WIDE} py-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-3`}>
      <p className="flex items-center gap-3">
        <Logo className="text-[#2f8f52]" />
        Made by Mixadg285
      </p>
      <nav aria-label="Footer" className="flex gap-7">
        <Link to="/#faq" className={LINK}>
          FAQ
        </Link>
        <Link to="/privacy" className={LINK}>
          Privacy
        </Link>
        <a href="https://github.com/Mixadg285/resume_ai" className={LINK}>
          View the code
        </a>
      </nav>
    </div>
  </footer>
);

export default Footer;
