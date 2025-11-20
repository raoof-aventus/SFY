import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Calendar, ChevronDown, Gift, HeartHandshake, Palette, User } from 'lucide-react';
import Header from './components/Header';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AboutPage from './pages/About';
import ContactPage from './pages/Contact';
import BlogsPage from './pages/Blogs';
import FaqsPage from './pages/Faqs';
import LoginPage from './pages/Login';
import AdminLoginPage from './pages/AdminLogin';
import AdminDashboardPage from './pages/AdminDashboard';
import PrivacyPolicyPage from './pages/PrivacyPolicy';
import ReturnPolicyPage from './pages/ReturnPolicy';
import TermsConditionsPage from './pages/TermsConditions';
import AnniversaryOccasionPage from './pages/occasions/Anniversary';
import BirthdayOccasionPage from './pages/occasions/Birthday';
import WeddingOccasionPage from './pages/occasions/Wedding';
import AnniversaryQuestionnairePage from './pages/occasions/AnniversaryQuestionnairePage';
import BirthdayQuestionnairePage from './pages/occasions/BirthdayQuestionnairePage';
import WeddingQuestionnairePage from './pages/occasions/WeddingQuestionnairePage';
import DesignAlbumPage from './pages/design/DesignAlbumPage';
import DesignBookPage from './pages/bookDesign/DesignBookPage';
import OrdersPage from './pages/Orders';
import SavedProjectPage from './pages/SavedProject';
import UserDashboardPage from './pages/UserDashboard';
import UserProfilePage from './pages/UserProfile';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation,  Autoplay } from 'swiper/modules';

import 'swiper/css';
import 'swiper/css/navigation';

import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { clearUserSession, loadUserSession, StoredUserSession } from './utils/userSession';
import { clearAdminSession, loadAdminSession, StoredAdminSession } from './utils/adminSession';
import designBookPreviewImage01 from './assets/design-your-book/01.png';
import designBookPreviewImage02 from './assets/design-your-book/02.png';
import designBookPreviewImage03 from './assets/design-your-book/03.jpg';
import designBookPreviewImage04 from './assets/design-your-book/04.png';
import designBookPreviewImage05 from './assets/design-your-book/05.png';
import designBookPreviewImage06 from './assets/design-your-book/06.png';
import designBookPreviewImage07 from './assets/design-your-book/07.png';
import designBookPreviewImage08 from './assets/design-your-book/08.png';
import designBookPreviewImage09 from './assets/design-your-book/09.png';
import designBookPreviewImage10 from './assets/design-your-book/10.png';
import designBookPreviewImage11 from './assets/design-your-book/11.png';
import designBookPreviewImage12 from './assets/design-your-book/12.png';
import designBookPreviewImage13 from './assets/design-your-book/13.png';
import designBookPreviewImage14 from './assets/design-your-book/14.jpg';
import designBookPreviewImage15 from './assets/design-your-book/15.jpg';
import Icon1 from "./assets/1.png";
import Icon2 from "./assets/2.png";
import Icon3 from "./assets/3.png";
 
import { featuredBlogPosts } from './constants/blogPosts';


type AppPage =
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
  | 'dashboard'
  | 'dashboard-orders'
  | 'dashboard-profile'
  | 'dashboard-saved'
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'occasion-birthday'
  | 'occasion-anniversary'
  | 'occasion-wedding';

const heroPreviewImages = [designBookPreviewImage01, designBookPreviewImage02];
const relationshipSlides = [
  { src: designBookPreviewImage08, label: 'For Mentor' },
  { src: designBookPreviewImage09, label: 'For Father' },
  { src: designBookPreviewImage10, label: 'For Friends' },
  { src: designBookPreviewImage11, label: 'For GrandParents' },
  { src: designBookPreviewImage12, label: 'For Her' },
  { src: designBookPreviewImage13, label: 'For Him' },
  {src: designBookPreviewImage14, label:  'For Mother'},
  {src: designBookPreviewImage15, label:  'For Children'},
 
];

const homeFaqs = [
  {
    question: 'How long does it take to design my book?',
    answer:
      'Once we receive your photos and captions, most layouts are ready for review within 48 hours.',
  },
  {
    question: 'Can I request revisions after seeing the draft?',
    answer:
      'Absolutely. You get complimentary revisions so the final layout feels true to your story.',
  },
  {
    question: 'Do you help me choose the right theme?',
    answer:
      'Yes, our designers recommend fonts, colors, and pacing that match the occasion and relationship.',
  },
  {
    question: 'What file formats do you accept?',
    answer:
      'High-resolution phone photos, PNGs, and JPEGs work best; just drag and drop them when you start.',
  },
];

