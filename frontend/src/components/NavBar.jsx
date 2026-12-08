import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="brand-badge">SP</span>
        <span>SwiftParcel</span>
      </Link>
      <div className="navbar-links">
        {!token ? (
          <Link to="/" className={linkClass('/')}>
            Login
          </Link>
        ) : (
          <>
            {role === 'customer' && (
              <>
                <Link to="/book" className={linkClass('/book')}>
                  Book Parcel
                </Link>
                <Link to="/my-parcels" className={linkClass('/my-parcels')}>
                  My Parcels
                </Link>
              </>
            )}
            {role === 'agent' && (
              <Link to="/agent" className={linkClass('/agent')}>
                Agent Dashboard
              </Link>
            )}
            {role === 'admin' && (
              <Link to="/admin" className={linkClass('/admin')}>
                Admin Control
              </Link>
            )}
            <span className="navbar-user">
              {customer?.name || 'User'} · {role}
            </span>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
