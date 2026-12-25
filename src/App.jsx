import { Link, Route, Routes } from 'react-router';
import Header from './components/Header';
import RequireUser from './components/RequireUser';
import SessionProvider from './components/SessionProvider';
import Account from './pages/Account';
import Application from './pages/Application';
import Applications from './pages/Applications';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import NewApplication from './pages/NewApplication';
import NotFound from './pages/NotFound';
import Privacy from './pages/Privacy';
import SavedResume from './pages/SavedResume';
import SignIn from './pages/SignIn';
import { TEXT_LINK } from './styles';

const App = () => (
  <SessionProvider>
    <div className="min-h-screen flex flex-col bg-slate-50 print:bg-white font-sans text-slate-800">
      <Header />
      <main className="w-full max-w-2xl print:max-w-none mx-auto flex-1 px-4 print:p-0 py-6 sm:py-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
          <Route path="/resumes/:id" element={<RequireUser><SavedResume /></RequireUser>} />
          <Route path="/applications" element={<RequireUser><Applications /></RequireUser>} />
          <Route path="/applications/new" element={<RequireUser><NewApplication /></RequireUser>} />
          <Route path="/applications/:id" element={<RequireUser><Application /></RequireUser>} />
          <Route path="/account" element={<RequireUser><Account /></RequireUser>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="no-print py-6 text-center text-sm">
        <Link to="/privacy" className={TEXT_LINK}>
          Privacy
        </Link>
      </footer>
    </div>
  </SessionProvider>
);

export default App;
