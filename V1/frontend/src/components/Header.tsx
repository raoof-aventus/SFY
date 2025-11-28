import { Mail } from 'lucide-react';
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
    <div
      className="bg-[#133a27] text-white py-2 px-4 sm:px-6 transition-colors dark:bg-slate-900 dark:text-slate-100"
      style={{ paddingLeft: '3.5rem', paddingRight: '3.5rem' }}
    >
      <div className="max-9xl mx-auto flex flex-col gap-3 text-center text-xs sm:text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <div className="flex items-center justify-center gap-2 sm:justify-start" style={{ fontFamily: "Kanit, sans-serif",fontWeight: 600 }}>
          <Mail size={16} />
          <span>info@storiesforu.com</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:gap-8">
          {BLOG_FEATURE_ENABLED &&
            (onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate('blogs')}
                className="hover:text-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454] rounded-md px-1"
              >
                BLOGS
              </button>
            ) : (
              <a href="#blogs" className="hover:text-gray-300 transition-colors">
                BLOGS
              </a>
            ))}
          {onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hover:text-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454] rounded-md px-1"
            >
              SUPPORT
            </button>
          ) : (
            <a href="#support" className="hover:text-gray-300 transition-colors">
              SUPPORT
            </a>
          )}
          {onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate('faqs')}
              className="hover:text-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454] rounded-md px-1"
            >
              FAQS
            </button>
          ) : (
            <a href="#faqs" className="hover:text-gray-300 transition-colors">
              FAQS
            </a>
          )}
          {userSession ? (
            <button
              type="button"
              onClick={handleNavigateProfile}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#133a27] shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454]"
              aria-label="Open your profile dashboard"
            >
              {accountInitial}
            </button>
          ) : onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454] rounded-md px-1"
            >
              LOGIN
            </button>
          ) : (
            <a href="#login" className="hover:text-gray-300 transition-colors">
              LOGIN
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default Header;
