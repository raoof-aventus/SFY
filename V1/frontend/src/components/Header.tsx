import { Mail } from 'lucide-react';
import { StoredUserSession } from '../utils/userSession';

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
      | 'privacy'
      | 'terms'
      | 'returns'
  ) => void;
  userSession?: StoredUserSession | null;
  onLogout?: () => void;
};

const Header = ({ onNavigate, userSession, onLogout }: HeaderProps) => {
  return (
    <div className="bg-[#1a4d3a] text-white py-5 px-4 sm:px-6" style={{paddingLeft: '6.5rem', paddingRight: '6.5rem' }}>
      <div className="max-9xl mx-auto flex flex-col gap-3 text-center text-xs sm:text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <Mail size={16} />
          <span>info@StoriesForu.com</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:gap-8">
          {onNavigate ? (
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
          )}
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
              onClick={() => onLogout?.()}
              className="hover:text-gray-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#f5c454] rounded-md px-1"
            >
              LOGOUT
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
