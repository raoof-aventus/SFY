import { Mail, Moon, Sun } from 'lucide-react';
import { StoredUserSession } from '../utils/userSession';
import { useTheme } from '../context/ThemeContext';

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

  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <div
      className="bg-[#1a4d3a] text-white py-5 px-4 sm:px-6 transition-colors dark:bg-slate-900 dark:text-slate-100"
      style={{ paddingLeft: '6.5rem', paddingRight: '6.5rem' }}
    >
      <div className="max-9xl mx-auto flex flex-col gap-3 text-center text-xs sm:text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <Mail size={16} />
          <span>info@StoriesForu.com</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:gap-8">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white focus-visible:ring-offset-[#1a4d3a] dark:text-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:focus-visible:ring-slate-200 dark:focus-visible:ring-offset-slate-900"
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
            <span className="hidden sm:inline">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
            <span className="sm:hidden">{isDarkMode ? 'Light' : 'Dark'}</span>
          </button>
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#1a4d3a] shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454]"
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
