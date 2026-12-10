import { Link, useNavigate } from "react-router-dom";
import "./navbar.css";
import brandLogo from "../assets/brand-logo.svg";
import { useAuth } from "../hooks/useAuth";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-left">
        <img
          src={brandLogo}
          alt="RepoSphere"
          className="logo"
          style={{ width: 50, height: 60 }}
        />
        <span className="brand">RepoSphere</span>
      </Link>

      <div className="nav-right">
        <Link to="/new">New Repo</Link>
        <Link to="/issues">Issues</Link>
        <Link to={user?.username ? `/${user.username}` : "/profile"}>
          Profile
        </Link>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            style={{
              background: "transparent",
              border: "1px solid #30363d",
              color: "#e6edf3",
              borderRadius: 6,
              padding: "4px 10px",
              cursor: "pointer",
            }}
          >
            Sign out
          </button>
        ) : null}
      </div>
    </nav>
  );
};

export default Navbar;
