import { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import lightModeLogo from '../assets/logo.png';
import { fetchOccasions } from '../api/occasions';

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
  onRecipientSelect?: (recipient: string) => void;
};

const linkBase =
  'text-[#133a27] font-semibold hover:text-[#2d6b4e] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] focus-visible:ring-offset-[#f4efdc] rounded-md px-1 dark:text-slate-200 dark:hover:text-white dark:focus-visible:ring-slate-200 dark:focus-visible:ring-offset-slate-900';

const defaultOccasionLinks = [
  { title: 'Birthday', slug: 'birthday' },
  { title: 'Anniversary', slug: 'anniversary' },
  { title: 'Wedding', slug: 'wedding' },
];

const recipientOptions = ['Mother', 'Children', 'Girlfriend', 'For Her', 'For Him', 'Friends', 'Grandparents', 'Father'];

const primaryLinks: { label: string; page: StaticNavbarPage }[] = [
  { label: 'Home', page: 'home' },
  { label: 'About Us', page: 'about' },
  { label: 'Contact Us', page: 'contact' },
];

const ctaLinks: { label: string; page: StaticNavbarPage }[] = [
  { label: 'Design Your Book', page: 'design-book' },
  { label: 'Design Your Album', page: 'design' },
];

const desktopPrimaryLeading = primaryLinks.slice(0, 2);
const desktopPrimaryTrailing = primaryLinks.slice(2);

const mobileLinkBase =
  'block w-full px-4 py-2 text-left text-[#133a27] font-semibold hover:text-[#0f2a20] dark:text-slate-100 dark:hover:text-white';

