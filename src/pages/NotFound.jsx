import { Link } from 'react-router';
import Page from '../components/Page';
import { TEXT_LINK } from '../styles';

const NotFound = () => (
  <Page title="Page not found">
    <Link to="/" className={TEXT_LINK}>
      Go to the home page
    </Link>
  </Page>
);

export default NotFound;
