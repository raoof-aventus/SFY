import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Bookmark, ChevronDown, LogOut, Menu, Package2, UserRound, X } from 'lucide-react';
import logo from '../assets/logo.png';
import { StoredUserSession } from '../utils/userSession';

type DashboardSection = 'profile' | 'orders' | 'saved';
type DashboardEntry = 'dashboard' | 'dashboard-orders' | 'dashboard-profile' | 'dashboard-saved';

type NavbarPage =
  | 'home'
  | 'about'
  | 'contact'
  | 'design'
  | 'design-book'
  | 'blogs'
  | 'faqs'
  | 'login'
  | 'admin-login'
  | 'admin-dashboard'
  | DashboardEntry
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'occasion-birthday'
  | 'occasion-anniversary'
  | 'occasion-wedding';

type NavbarProps = {
  activePage: NavbarPage;
  onNavigate: (page: NavbarPage) => void;
  onRequireLogin?: (destination: 'design-book') => void;
  userSession?: StoredUserSession | null;
  onLogout?: () => void;
};

const linkBase =
  'text-[#1a4d3a] font-semibold hover:text-[#2d6b4e] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] rounded-md px-1';

const Navbar = ({ activePage, onNavigate, onRequireLogin, userSession, onLogout }: NavbarProps) => {
  const [openMenu, setOpenMenu] = useState<'occasions' | 'recipients' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const isOccasionActive = ['occasion-birthday', 'occasion-anniversary', 'occasion-wedding'].includes(activePage);

  // ✅ Detect scroll (desktop)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const handleClick = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [profileMenuOpen]);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [activePage]);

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

  const accountLabel = userSession?.name?.trim() || userSession?.mobile_no || 'My Account';

  const dashboardRouteMap: Record<DashboardSection, DashboardEntry> = {
    profile: 'dashboard-profile',
    orders: 'dashboard-orders',
    saved: 'dashboard-saved',
  };

  const handleDashboardNavigate = (section: DashboardSection) => {
    onNavigate(dashboardRouteMap[section]);
    setProfileMenuOpen(false);
  };

  const handleMobileDashboardNavigate = (section: DashboardSection) => {
    onNavigate(dashboardRouteMap[section]);
    setMobileOpen(false);
  };

  const handleLogoutClick = () => {
    setProfileMenuOpen(false);
    onLogout?.();
  };

  const handleMobileLogout = () => {
    setMobileOpen(false);
    onLogout?.();
  };

  return (
    <nav
      className={`z-50 w-full border-b border-gray-200 transition-all duration-300 ${
        isScrolled ? 'md:fixed md:top-0 md:left-0 md:right-0 md:bg-[#f5f1e8]/95 md:backdrop-blur-md md:shadow-lg' : 'relative bg-[#f5f1e8]'
      }`}
    >
      <div className="py-4 px-4 sm:px-6 max-w-7xl mx-auto flex items-center justify-between gap-8">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left"
            aria-label="Stories For You Home"
          >
            <img src={logo} alt="Stories For You" className="h-12 w-auto" />
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md border border-[#d7e3db] p-2 text-[#1a4d3a] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
          onClick={() =>
            setMobileOpen((prev) => {
              const next = !prev;
              if (!next) setOpenMenu(null);
              return next;
            })
          }
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-2 lg:gap-2">
          <button type="button" onClick={() => onNavigate('home')} className={`${linkBase} ${activePage === 'home' ? 'text-[#0f2a20]' : ''}`}>
            HOME
          </button>
          <button type="button" onClick={() => onNavigate('about')} className={`${linkBase} ${activePage === 'about' ? 'text-[#0f2a20]' : ''}`}>
            ABOUT
          </button>
          <button type="button" onClick={() => onNavigate('blogs')} className={`${linkBase} ${activePage === 'blogs' ? 'text-[#0f2a20]' : ''}`}>
            BLOGS
          </button>

          {/* Occasions Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('occasions')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              className={`${linkBase} inline-flex items-center gap-1 ${
                openMenu === 'occasions' || isOccasionActive ? 'text-[#0f2a20]' : ''
              }`}
            >
              OCCASIONS
              <ChevronDown size={16} />
            </button>
            {openMenu === 'occasions' && (
              <div className="absolute left-0 mt-0 w-36 rounded-xl bg-white shadow-xl border border-[#d7e3db] py-3 z-50">
                {[
                  { label: 'Birthday', page: 'occasion-birthday' as const },
                  { label: 'Anniversary', page: 'occasion-anniversary' as const },
                  { label: 'Wedding', page: 'occasion-wedding' as const },
                ].map(({ label, page }) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => {
                      onNavigate(page);
                      setOpenMenu(null);
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recipients Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('recipients')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              className={`${linkBase} inline-flex items-center gap-1 ${openMenu === 'recipients' ? 'text-[#0f2a20]' : ''}`}
            >
              RECIPIENTS
              <ChevronDown size={16} />
            </button>
            {openMenu === 'recipients' && (
              <div className="absolute left-0 mt-0 w-36 rounded-xl bg-white shadow-xl border border-[#d7e3db] py-3 z-50">
                {['Father', 'Mother', 'Children', 'Friends', 'Grandparents', 'For Her', 'For Him'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onRequireLogin?.('design-book');
                      setOpenMenu(null);
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={() => onNavigate('contact')} className={`${linkBase} ${activePage === 'contact' ? 'text-[#0f2a20]' : ''}`}>
            CONTACT
          </button>

          {/* CTAs */}
          <button
            type="button"
            onClick={() => onNavigate('design-book')}
            className={`bg-[#2d3b35] text-white px-3 py-2 rounded-full font-semibold transition-colors flex items-center gap-1 ${
              activePage === 'design-book' ? 'ring-2 ring-offset-2 ring-[#1a4d3a]' : 'hover:bg-[#1a4d3a]'
            }`}
          >
            Design Your Book
            <ArrowRight size={18} />
          </button>

          <button
            className="bg-[#1a4d3a] text-white px-3 py-2 rounded-full font-semibold hover:bg-[#2d6b4e] transition-colors flex items-center gap-1"
            onClick={() => onNavigate('design')}
            type="button"
          >
            Design Your Album
            <ArrowRight size={18} />
          </button>

          {userSession ? (
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-3 rounded-full border border-[#d7e3db] bg-white px-4 py-2 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1a4d3a] text-sm font-semibold uppercase text-white">
                  {accountInitial}
                </span>
                <div className="text-left">
                  <p className="text-xs uppercase tracking-wide text-[#6a6f89]">Account</p>
                  <p className="text-sm font-semibold text-[#1a4d3a] max-w-[140px] truncate">{accountLabel}</p>
                </div>
                <ChevronDown size={16} className="text-[#1a4d3a]" />
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-[#e2e7e4] bg-white py-2 shadow-xl z-50">
                  <button
                    type="button"
                    onClick={() => handleDashboardNavigate('profile')}
                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-left text-[#1a4d3a] hover:bg-[#f5f1e8]"
                  >
                    <UserRound size={18} />
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDashboardNavigate('orders')}
                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-left text-[#1a4d3a] hover:bg-[#f5f1e8]"
                  >
                    <Package2 size={18} />
                    Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDashboardNavigate('saved')}
                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-left text-[#1a4d3a] hover:bg-[#f5f1e8]"
                  >
                    <Bookmark size={18} />
                    Saved Projects
                  </button>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="flex w-full items-center gap-3 px-4 py-2 text-sm text-left text-[#b9382d] hover:bg-[#fef2f2]"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="rounded-full border border-[#d7e3db] px-5 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Login
            </button>
          )}
        </div>
      </div>

      {/* ✅ Mobile Menu (Visible & Scrollable) */}
      {mobileOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-[#f5f1e8] border-t border-[#d7e3db] pt-4 pb-6 space-y-3 text-sm shadow-lg z-40">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20]"
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('about');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20]"
          >
            About Us
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('design-book');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20]"
          >
            Design Your Book
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('design');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20]"
          >
            Design Your Album
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('contact');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20]"
          >
            Contact
          </button>

          {userSession ? (
            <div className="mt-4 border-t border-[#d7e3db] pt-4 space-y-2">
              <p className="px-4 text-xs uppercase tracking-wide text-[#6a6f89]">Account</p>
              <p className="px-4 text-sm font-semibold text-[#1a4d3a]">{accountLabel}</p>
              <button
                type="button"
                onClick={() => handleMobileDashboardNavigate('profile')}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8]"
              >
                <UserRound size={18} />
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => handleMobileDashboardNavigate('orders')}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8]"
              >
                <Package2 size={18} />
                Orders
              </button>
              <button
                type="button"
                onClick={() => handleMobileDashboardNavigate('saved')}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8]"
              >
                <Bookmark size={18} />
                Saved Projects
              </button>
              <button
                type="button"
                onClick={handleMobileLogout}
                className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-[#b9382d] hover:bg-[#fef2f2]"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onNavigate('login');
                setMobileOpen(false);
              }}
              className="mt-2 block w-full rounded-full bg-[#1a4d3a] px-4 py-3 text-center font-semibold text-white"
            >
              Login / Signup
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
