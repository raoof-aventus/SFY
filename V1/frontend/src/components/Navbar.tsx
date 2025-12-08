import { useState, useEffect, type CSSProperties } from 'react';
import {  ChevronDown, Menu, X } from 'lucide-react';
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

const activeLinkStyle: CSSProperties = {
  fontFamily: "'Kanit', sans-serif",
  fontSize: '16px',
  color: '#133a27',
};

const defaultOccasionLinks = [
  { title: 'Anniversary', slug: 'anniversary' },
  { title: 'Birthday', slug: 'birthday' },
  { title: 'Wedding', slug: 'wedding' },
];

const sortOccasionLinks = (links: { title: string; slug: string }[]) =>
  [...links].sort((a, b) => a.title.localeCompare(b.title));

const recipientOptions = ['MOTHER','FATHER', 'CHILDREN', 'FRIENDS',  'GRANDPARENTS', 'FOR HER', 'FOR HIM',  ];

const primaryLinks: { label: string; page: StaticNavbarPage }[] = [
  { label: 'Home', page: 'home' },
  { label: 'About Us', page: 'about' },
  { label: 'Contact Us', page: 'contact' },
];
const primaryLinksBeforeDropdowns = primaryLinks.slice(0, 2);
const primaryLinksAfterDropdowns = primaryLinks.slice(2);