const blogHighlights = featuredBlogPosts;

const brandPromises = [
  {
    title: 'Create your way',
    description:
      'Bring your memories to life - make something special in minutes or personalize every detail, just the way you like.',
    icon: Palette,
  },
  {
    title: '100% happiness guaranteed',
    description:
      'Your joy matters most to us - we will make sure every book feels perfect until you are truly happy.',
    icon: HeartHandshake,
  },
  {
    title: 'Quality you can see',
    description:
      'From thoughtful design to premium printing in India, our care shows in every page you hold.',
    icon: Gift,
  },
];

const pageToPath: Record<AppPage, string> = {
  home: '/',
  about: '/about',
  contact: '/contact',
  design: '/design',
  'design-book': '/design/book',
  blogs: '/blogs',
  faqs: '/faqs',
  login: '/login',
  'admin-login': '/admin/login',
  'admin-dashboard': '/admin/dashboard',
  dashboard: '/dashboard',
  'dashboard-orders': '/dashboard/orders',
  'dashboard-profile': '/dashboard/profile',
  'dashboard-saved': '/dashboard/saved',
  privacy: '/privacy',
  terms: '/terms',
  returns: '/returns',
  'occasion-birthday': '/occasions/birthday',
  'occasion-anniversary': '/occasions/anniversary',
  'occasion-wedding': '/occasions/wedding',
};

const normalizePathname = (pathname: string) => {
  if (!pathname) {
    return '/';
  }
  if (pathname === '/') {
    return pathname;
  }
  return pathname.replace(/\/+$/, '') || '/';
};

const getPageFromPath = (pathname: string): AppPage => {
  const normalized = normalizePathname(pathname);
  const match = (Object.entries(pageToPath) as Array<[AppPage, string]>).find(([, path]) => path === normalized);
  return match ? match[0] : 'home';
};



