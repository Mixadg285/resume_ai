import { Link, NavLink } from 'react-router';
import { useSession } from '../session';

const LINK =
  'rounded px-1 py-2 font-medium hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
const navClass = ({ isActive }) => `${LINK} ${isActive ? 'text-indigo-700' : 'text-slate-700'}`;

const Header = () => {
  const { user, isPending, signIn } = useSession();
  return (
    <header className="no-print bg-white border-b border-slate-200">
      <div className="max-w-4xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-x-6">
        <Link to="/" className={`${LINK} font-bold text-slate-900`}>
          AI Resume Checker
        </Link>
        {!isPending && signIn.length > 0 && (
          <nav aria-label="Main" className="flex items-center gap-5">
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
              <NavLink to="/sign-in" className={navClass}>
                Sign in
              </NavLink>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
