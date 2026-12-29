import { Link, NavLink } from 'react-router';
import { scrollToTop } from '../scroll';
import { useSession } from '../session';
import { FOCUS, WIDE } from '../styles';
import Logo from './Logo';

const LINK = `rounded py-2 ${FOCUS}`;
const navClass = ({ isActive }) =>
  `${LINK} font-semibold underline-offset-4 decoration-2 hover:underline ${isActive ? 'underline' : ''}`;

// Parts of the homepage, for people who are new here
const SECTIONS = [
  ['how-it-works', 'How it works'],
  ['what-we-improve', 'What we improve'],
  ['faq', 'FAQ'],
];

const Header = () => {
  const { user, isPending, signIn } = useSession();
  return (
    <header className="no-print sticky top-0 z-20 border-b border-leaf-700/50 bg-leaf-200">
      <div className={`${WIDE} py-1.5 sm:py-3 flex flex-wrap items-center gap-x-7`}>
        <Link to="/" onClick={scrollToTop} className={`${LINK} group mr-auto flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight`}>
          <Logo />
          Resuleaf
        </Link>
        {!isPending && !user && (
          <nav aria-label="Homepage" className="order-last md:order-none w-full md:w-auto flex gap-5 lg:gap-7">
            {SECTIONS.map(([id, label]) => (
              <Link key={id} to={`/#${id}`} className={navClass({})}>
                {label}
              </Link>
            ))}
          </nav>
        )}
        {!isPending && signIn.length > 0 && (
          <nav aria-label="Account" className="flex items-center gap-5">
            {user ? (
              <>
                <NavLink to="/dashboard" className={navClass}>
                  My resumes
                </NavLink>
                <NavLink to="/applications" className={navClass}>
                  Applications
                </NavLink>
                <NavLink to="/account" className={navClass}>
                  Account
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/sign-in" className={navClass}>
                  Sign in
                </NavLink>
                <Link
                  to="/sign-up"
                  className={`bg-leaf-700 px-4 py-2 font-semibold text-white rounded-tl-xl rounded-br-xl hover:bg-leaf-800 motion-safe:active:scale-95 transition ${FOCUS}`}
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
