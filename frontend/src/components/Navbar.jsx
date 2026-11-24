import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import LoginModal from "./LoginModal";
import { api } from "../lib/api";

function Navbar() {
  const [showLogin, setShowLogin] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .getCurrentAdmin()
      .then((result) => active && setAdmin(result.admin))
      .catch(() => active && setAdmin(null));
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSuccess = (adminData) => {
    setAdmin(adminData);
    setShowLogin(false);
    navigate("/admin");
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await api.logout();
      setAdmin(null);
      navigate("/");
    } catch (error) {
      console.error(error);
      alert("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `inline-block border border-white rounded-[5px] px-[10px] py-[5px] text-[18px] font-semibold text-center transition-all duration-200 hover:shadow-[0_8px_15px_rgba(0,0,0,0.25)] active:shadow-none ${
      isActive
        ? "bg-white text-[#3212a5]"
        : "bg-transparent text-white hover:bg-[#1f0a6b]"
    }`;

  const actionBtn =
    "inline-block rounded-[5px] px-[10px] py-[5px] text-[18px] font-semibold transition-all duration-200 hover:shadow-[0_8px_15px_rgba(0,0,0,0.25)] active:shadow-none";

  return (
    <>
      <header>
        <nav className="bg-[#3212a5] py-[0.6em]">
          <div className="w-[90%] max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between">
            <div className="mb-4 md:mb-0">
              <Link
                to="/"
                className="text-white text-2xl font-bold font-display"
              >
                Patisserie Plain
              </Link>
            </div>

            <ul className="flex flex-wrap items-center justify-center gap-4">
              <li>
                <NavLink to="/" end className={navLinkClass}>
                  Home
                </NavLink>
              </li>
              <li>
                <NavLink to="/about" className={navLinkClass}>
                  About
                </NavLink>
              </li>
              <li>
                <NavLink to="/menu" className={navLinkClass}>
                  Menu
                </NavLink>
              </li>
              <li>
                <NavLink to="/contact" className={navLinkClass}>
                  Contact
                </NavLink>
              </li>

              {!admin ? (
                <li>
                  <button
                    type="button"
                    onClick={() => setShowLogin(true)}
                    className={`${actionBtn} bg-[#0becda] text-[#0f065e] hover:bg-[#3ad7f2]`}
                  >
                    Login
                  </button>
                </li>
              ) : (
                <>
                  <li>
                    <NavLink to="/admin" className={navLinkClass}>
                      Admin
                    </NavLink>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className={`${actionBtn} bg-white text-[#3212a5] hover:bg-[#f2f0ec]`}
                    >
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>
        </nav>
      </header>

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}
    </>
  );
}

export default Navbar;