const Navbar = ({ activePage, onNavigate, onNavigatePath, onRecipientSelect }: NavbarProps) => {
  const [openMenu, setOpenMenu] = useState<'occasions' | 'recipients' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [occasionLinks, setOccasionLinks] = useState(defaultOccasionLinks);
  const isOccasionActive = activePage === 'occasion';

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setOpenMenu(null);
  };

  const handleNavigate = (page: StaticNavbarPage) => {
    onNavigate(page);
    closeMobileMenu();
  };

  const handlePathNavigate = (path: string) => {
    onNavigatePath(path);
    closeMobileMenu();
  };

  const handleRecipientClick = (recipient: string) => {
    onRecipientSelect?.(recipient);
    closeMobileMenu();
  };

  const toggleMobileMenu = () =>
    setMobileOpen((prev) => {
      const next = !prev;
      if (!next) {
        setOpenMenu(null);
      }
      return next;
    });

  // Detect scroll (desktop)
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
      className={`relative z-50 w-full border-b border-gray-200 transition-all duration-300 dark:border-slate-800 ${
        isScrolled
          ? 'md:fixed md:top-0 md:left-0 md:right-0 md:bg-[#f4efdc]/95 md:backdrop-blur-md md:shadow-lg dark:md:bg-slate-900/85'
          : 'bg-[#f4efdc] dark:bg-slate-900'
      }`}
    >
      <div className="container flex items-center justify-between gap-6 py-2 akuHeader">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-left"
            aria-label="Stories For You Home"
          >
            <img src={lightModeLogo} alt="Stories For You" className="h-16 w-auto" />
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md border border-[#d7e3db] p-2 text-[#133a27] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] dark:border-slate-700 dark:text-slate-100 dark:focus-visible:ring-slate-200 dark:focus-visible:ring-offset-slate-900"
          onClick={toggleMobileMenu}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-6 lg:gap-8">
          {desktopPrimaryLeading.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={`nav-link nav-${page} ${linkBase} ${activePage === page ? 'text-[#0f2a20]' : ''}`}
            >
              {label.toUpperCase()}
            </button>
          ))}

          {/* Occasions Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('occasions')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              className={`nav-link nav-occasion ${linkBase} inline-flex items-center gap-1 ${
                openMenu === 'occasions' || isOccasionActive ? 'text-[#0f2a20]' : ''
              }`}
            >
              OCCASIONS
              <ChevronDown size={16} />
            </button>
            {openMenu === 'occasions' && (
              <div className="absolute left-0 mt-0 w-48 rounded-lg border border-[#d7e3db] bg-[#f4efdc] pt-3 shadow-xl z-50 dark:border-slate-700 dark:bg-slate-900 dark:shadow-slate-900/70 dropdownlsubmenu">
                {occasionLinks.map(({ title, slug }) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => handlePathNavigate(`/occasions/${slug}`)}
                    className="block w-full px-4 py-2 text-left text-sm text-[#133a27] hover:bg-[#133a27] hover:text-[#f4efdc] dark:text-slate-100 dark:hover:bg-slate-800"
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
              className={`nav-link nav-recipients ${linkBase} inline-flex items-center gap-1 ${
                openMenu === 'recipients' ? 'text-[#0f2a20]' : ''
              }`}
            >
              RECIPIENTS
              <ChevronDown size={16} />
            </button>
            {openMenu === 'recipients' && (
              <div className="absolute left-0 mt-0 w-48 rounded-lg border border-[#d7e3db] bg-[#f4efdc] pt-3 shadow-xl z-50 dark:border-slate-700 dark:bg-slate-900 dark:shadow-slate-900/70 dropdownlsubmenu">
                {recipientOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleRecipientClick(item)}
                    className="block w-full px-4 py-2 text-left text-sm text-[#133a27] hover:bg-[#133a27] hover:text-[#f4efdc] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          {desktopPrimaryTrailing.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={`nav-link nav-${page} ${linkBase} ${activePage === page ? 'text-[#0f2a20]' : ''}`}
            >
              {label.toUpperCase()}
            </button>
          ))}

          {/* CTAs */}
          {ctaLinks.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={`flex items-center gap-1 rounded-full bg-[#2d3b35] px-5 py-3 font-semibold text-white transition-colors dark:bg-emerald-500 dark:text-slate-900 ${
                activePage === page
                  ? 'ring-2 ring-offset-2 ring-[#133a27] dark:ring-emerald-400 dark:ring-offset-slate-900'
                  : 'hover:bg-[#133a27] dark:hover:bg-emerald-400'
              }`}
            >
              {label}
              <ArrowRight size={18} />
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Menu (Visible & Scrollable) */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          className="absolute left-0 top-full z-40 w-full space-y-3 border-t border-[#d7e3db] bg-[#f4efdc] pt-4 pb-6 text-sm shadow-lg md:hidden dark:border-slate-800 dark:bg-slate-900 dark:shadow-slate-900/70"
        >
          {primaryLinks.map(({ label, page }) => (
            <button key={page} type="button" onClick={() => handleNavigate(page)} className={mobileLinkBase}>
              {label}
            </button>
          ))}

          {ctaLinks.map(({ label, page }) => (
            <button key={page} type="button" onClick={() => handleNavigate(page)} className={mobileLinkBase}>
              {label}
            </button>
          ))}

          <div className="border-t border-[#d7e3db] pt-3 dark:border-slate-800">
            <p className="px-4 text-xs font-semibold uppercase tracking-wide text-[#6b7f7a] dark:text-slate-400">Occasions</p>
            {occasionLinks.map(({ title, slug }) => (
              <button
                key={slug}
                type="button"
                onClick={() => handlePathNavigate(`/occasions/${slug}`)}
                className={`${mobileLinkBase} font-normal`}
              >
                {title}
              </button>
            ))}
          </div>

          <div className="border-t border-[#d7e3db] pt-3 dark:border-slate-800">
            <p className="px-4 text-xs font-semibold uppercase tracking-wide text-[#6b7f7a] dark:text-slate-400">Recipients</p>
            {recipientOptions.map((recipient) => (
              <button key={recipient} type="button" onClick={() => handleRecipientClick(recipient)} className={`${mobileLinkBase} font-normal`}>
                {recipient}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
