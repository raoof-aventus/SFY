import { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import lightModeLogo from '../assets/logo.png';
import darkModeLogo from '../assets/logo-light.png';
import { fetchOccasions } from '../api/occasions';
import { useTheme } from '../context/ThemeContext';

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
  | 'occasion';

type StaticNavbarPage = Exclude<NavbarPage, 'occasion'>;

type NavbarProps = {
  activePage: NavbarPage;
  onNavigate: (page: StaticNavbarPage) => void;
  onNavigatePath: (path: string) => void;
  onRequireLogin?: (destination: 'design-book') => void;
};

const linkBase =
  'text-[#1a4d3a] font-semibold hover:text-[#2d6b4e] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] focus-visible:ring-offset-[#f5f1e8] rounded-md px-1 dark:text-slate-200 dark:hover:text-white dark:focus-visible:ring-slate-200 dark:focus-visible:ring-offset-slate-900';

const defaultOccasionLinks = [
  { title: 'Birthday', slug: 'birthday' },
  { title: 'Anniversary', slug: 'anniversary' },
  { title: 'Wedding', slug: 'wedding' },
];

const Navbar = ({ activePage, onNavigate, onNavigatePath, onRequireLogin }: NavbarProps) => {
  const [openMenu, setOpenMenu] = useState<'occasions' | 'recipients' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [occasionLinks, setOccasionLinks] = useState(defaultOccasionLinks);
  const isOccasionActive = activePage === 'occasion';
  const { isDarkMode } = useTheme();
  const logoSrc = isDarkMode ? darkModeLogo : lightModeLogo;

  // ✅ Detect scroll (desktop)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let isActive = true;
    fetchOccasions()
      .then((records) => {
        if (!isActive || !records?.length) {
          return;
        }
        const unique = Array.from(
          new Map(
            records
              .filter((record) => record.slug && record.title)
              .map((record) => [record.slug, { title: record.title, slug: record.slug }])
          ).values()
        );
        if (unique.length) {
          setOccasionLinks(unique);
        }
      })
      .catch(() => {
        if (isActive) {
          setOccasionLinks(defaultOccasionLinks);
        }
      });
    return () => {
      isActive = false;
    };
  }, []);

  return (
    <nav
      className={`z-50 w-full border-b border-gray-200 transition-all duration-300 dark:border-slate-800 ${
        isScrolled
          ? 'md:fixed md:top-0 md:left-0 md:right-0 md:bg-[#f5f1e8]/95 md:backdrop-blur-md md:shadow-lg dark:md:bg-slate-900/85'
          : 'relative bg-[#f5f1e8] dark:bg-slate-900'
      }`}
    >
      <div className="py-4 px-4 sm:px-6 max-w-9xl mx-auto flex items-center justify-between gap-8" style={{ paddingLeft: "6.5rem", paddingRight: "6.5rem" }}>
        {/* Logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left"
            aria-label="Stories For You Home"
          >
            <img src={logoSrc} alt="Stories For You" className="h-16 w-auto" />
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md border border-[#d7e3db] p-2 text-[#1a4d3a] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] dark:border-slate-700 dark:text-slate-100 dark:focus-visible:ring-slate-200 dark:focus-visible:ring-offset-slate-900"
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
        <div className="hidden md:flex items-center gap-5 lg:gap-2">
          <button type="button" onClick={() => onNavigate('home')} className={`${linkBase} ${activePage === 'home' ? 'text-[#0f2a20]' : ''}`}>
            HOME
          </button>
          <button type="button" onClick={() => onNavigate('about')} className={`${linkBase} ${activePage === 'about' ? 'text-[#0f2a20]' : ''}`}>
            ABOUT US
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
              <div className="absolute left-0 mt-0 w-36 rounded-xl bg-white shadow-xl border border-[#d7e3db] py-3 z-50 dark:bg-slate-900 dark:border-slate-700 dark:shadow-slate-900/70">
                {occasionLinks.map(({ title, slug }) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      onNavigatePath(`/occasions/${slug}`);
                      setOpenMenu(null);
                      setMobileOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {title}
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
              <div className="absolute left-0 mt-0 w-36 rounded-xl bg-white shadow-xl border border-[#d7e3db] py-3 z-50 dark:bg-slate-900 dark:border-slate-700 dark:shadow-slate-900/70">
                {['Father', 'Mother', 'Children', 'Friends', 'Grandparents', 'For Her', 'For Him'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onRequireLogin?.('design-book');
                      setOpenMenu(null);
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-[#1a4d3a] hover:bg-[#f5f1e8] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={() => onNavigate('contact')} className={`${linkBase} ${activePage === 'contact' ? 'text-[#0f2a20]' : ''}`}>
            CONTACT US
          </button>

          {/* CTAs */}
          <button
            type="button"
            onClick={() => onNavigate('design-book')}
            className={`bg-[#2d3b35] text-white px-4 py-3 rounded-full font-semibold transition-colors flex items-center gap-1 ${
              activePage === 'design-book'
                ? 'ring-2 ring-offset-2 ring-[#1a4d3a] dark:ring-emerald-400 dark:ring-offset-slate-900'
                : 'hover:bg-[#1a4d3a] dark:hover:bg-emerald-500'
            }`}
          >
            Design Your Book
            <ArrowRight size={18} />
          </button>

          <button
            className="bg-[#2d3b35] text-white px-5 py-3 rounded-full font-semibold hover:bg-[#2d6b4e] transition-colors flex items-center gap-1 dark:bg-emerald-500 dark:text-slate-900 dark:hover:bg-emerald-400"
            onClick={() => onNavigate('design')}
            type="button"
          >
            Design Your Album
            <ArrowRight size={18} />
          </button>
        </div>
      </div>

      {/* ✅ Mobile Menu (Visible & Scrollable) */}
      {mobileOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-[#f5f1e8] border-t border-[#d7e3db] pt-4 pb-6 space-y-3 text-sm shadow-lg z-40 dark:bg-slate-900 dark:border-slate-800 dark:shadow-slate-900/70">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('about');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
          >
            About Us
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('design-book');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
          >
            Design Your Book
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('design');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
          >
            Design Your Album
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('contact');
              setMobileOpen(false);
            }}
            className="block w-full px-4 py-2 text-left text-[#1a4d3a] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
          >
            Contact
          </button>

          <div className="border-t border-[#d7e3db] pt-3 dark:border-slate-800">
            <p className="px-4 text-xs font-semibold uppercase tracking-wide text-[#6b7f7a] dark:text-slate-400">Occasions</p>
            {occasionLinks.map(({ title, slug }) => (
              <button
                key={slug}
                type="button"
                onClick={() => {
                  onNavigatePath(`/occasions/${slug}`);
                  setMobileOpen(false);
                  setOpenMenu(null);
                }}
                className="block w-full px-4 py-2 text-left text-[#1a4d3a] hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white"
              >
                {title}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
