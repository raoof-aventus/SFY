// import { Mail } from 'lucide-react';
import { StoredUserSession } from '../utils/userSession';

const BLOG_FEATURE_ENABLED = false;

type HeaderProps = {
  onNavigate?: (
    page:
      | 'home'
      | 'about'
      | 'contact'
      | 'design'
      | 'blogs'
      | 'faqs'
      | 'login'
      | 'dashboard'
      | 'dashboard-profile'
      | 'dashboard-orders'
      | 'dashboard-saved'
      | 'privacy'
      | 'terms'
      | 'returns'
  ) => void;
  userSession?: StoredUserSession | null;
};

const Header = ({ onNavigate, userSession }: HeaderProps) => {
  const accountInitial = (() => {
    const name = userSession?.name?.trim();
    if (name) {
      return name.charAt(0).toUpperCase();
    }
    const mobile = userSession?.mobile_no?.trim();
    if (mobile) {
      return mobile.slice(-2).toUpperCase();
    }
    return 'U';
  })();

  const handleNavigateProfile = () => {
    onNavigate?.('dashboard-profile');
  };

  return (
   <div className="header-top d-block bg-dark text-white py-2">
  <div className="container">
    <div className="header-top-wrapper d-flex justify-content-between align-items-center">

      {/* LEFT SECTION — EMAIL */}
      <div className="header-top-left">
        <div className="header-top-contact">
          <ul className="list-unstyled mb-0 d-flex align-items-center">
            <li className="me-3">
              <a href="mailto:info@storiesforu.com" className="text-white text-decoration-none">
                <i className="far fa-envelope-open me-1"></i>
                info@storiesforu.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* RIGHT SECTION — LINKS */}
      <div className="header-top-right">
        <div className="header-top-settings">
          <ul className="nav align-items-center justify-content-end">

            {/* BLOGS */}
            {BLOG_FEATURE_ENABLED &&
              (onNavigate ? (
                <li className="nav-item">
                  <button
                    type="button"
                    onClick={() => onNavigate('blogs')}
                    className="nav-link text-white p-0 ms-3"
                  >
                    Blogs
                  </button>
                </li>
              ) : (
                <li className="nav-item">
                  <a href="#blogs" className="nav-link text-white p-0 ms-3">Blogs</a>
                </li>
              ))}

            {/* SUPPORT */}
            <li className="nav-item"style={{fontFamily: "'Kanit', sans-serif",
  fontSize: "14px",}}>
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="nav-link text-white p-0 "
                >
                  Support
                </button>
              ) : (
                <a href="#support" className="nav-link text-white p-0 ">Support</a>
              )}
            </li>

            {/* FAQS */}
            <li className="nav-item"style={{fontFamily: "'Kanit', sans-serif",
  fontSize: "14px",}}>
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate('faqs')}
                  className="nav-link text-white p-0 "
                >
                  Faqs
                </button>
              ) : (
                <a href="#faqs" className="nav-link text-white p-0 ">Faqs</a>
              )}
            </li>

            {/* LOGIN / PROFILE */}
            <li className="nav-item"style={{fontFamily: "'Kanit', sans-serif",
  fontSize: "14px",}}>
              {userSession ? (
                <button
                  type="button"
                  onClick={handleNavigateProfile}
                  className="btn btn-light rounded-circle fw-bold text-dark "
                  style={{
                    width: '35px',
                    height: '35px',
                    background: '#fff',
                    borderRadius: '50%',
                    color: '#000',
                  }}
                >
                  {accountInitial}
                </button>
              ) : onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="nav-link text-white p-0 "
                >
                  Login
                </button>
              ) : (
                <a href="#login" className="nav-link text-white p-0 ">Login</a>
              )}
            </li>

          </ul>
        </div>
      </div>

    </div>
  </div>
</div>

  );
};

export default Header;