function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const activePage = useMemo(() => getPageFromPath(location.pathname), [location.pathname]);
  const [isChromeVisible, setChromeVisible] = useState(true);
  const [postLoginDestination, setPostLoginDestination] = useState<'design-book' | null>(null);
  const [session, setSession] = useState<StoredUserSession | null>(() => loadUserSession());
  const [adminSession, setAdminSession] = useState<StoredAdminSession | null>(() => loadAdminSession());
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(0);

  const handleToggleFaq = (index: number) => {
    setActiveFaqIndex((prev) => (prev === index ? null : index));
  };

  const handleNavigate = useCallback((page: AppPage) => {
    if (page === 'login' && session) {
      setInlineNotice('You are already Logged in');
      return;
    }
    const targetPath = pageToPath[page] ?? '/';
    navigate(targetPath);
    if (page !== 'login') {
      setPostLoginDestination(null);
    }
  }, [navigate, session]);

  const handleRequireLogin = useCallback((destination: 'design-book') => {
    setPostLoginDestination(destination);
    handleNavigate('login');
  }, [handleNavigate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (activePage !== 'design') {
      setChromeVisible(true);
    }
  }, [activePage]);

  useEffect(() => {
    setSession(loadUserSession());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    const handleStorage = () => {
      setSession(loadUserSession());
      setAdminSession(loadAdminSession());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (!inlineNotice) {
      return undefined;
    }
    const id = window.setTimeout(() => setInlineNotice(null), 3500);
    return () => window.clearTimeout(id);
  }, [inlineNotice]);

  const handleLoginSuccess = useCallback(() => {
    setSession(loadUserSession());
    if (postLoginDestination) {
      handleNavigate(postLoginDestination);
    } else {
      handleNavigate('dashboard');
    }
  }, [handleNavigate, postLoginDestination]);

  const handleAdminLoginSuccess = useCallback(
    (newSession: StoredAdminSession) => {
      setAdminSession(newSession ?? loadAdminSession());
      handleNavigate('admin-dashboard');
    },
    [handleNavigate]
  );

  const handleLogout = useCallback(() => {
    clearUserSession();
    setSession(null);
    setPostLoginDestination(null);
    handleNavigate('home');
  }, [handleNavigate]);

  const handleAdminLogout = useCallback(() => {
    clearAdminSession();
    setAdminSession(null);
    handleNavigate('admin-login');
  }, [handleNavigate]);

  return (
    <div className="min-h-screen bg-[#f5f1e8]">
      {inlineNotice && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-[#d7e3db] bg-white px-4 py-3 text-sm font-semibold text-[#1a4d3a] shadow-lg">
          <AlertCircle size={18} className="text-[#e8a427]" />
          <span>{inlineNotice}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setInlineNotice(null)}
            className="text-xs font-bold text-[#6a6f89]"
          >
            x
          </button>
        </div>
      )}
      <Header onNavigate={handleNavigate} userSession={session} />

      {isChromeVisible && (
        <Navbar
          activePage={activePage}
          onNavigate={handleNavigate}
          onRequireLogin={handleRequireLogin}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
        <main id="home" className="relative">
        <div
  className="max-w-9xl grid grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12"style={{paddingLeft: '0rem', paddingRight: '0rem' }}>
          <div className="bg-[#1a4d3a] text-white rounded-1xl p-10 sm:p-12 lg:p-16 flex flex-col justify-center min-h-[420px]">
            <h2
  className="font-script italic mb-4 sm:mb-6"
  style={{
    fontFamily: "Pacifico, cursive",
    fontSize: "1.57rem",
    fontWeight: 600,
    color: "#f4efdc",
  }}
>
  Welcome To Stories For You!
</h2>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-italic leading-tight mb-4 sm:mb-6" style={{fontFamily: 'Playfair Display, serif'}}>
              Your Moments, Your Masterpiece
            </h1>

            <p className="text-base sm:text-lg mb-6 sm:mb-8 text-gray-200">
              Design a book that captures your memories, all in less than 10 minutes.
            </p>

            <button
              type="button"
              onClick={() => handleNavigate('design-book')}
              className="bg-[#2d3b35] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-full font-semibold hover:bg-[#3d4b45] transition-colors flex items-center gap-3 w-full sm:w-fit justify-center sm:justify-start"
            >
              Design Your Book
              <ArrowRight size={20} />
            </button>
          </div>

          <div className="relative py-6 sm:py-10 lg:py-16">
            <div className="mx-auto max-w-4xl rounded-[32px]  overflow-hidden">
              <Swiper
                modules={[Autoplay, ]}
                slidesPerView={1}
                spaceBetween={16}
                loop
                autoplay={{ delay: 5000, disableOnInteraction: true }}
                
                className="h-64 sm:h-80 lg:h-96"
                
              >
                {heroPreviewImages.map((image, index) => (
                  <SwiperSlide key={image + index}>
                    <img
                      src={image}
                      alt={`Stories for you book preview ${index + 1}`}
                      className="w-full h-64 sm:h-80 lg:h-96"
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>
        </div>

        <section className="bg-white py-12 px-4 sm:px-8 lg:px-16 xl:px-24 mt-16" style={{paddingTop: '5rem', paddingBottom: '1.5rem', marginTop: '0rem'}}>
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 items-center gap-12 lg:grid-cols-[30%_70%] "style={{maxWidth:"100rem", marginLeft:"1rem", marginRight:"11rem"}}>
            <div className="flex justify-center order-1 lg:order-none style">
  <div className="golden-frame">
    <img
      src={designBookPreviewImage03}
      alt="Books and coffee with memories"
      className="w-full max-w-xs sm:max-w-md h-64 sm:h-96 object-contain rounded-4xl"
      style={{borderRadius:'10px'}}
    />
  </div>
</div>
            <div className="text-center lg:text-left">
              <h3 className="text-[#5b7f74] font-italic text-base sm:text-lg mb-3 sm:mb-4" style={{
    textTransform: "capitalize",
    letterSpacing: "2px",
    fontSize: "22px",
    color: "#23231e",
    position: "relative",
    fontFamily: "Pacifico, cursive",
  }}>
                About Us
              </h3>
<div className="relative">
  <span className="shadow-title">about</span>
</div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-italic text-[#1a4d3a] leading-tight mb-4 sm:mb-6"style={{
    fontWeight: 500,
    textTransform: "capitalize",
    fontSize: "36px",
    color: "#133a27",
    marginTop: "3px",
    marginBottom: "0",
    letterSpacing: "1.5px",
    fontFamily: "Playfair Display, serif",
  }}>
                Where Memories Find A Home
              </h2>

              <p className="text-[#6b7f7a] text-base sm:text-lg leading-relaxed mb-6 sm:mb-8" style={{ paddingTop: "1rem", }}>
                Photographs and stories aren't just keepsakes, they're living moments, revealing who we are and what we hold dear. From a parent's proud smile to a child's infectious laugh, every layout is designed to turn fleeting moments into timeless keepsakes you can touch, share, and cherish.
              </p>

              <div className="space-y-4 mb-8 sm:mb-10">
                <div className="flex items-start gap-4 justify-center lg:justify-start">
                  <div className="flex-shrink-0 mt-1">
                    <svg className="w-6 h-6 text-[#1a4d3a]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[#6b7f7a] text-sm sm:text-base text-left">
                    Personalized storybooks for your loved ones
                  </p>
                </div>

                <div className="flex items-start gap-4 justify-center lg:justify-start">
                  <div className="flex-shrink-0 mt-1">
                    <svg className="w-6 h-6 text-[#1a4d3a]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[#6b7f7a] text-sm sm:text-base text-left">
                    Perfect for birthdays, anniversaries, weddings, baby milestones and more
                  </p>
                </div>

                <div className="flex items-start gap-4 justify-center lg:justify-start">
                  <div className="flex-shrink-0 mt-1">
                    <svg className="w-6 h-6 text-[#1a4d3a]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <p className="text-[#6b7f7a] text-sm sm:text-base text-left">
                    Your story, your photos, your memories - preserved beautifully
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleNavigate('about')}
                className="bg-[#2d3b35] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-full font-semibold hover:bg-[#1a4d3a] transition-colors inline-flex items-center gap-3"
              >
                Discover More
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </section>

        <section className="bg-[#fafafa] py-16 px-4 sm:px-6 border-b border-gray-200"style={{paddingTop:"1.5rem",paddingBottom:"1.5rem"}}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6">
            <div className="text-center px-4">
              <div className="flex justify-center mb-6">
                <svg className="w-12 h-12 text-[#1a4d3a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">Pricing</h3>
              <p className="text-[#6b7f7a] text-sm">Starting from Rs. 1999/-</p>
            </div>

            <div className="text-center px-4 sm:border-l sm:border-r sm:border-gray-300">
              <div className="flex justify-center mb-6">
               <i
  className="fa fa-book text-[#1a4d3a]"
  aria-hidden="true"
  style={{ fontSize: "48px" }}
></i>

              </div>
              <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">Book Sizes</h3>
              <p className="text-[#6b7f7a] text-sm">Multiple standard options and custom sizes 8x8 & 10x10 inches</p>
            </div>

            <div className="text-center px-4">
              <div className="flex justify-center mb-6">
                <i className="fa-solid fa-file-lines text-[#1a4d3a] text-5xl"></i>

              </div>
              <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">No. of Pages</h3>
              <p className="text-[#6b7f7a] text-sm">20 to 30 pages suitable to your needs.</p>
            </div>
          </div>
        </section>
        
        
        <section className="bg-[#f5f1e8] py-16 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 items-center lg:grid-cols-[60%_40%] lg:gap-16">
            <div className="text-center lg:text-left">
              <h3 className="text-[#5b7f74] font-italic text-base sm:text-lg mb-4 sm:mb-6" style={{
    textTransform: "capitalize",
    letterSpacing: "2px",
    fontSize: "22px",
    color: "#23231e",
    position: "relative",
    fontFamily: "Pacifico, cursive",
  }}>
                Albums
              </h3>
<div className="relative">
  <span className="shadow-title">album</span>
</div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-italic text-[#1a4d3a] leading-tight mb-6 sm:mb-8"style={{
    fontWeight: 500,
    textTransform: "capitalize",
    fontSize: "36px",
    color: "#133a27",
    marginTop: "3px",
    marginBottom: "0",
    letterSpacing: "1.5px",
  }}>
                Preserve More Than Just Pictures
              </h2>

              <p className="text-[#6b7f7a] text-base sm:text-lg leading-relaxed mb-6 sm:mb-8 "style={{ paddingTop: "1rem", }}>
                Our handcrafted albums bring your photos and memories to life in a way that feels personal and lasting. Whether it's your wedding day, a milestone birthday, a family holiday, or the little in-between moments that mean the most, we design albums that are as beautiful as the memories they hold.
              </p>

              <button
                className="bg-[#2d3b35] text-white px-6 sm:px-8 py-3 sm:py-4 rounded-full font-semibold hover:bg-[#1a4d3a] transition-colors inline-flex items-center gap-3"
                type="button"
                onClick={() => handleNavigate('design')}
              >
                Design Your Album
                <ArrowRight size={20} />
              </button>
            </div>

             <div className="flex justify-center order-1 lg:order-none">
  <div className="golden-frame">
    <img
      src={designBookPreviewImage04}
      alt="Books and coffee with memories"
      className="w-full max-w-xs sm:max-w-md h-64 sm:h-96 object-contain rounded-4xl"
    />
  </div>
</div>
          </div>
        </section>

        <section className="bg-white py-20 px-4 sm:px-6" style={{paddingTop:"1.5rem",paddingBottom:"1.5rem"}}>
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12 sm:mb-4">
              <h3 className="text-[#5b7f74] font-cursive text-lg sm:text-xl mb-3 sm:mb-4" style={{ fontFamily: 'cursive' }}>
                Steps
              </h3>
              <div className="relative">
  <span className="shadow-title">step</span>
</div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-italic text-[#1a4d3a] leading-tight">
                Your Memories, Our Craft
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              <div className="text-center px-4">
                <div className="flex justify-center mb-6">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-blue-300 via-purple-300 to-pink-300 flex items-center justify-center shadow-lg overflow-hidden">
                    <img
                      src={designBookPreviewImage05}
                      alt="Share Your Moments"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#1a4d3a] mb-3">Share Your Moments</h3>
                <p className="text-[#6b7f7a] text-sm sm:text-base leading-relaxed">
                  Send us your photos and captions about the moments you want to preserve.
                </p>
              </div>

              <div className="text-center px-4">
                <div className="flex justify-center mb-6">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-teal-300 via-cyan-300 to-blue-300 flex items-center justify-center shadow-lg overflow-hidden">
                    <img
                      src={designBookPreviewImage06}
                      alt="We Design with Heart"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#1a4d3a] mb-3">We Design with Heart</h3>
                <p className="text-[#6b7f7a] text-sm sm:text-base leading-relaxed">
                  Our team carefully arranges your memories into a beautiful flow, adding layouts, colors, and details that reflect the essence of your journey.
                </p>
              </div>

              <div className="text-center px-4">
                <div className="flex justify-center mb-6">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-pink-300 via-rose-300 to-orange-300 flex items-center justify-center shadow-lg overflow-hidden">
                    <img
                      src={designBookPreviewImage07}
                      alt="Receive Your Masterpiece"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#1a4d3a] mb-3">Receive Your Masterpiece</h3>
                <p className="text-[#6b7f7a] text-sm sm:text-base leading-relaxed">
                  A timeless creation to relive and share whenever you wish.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#f5f1e8] py-16 px-4 sm:px-6" style={{paddingTop:"1.5rem", paddingBottom:"1.5rem"}}>
          <div className="text-center mb-10 sm:mb-4">
            <h3 className="text-[#2c2b27] font-italic text-xl sm:text-2xl" style={{ fontFamily: "Pacifico, cursive" }}>
              Perfect For Every Relationship
            </h3>
          </div>

          <Swiper
            modules={[Navigation, Autoplay]}
            spaceBetween={20}
            slidesPerView={1}
            loop
            navigation
            
            autoplay={{ delay: 2500, disableOnInteraction: false }}
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 28,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 32,
              },
              1280: {
                slidesPerView: 4,
                spaceBetween: 36,
              },
            }}
          >
            {relationshipSlides.map(({ src, label }, index) => (
              <SwiperSlide key={`${label}-${index}`}>
                <div className="relative group">
                  <img
                    src={src}
                    alt={label}
                    className="w-full h-64 object-contain rounded-2xl transition-transform duration-200 group-hover:scale-105"
                  />
                  <p className="pointer-events-none absolute left-1/2 bottom-4 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-[#1a4d3a] opacity-0 transition duration-200 group-hover:opacity-100">
                    {label}
                  </p>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </section>

        <section className="bg-white py-16 px-4 sm:px-6" style={{ paddingTop: "1.5rem", paddingBottom: "1.5rem"  }}>
          <div className="max-w-6xl mx-auto"style={{maxWidth:"80rem"}}>
            <div className="text-center mb-12">
              <p className="text-[#5b7f74] font-italic text-lg" style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive",
}}
>
                FAQs
              </p>
              <div className="relative">
  <span className="shadow-title">Faq</span>
</div>
              <h3 className="text-3xl sm:text-4xl font-italic text-[#1a4d3a] mt-2"style={{
    fontWeight: 500,
    textTransform: "capitalize",
    fontSize: "36px",
    color: "#133a27",
    marginTop: "3px",
    marginBottom: "0",
    letterSpacing: "1.5px",
  }}
>
                Questions? We’ve Got You Covered
              </h3>
              
            </div>

            <div className="space-y-4">
              {homeFaqs.map((faq, index) => {
                const isActive = index === activeFaqIndex;
                const answerId = `home-faq-panel-${index}`;
                const triggerId = `home-faq-trigger-${index}`;

                return (
                  <div
                    key={faq.question}
                    className={`rounded-[36px] border border-[#efe9dd] bg-[#fdfbf6] shadow-[0_10px_30px_rgba(17,51,35,0.08)] transition-shadow duration-300 ${isActive ? 'shadow-[0_14px_38px_rgba(17,51,35,0.15)]' : ''}`}
                  >
                    <button
                      type="button"
                      id={triggerId}
                      aria-expanded={isActive}
                      aria-controls={answerId}
                      onClick={() => handleToggleFaq(index)}
                      className="flex w-full items-center gap-4 rounded-[36px] px-6 py-5 text-left sm:px-10"
                    >
                      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[#f0e7cf] text-lg font-semibold text-[#1a4d3a]">
                        ?
                      </span>
                      <span className="flex-1 text-left text-lg font-semibold text-[#1a4d3a]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 flex-shrink-0 text-[#1a4d3a] transition-transform duration-300 ${isActive ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <div
                      id={answerId}
                      role="region"
                      aria-labelledby={triggerId}
                      aria-hidden={!isActive}
                      className={`px-6 pb-6 text-sm leading-relaxed text-[#6b7f7a] sm:px-10 ${isActive ? 'block' : 'hidden'}`}
                    >
                      {faq.answer}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-10">
              <button
                type="button"
                onClick={() => handleNavigate('faqs')}
                className="inline-flex items-center gap-2 rounded-full border border-[#1a4d3a] px-6 py-3 text-sm font-semibold text-[#1a4d3a] transition hover:bg-[#1a4d3a] hover:text-white"
              >
                Browse More FAQs
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </section>

        <section className="bg-[#f5f1e8] py-16 px-4 sm:px-6" style={{ paddingTop: "1.5rem", paddingBottom: "1.5rem" }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-[#5b7f74] font-italic text-lg" style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive",
}}
>
                Blogs
              </p>
              <div className="relative">
  <span className="shadow-title">Blog</span>
</div>
              <h3 className="text-3xl sm:text-4xl font-italic text-[#1a4d3a] mt-2"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "3px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}
>
                Latest News & Blogs
              </h3>
              
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {blogHighlights.map(({ title, excerpt, date, image, author }) => (
                <article
                  key={title}
                  className="rounded-3xl bg-white shadow-lg shadow-[#1a4d3a]/10 overflow-hidden flex flex-col border border-[#ece7dd] transition-transform hover:-translate-y-1"
                >
                  <img src={image} alt={title} className="h-48 w-full object-cover" />

                  <div className="flex items-center gap-4 px-6 py-4 text-xs sm:text-sm text-[#6b7f7a]">
                    <span className="inline-flex items-center gap-2">
                      <User size={16} className="text-[#1a4d3a]" />
                      By {author}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Calendar size={16} className="text-[#1a4d3a]" />
                      {date}
                    </span>
                  </div>

                  <div className="px-6 pb-6 flex flex-col gap-4 flex-1">
                    <h4 className="text-xl font-semibold text-[#1a4d3a] leading-snug">{title}</h4>
                    <p className="text-sm sm:text-base text-[#6b7f7a] flex-1">{excerpt}</p>
                    <button
                      type="button"
                      onClick={() => handleNavigate('blogs')}
                      className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-[#12432f] px-5 py-2 text-sm font-semibold text-white shadow hover:bg-[#0f3525] transition-colors"
                    >
                      Read More
                      <ArrowRight size={18} className="text-white" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        
        <section
  className="bg-white py-16 px-4 sm:px-6 border-b border-gray-200"
  style={{ paddingTop: "1.5rem", paddingBottom: "3.5rem" }}
>
  <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6">

    {/* Block 1 */}
    <div className="text-center px-4">
      <div className="flex justify-center mb-6">
        <img src={Icon1} alt="Create Icon" className="w-16 h-16 object-contain" />
      </div>
      <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">Create your way</h3>
      <p className="text-[#6b7f7a] text-sm">
        Bring your memories to life—make something special in minutes or personalize
        every detail, just the way you like.
      </p>
    </div>

    {/* Block 2 */}
    <div className="text-center px-4 sm:border-l sm:border-r sm:border-gray-300">
      <div className="flex justify-center mb-6">
        <img src={Icon2} alt="Happiness Icon" className="w-16 h-16 object-contain" />
      </div>
      <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">100% happiness guaranteed</h3>
      <p className="text-[#6b7f7a] text-sm">
        Your joy matters most to us—we’ll make sure every book feels perfect until
        you’re truly happy.
      </p>
    </div>

    {/* Block 3 */}
    <div className="text-center px-4">
      <div className="flex justify-center mb-6">
        <img src={Icon3} alt="Quality Icon" className="w-16 h-16 object-contain" />
      </div>
      <h3 className="text-[#1a4d3a] font-bold text-xl mb-2">Quality you can see</h3>
      <p className="text-[#6b7f7a] text-sm">
        From thoughtful design to premium printing in India, our care shows in every
        page you hold.
      </p>
    </div>

  </div>
</section>

        </main>
          }
        />
        <Route
          path="/about"
          element={
            <AboutPage
              onNavigateHome={() => handleNavigate('home')}
              onNavigateDesignBook={() => handleNavigate('design-book')}
              onNavigateDesignAlbum={() => handleNavigate('design')}
            />
          }
        />
        <Route
          path="/contact"
          element={<ContactPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/design"
          element={
            <DesignAlbumPage
              onNavigateHome={() => handleNavigate('home')}
              onChromeVisibilityChange={setChromeVisible}
            />
          }
        />
        <Route
          path="/design/book"
          element={<DesignBookPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/occasions/birthday"
          element={<BirthdayOccasionPage />}
        />
        <Route
          path="/occasions/birthday/questionnaire"
          element={
            <BirthdayQuestionnairePage onDesignBook={() => handleNavigate('design-book')} />
          }
        />
        <Route
          path="/occasions/anniversary"
          element={
            <AnniversaryOccasionPage />
          }
        />
        <Route
          path="/occasions/anniversary/questionnaire"
          element={
            <AnniversaryQuestionnairePage onDesignBook={() => handleNavigate('design-book')} />
          }
        />
        <Route
          path="/occasions/wedding"
          element={<WeddingOccasionPage />}
        />
        <Route
          path="/occasions/wedding/questionnaire"
          element={
            <WeddingQuestionnairePage onDesignBook={() => handleNavigate('design-book')} />
          }
        />
        <Route
          path="/blogs"
          element={<BlogsPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/faqs"
          element={<FaqsPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/login"
          element={
            <LoginPage
              onNavigateHome={() => handleNavigate('home')}
              onLoginSuccess={handleLoginSuccess}
            />
          }
        />
        <Route
          path="/admin/login"
          element={
            <AdminLoginPage
              onNavigateHome={() => handleNavigate('home')}
              onLoginSuccess={handleAdminLoginSuccess}
            />
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <AdminDashboardPage
              session={adminSession}
              onNavigateHome={() => handleNavigate('home')}
              onLogout={handleAdminLogout}
              onNavigateLogin={() => handleNavigate('admin-login')}
            />
          }
        />
        <Route
          path="/dashboard"
          element={
            <UserDashboardPage
              onNavigateHome={() => handleNavigate('home')}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/profile"
          element={
            <UserProfilePage
              onNavigateHome={() => handleNavigate('home')}
              onNavigateDashboard={() => handleNavigate('dashboard')}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/orders"
          element={
            <OrdersPage
              onNavigateHome={() => handleNavigate('home')}
              onNavigateDashboard={() => handleNavigate('dashboard')}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/saved"
          element={
            <SavedProjectPage
              onNavigateHome={() => handleNavigate('home')}
              onNavigateDashboard={() => handleNavigate('dashboard')}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/privacy"
          element={<PrivacyPolicyPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/terms"
          element={<TermsConditionsPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route
          path="/returns"
          element={<ReturnPolicyPage onNavigateHome={() => handleNavigate('home')} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {isChromeVisible && <Footer onNavigate={handleNavigate} />}
    </div>
  );
}

export default App;
