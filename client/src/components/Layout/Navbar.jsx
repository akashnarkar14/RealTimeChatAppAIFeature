import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import './Layout.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar glass">
      <div className="navbar-content">
        <motion.div
          className="navbar-brand"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="logo-icon"><p>AN</p></div>
          <h1 className="gradient-text">ChatFlow</h1>
        </motion.div>

        <motion.div
          className="navbar-user"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="user-info-nav">
            <img
              src={user?.avatar}
              alt={user?.username}
              className="user-avatar-small"
            />
            <span className="username">{user?.username}</span>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary btn-sm">
            Logout
          </button>
        </motion.div>
      </div>
    </nav>
  );
};

export default Navbar;
