import { CARD } from '../styles';
import Page from './Page';

/** A narrow page with one form, for signing in and similar. */
const AuthPage = ({ title, children, footer }) => (
  <div className="max-w-md mx-auto">
    <Page title={title}>
      <div className={CARD}>{children}</div>
      {footer && <p className="mt-6 text-center">{footer}</p>}
    </Page>
  </div>
);

export default AuthPage;
