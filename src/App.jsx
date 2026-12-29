import { Outlet, Route, Routes } from 'react-router';
import Footer from './components/Footer';
import Header from './components/Header';
import RequireUser from './components/RequireUser';
import SessionProvider from './components/SessionProvider';
import UpButton from './components/UpButton';
import Account from './pages/Account';
import Application from './pages/Application';
import Applications from './pages/Applications';
import Dashboard from './pages/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import NewApplication from './pages/NewApplication';
import NotFound from './pages/NotFound';
import Privacy from './pages/Privacy';
import ResetPassword from './pages/ResetPassword';
import SavedResume from './pages/SavedResume';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import { WIDE } from './styles';

const NarrowPage = () => (
  <div className="w-full max-w-4xl print:max-w-none mx-auto px-4 pt-8 sm:pt-14 pb-20 print:p-0">
    <Outlet />
  </div>
);

const WidePage = () => (
  <div className={`${WIDE} print:max-w-none pt-8 sm:pt-14 pb-20 print:p-0`}>
    <Outlet />
  </div>
);

const App = () => (
  <SessionProvider>
    <div className="min-h-screen flex flex-col bg-leaf-50 print:bg-white font-sans text-ink">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route element={<NarrowPage />}>
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/sign-up" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
            <Route path="/applications" element={<RequireUser><Applications /></RequireUser>} />
            <Route path="/applications/new" element={<RequireUser><NewApplication /></RequireUser>} />
            <Route path="/account" element={<RequireUser><Account /></RequireUser>} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<WidePage />}>
            <Route path="/resumes/:id" element={<RequireUser><SavedResume /></RequireUser>} />
            <Route path="/applications/:id" element={<RequireUser><Application /></RequireUser>} />
          </Route>
        </Routes>
      </main>
      <UpButton />
      <Footer />
    </div>
  </SessionProvider>
);

export default App;