const ctaLinks: { label: string; page: StaticNavbarPage }[] = [
  { label: 'Design Your Book', page: 'design-book' },
  { label: 'Design Your Album', page: 'design' },
];

 const Navbar = ({ activePage, onNavigate, onNavigatePath, onRecipientSelect }: NavbarProps) => {
  const [openMenu, setOpenMenu] = useState<'occasions' | 'recipients' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSubMenu, setMobileSubMenu] = useState<'occasions' | 'recipients' | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [occasionLinks, setOccasionLinks] = useState(sortOccasionLinks(defaultOccasionLinks));

   const isOccasionActive = activePage === 'occasion';
  const isRecipientsActive = openMenu === 'recipients' || mobileSubMenu === 'recipients';

  const getPrimaryLinkStyle = (page: StaticNavbarPage) => (activePage === page ? activeLinkStyle : undefined);
  const getOccasionStyle = () => (isOccasionActive || openMenu === 'occasions' || mobileSubMenu === 'occasions' ? activeLinkStyle : undefined);

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setOpenMenu(null);
    setMobileSubMenu(null);
  };

  const toggleMobileMenu = () => {
    setMobileOpen((prev) => !prev);
    if (mobileOpen) setMobileSubMenu(null);
  };

  const toggleMobileSubMenu = (menu: 'occasions' | 'recipients') => {
    setMobileSubMenu((prev) => (prev === menu ? null : menu));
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

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchOccasions()
      .then((records) => {
        if (!mounted || !records?.length) return;
        const unique = Array.from(
          new Map(
            records.map((r) => [r.slug, { title: r.title, slug: r.slug }])
          ).values()
        );
        setOccasionLinks(sortOccasionLinks(unique.length ? unique : defaultOccasionLinks));
      })
      .catch(() => mounted && setOccasionLinks(sortOccasionLinks(defaultOccasionLinks)));
    return () => {
      mounted = false;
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
        <button type="button" onClick={() => handleNavigate('home')}>
          <img src={lightModeLogo} alt="Stories For You" className="h-16 w-auto" />
        </button>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-md border border-[#d7e3db] p-2 text-[#133a27] dark:border-slate-700 dark:text-slate-100"
          onClick={toggleMobileMenu}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-6 lg:gap-7"style={
        {
          gap:'1.1rem'
        }
        }>
          {primaryLinksBeforeDropdowns.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={linkBase}
              style={getPrimaryLinkStyle(page)}
            >
              {label.toUpperCase()}
            </button>
          ))}

          {/* Desktop Occasions */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('occasions')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button type="button" className={`${linkBase} inline-flex items-center gap-1`} style={getOccasionStyle()}>
              OCCASIONS <ChevronDown size={16} />
            </button>
            {openMenu === 'occasions' && (
              <div className="absolute left-0 mt-0 w-48 rounded-lg border bg-[#f4efdc] pt-3 shadow-xl">
                {occasionLinks.map(({ title, slug }) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => handlePathNavigate(`/occasions/${slug}`)}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-[#133a27] hover:text-[#f4efdc]"
                  >
                    {title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Recipients */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('recipients')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              className={`${linkBase} inline-flex items-center gap-1`}
              style={isRecipientsActive ? activeLinkStyle : undefined}
            >
              RECIPIENTS <ChevronDown size={16} />
            </button>
            {openMenu === 'recipients' && (
              <div className="absolute left-0 mt-0 w-48 rounded-lg border bg-[#f4efdc] pt-3 shadow-xl">
                {recipientOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleRecipientClick(item)}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-[#133a27] hover:text-[#f4efdc]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          {primaryLinksAfterDropdowns.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className={linkBase}
              style={getPrimaryLinkStyle(page)}
            >
              {label.toUpperCase()}
            </button>
          ))}

          {/* Desktop CTAs */}
          <div className="flex items-center gap-3">
            {ctaLinks.map(({ label, page }) => (
              <div
                key={page}
                className="hero-btn"
                style={{
                  fontFamily: '"Kanit", sans-serif',
                  fontStyle: 'normal',
                  fontSize: '16px',
                }}
              >
                <button type="button" onClick={() => handleNavigate(page)} className="theme-btn">
                  {label}{' '}
                  <i className="fa fa-arrow-right" aria-hidden="true"></i>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="absolute left-0 top-full z-40 w-full space-y-3 border-t bg-[#f4efdc] pt-4 pb-6 shadow-lg md:hidden">
          {primaryLinksBeforeDropdowns.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className="block w-full px-4 py-2 text-left font-semibold"
              style={getPrimaryLinkStyle(page)}
            >
              {label}
            </button>
          ))}

          {/* Mobile Occasions */}
          <div className="border-t pt-3">
            <button
              type="button"
              onClick={() => toggleMobileSubMenu('occasions')}
              className="block w-full px-4 py-2 text-left font-semibold flex justify-between items-center"
              style={getOccasionStyle()}
            >
              Occasions
              <ChevronDown size={16} className={`${mobileSubMenu === 'occasions' ? 'rotate-180' : ''} transition-transform`} />
            </button>

            {mobileSubMenu === 'occasions' && (
              <div className="pl-6">
                {occasionLinks.map(({ title, slug }) => (
                  <button key={slug} type="button" onClick={() => handlePathNavigate(`/occasions/${slug}`)} className="block w-full px-4 py-2 text-left font-normal">
                    {title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Recipients */}
          <div className="border-t pt-3">
            <button
              type="button"
              onClick={() => toggleMobileSubMenu('recipients')}
              className="block w-full px-4 py-2 text-left font-semibold flex justify-between items-center"
              style={isRecipientsActive ? activeLinkStyle : undefined}
            >
              Recipients
              <ChevronDown size={16} className={`${mobileSubMenu === 'recipients' ? 'rotate-180' : ''} transition-transform`} />
            </button>

            {mobileSubMenu === 'recipients' && (
              <div className="pl-6">
                {recipientOptions.map((recipient) => (
                  <button key={recipient} type="button" onClick={() => handleRecipientClick(recipient)} className="block w-full px-4 py-2 text-left font-normal">
                    {recipient}
                  </button>
                ))}
              </div>
            )}
          </div>

          {primaryLinksAfterDropdowns.map(({ label, page }) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNavigate(page)}
              className="block w-full px-4 py-2 text-left font-semibold"
              style={getPrimaryLinkStyle(page)}
            >
              {label}
            </button>
          ))}

          {ctaLinks.map(({ label, page }) => (
            <button key={page} type="button" onClick={() => handleNavigate(page)} className="block w-full px-4 py-2 text-left font-semibold">
              {label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
