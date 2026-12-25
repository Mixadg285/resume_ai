import { Navigate } from 'react-router';
import { useSession } from '../session';

const RequireUser = ({ children }) => {
  const { user, isPending } = useSession();
  if (isPending) return <p role="status">Loading...</p>;
  return user ? children : <Navigate to="/sign-in" replace />;
};

export default RequireUser;
