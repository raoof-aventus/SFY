import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import Header from "./components/Header";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AboutPage from "./pages/About";
import ContactPage from "./pages/Contact";
import BlogsPage from "./pages/Blogs";
import FaqsPage from "./pages/Faqs";
import LoginPage from "./pages/Login";
import PrivacyPolicyPage from "./pages/PrivacyPolicy";
import ReturnPolicyPage from "./pages/ReturnPolicy";
import TermsConditionsPage from "./pages/TermsConditions";
import DynamicOccasionPage from "./pages/occasions/DynamicOccasionPage";
import AnniversaryQuestionnairePage from "./pages/occasions/AnniversaryQuestionnairePage";
import BirthdayQuestionnairePage from "./pages/occasions/BirthdayQuestionnairePage";
import WeddingQuestionnairePage from "./pages/occasions/WeddingQuestionnairePage";
import DesignAlbumPage from "./pages/AlbumDesign/DesignAlbumPage";
import DesignBookPage from "./pages/bookDesign/DesignBookPage";
import BookPrintPreviewPage from "./pages/bookDesign/BookPrintPreviewPage";
import OrdersPage from "./pages/Orders";
import SavedProjectPage from "./pages/SavedProject";
import UserDashboardPage from "./pages/UserDashboard";
import UserProfilePage from "./pages/UserProfile";
import RequireAuth from "./components/RequireAuth";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  clearUserSession,
  loadUserSession,
  StoredUserSession,
} from "./utils/userSession";
import { logUserActivity } from "./api/userActivity";
import designBookPreviewImage01 from "./assets/design-your-book/01.png";
import designBookPreviewImage02 from "./assets/design-your-book/02.png";
import designBookPreviewImage03 from "./assets/design-your-book/03.png";
import designBookPreviewImage04 from "./assets/design-your-book/04.png";
import designBookPreviewImage05 from "./assets/design-your-book/05.png";
import designBookPreviewImage06 from "./assets/design-your-book/06.png";
import designBookPreviewImage07 from "./assets/design-your-book/07.png";
import designBookPreviewImage08 from "./assets/design-your-book/08.png";
import designBookPreviewImage09 from "./assets/design-your-book/09.png";
import designBookPreviewImage10 from "./assets/design-your-book/10.png";
import designBookPreviewImage11 from "./assets/design-your-book/11.png";
import designBookPreviewImage12 from "./assets/design-your-book/12.png";
import designBookPreviewImage13 from "./assets/design-your-book/13.png";
import designBookPreviewImage14 from "./assets/design-your-book/14.jpg";
import designBookPreviewImage15 from "./assets/design-your-book/15.jpg";
import Icon1 from "./assets/1.png";
import Icon2 from "./assets/2.png";
import Icon3 from "./assets/3.png";

type StaticAppPage =
  | "home"
  | "about"
  | "contact"
  | "design"
  | "design-book"
  | "blogs"
  | "faqs"
  | "login"
  | "dashboard"
  | "dashboard-orders"
  | "dashboard-profile"
  | "dashboard-saved"
  | "privacy"
  | "terms"
  | "returns";

type AppPage = StaticAppPage | "occasion";
type DesignDestination = "design" | "design-book";

type MobileActionBarProps = {
  onDesignBook: () => void;
  onDesignAlbum: () => void;
};

const relationshipSlides: Array<{
  src: string;
  label: string;
  desc?: string;
}> = [
  { src: designBookPreviewImage08, label: "For Mentor" },
  { src: designBookPreviewImage09, label: "For Father" },
  { src: designBookPreviewImage10, label: "For Friends" },
  { src: designBookPreviewImage11, label: "For GrandParents" },
  { src: designBookPreviewImage12, label: "For Her" },
  { src: designBookPreviewImage13, label: "For Him" },
  { src: designBookPreviewImage14, label: "For Mother" },
  { src: designBookPreviewImage15, label: "For Children" },
];

const homeFaqs = [
  {
    question: "Can I add my own photos and words?",
    answer: "Yes! Everything is customizable—you decide exactly what goes in",
  },
  {
    question: "How long does it take to receive my order?",
    answer:
      "On average, 7–10 business days, depending on customization and location.",
  },
  {
    question: "What makes Stories for You unique?",
    answer:
      "We blend premium printing, thoughtful design, and your personal memories into creations that will remain meaningful for years to come.",
  },
  {
    question: "Is there a limit to the number of photos I can include?",
    answer:
      "The number of photos depends on the number of pages. Each album can include up to approximately 70 photos.",
  },
  {
    question: "How Can an album preserve memories forever?",
    answer:
      "Photos on a phone may fade with time, but an album you can hold in your hands keeps your memories alive for generations.",
  },
  {
    question: "What if I want to make changes after placing the order?",
    answer:
      "Once you place the order, our team will connect with you. At that time, you can share any changes or updates you’d like, and we’ll make sure to incorporate them.",
  },
];

const pageToPath: Record<StaticAppPage, string> = {
  home: "/",
  about: "/about",
  contact: "/contact",
  design: "/design",
  "design-book": "/design/book",
  blogs: "/blogs",
  faqs: "/faqs",
  login: "/login",
  dashboard: "/dashboard",
  "dashboard-orders": "/dashboard/orders",
  "dashboard-profile": "/dashboard/profile",
  "dashboard-saved": "/dashboard/saved",
  privacy: "/privacy",
  terms: "/terms",
  returns: "/returns",
};

const normalizePathname = (pathname: string) => {
  if (!pathname) {
    return "/";
  }
  if (pathname === "/") {
    return pathname;
  }
  return pathname.replace(/\/+$/, "") || "/";
};

const getPageFromPath = (pathname: string): AppPage => {
  const normalized = normalizePathname(pathname);
  if (normalized.startsWith("/occasions")) {
    return "occasion";
  }
  const match = (
    Object.entries(pageToPath) as Array<[StaticAppPage, string]>
  ).find(([, path]) => path === normalized);
  return match ? match[0] : "home";
};

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

function MobileActionBar({
  onDesignAlbum,
  onDesignBook,
}: MobileActionBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1b452f] bg-[#0f3725] px-4 py-3 shadow-[0_-6px_18px_rgba(0,0,0,0.15)] md:hidden"style={{fontFamily: '"Kanit", sans-serif',
  fontStyle: 'normal',
  fontSize: '16px',  justifyContent:'center' }}>
      <div className="mx-auto flex max-w-md items-center gap-5">
        <button
          type="button"
          onClick={onDesignBook}
          className="theme-btn"style={{fontSize:'10px'}}>
                                  Design Your Book{" "}
                                  <i className="fa fa-arrow-right"></i>

        </button>
        <button
          type="button"
          onClick={onDesignAlbum}
          className="theme-btn"style={{fontSize:'10px'}}>
          Design Your Album{" "}
                                  <i className="fa fa-arrow-right"></i>
        </button>
      </div>
    </div>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const activePage = useMemo(
    () => getPageFromPath(location.pathname),
    [location.pathname]
  );
  const [isChromeVisible, setChromeVisible] = useState(true);
  const [postLoginDestination, setPostLoginDestination] = useState<
    DesignDestination | null
  >(null);
  const [session, setSession] = useState<StoredUserSession | null>(() =>
    loadUserSession()
  );
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(0);

  const handleToggleFaq = (index: number) => {
    setActiveFaqIndex((prev) => (prev === index ? null : index));
  };

  const handleNavigate = useCallback(
    (page: StaticAppPage) => {
      if (page === "login" && session) {
        setInlineNotice("You are already Logged in");
        return;
      }
      const targetPath = pageToPath[page] ?? "/";
      navigate(targetPath);
      if (page !== "login") {
        setPostLoginDestination(null);
      }
    },
    [navigate, session]
  );

  const handleNavigatePath = useCallback(
    (path: string) => {
      navigate(path);
      setPostLoginDestination(null);
    },
    [navigate]
  );

  const handleRecipientSelect = useCallback(
    (recipient: string) => {
      if (!recipient) {
        return;
      }

      const normalizedRecipient = recipient.trim();
      if (!normalizedRecipient) {
        return;
      }

      if (session?.id) {
        logUserActivity(session.id, {
          activity: "recipient_selection",
          metadata: {
            recipient: normalizedRecipient,
          },
        });
        handleNavigate("design-book");
        return;
      }

      setPostLoginDestination("design-book");
      handleNavigate("login");
    },
    [handleNavigate, session, setPostLoginDestination]
  );

  const handleRequireLogin = useCallback(
    (destination: DesignDestination) => {
      const message =
        destination === "design"
          ? "Log in to access the album designer."
          : "Log in to access the book designer.";
      setPostLoginDestination(destination);
      setInlineNotice(message);
    },
    [setInlineNotice, setPostLoginDestination]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (activePage !== "design") {
      setChromeVisible(true);
    }
  }, [activePage]);

  useEffect(() => {
    setSession(loadUserSession());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }
    const handleStorage = () => {
      setSession(loadUserSession());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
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
      handleNavigate("dashboard");
    }
  }, [handleNavigate, postLoginDestination]);

  const handleLogout = useCallback(() => {
    clearUserSession();
    setSession(null);
    setPostLoginDestination(null);
    handleNavigate("home");
  }, [handleNavigate]);

  return (
    <div className="min-h-screen bg-[var(--color-page-bg)] text-[var(--color-text)] transition-colors pb-0 md:pb-0">
      {inlineNotice && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-[#d7e3db] bg-white px-4 py-3 text-sm font-semibold text-[#133a27] shadow-lg">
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
          onNavigatePath={handleNavigatePath}
          onRecipientSelect={handleRecipientSelect}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            <main id="home" className="relative  mainpagehome">
              {/* banner slider code start here */}
              <div className="hero-section">
                <Swiper
                  modules={[Navigation, Autoplay]}
                  slidesPerView={1}
                  loop={true}
                  autoplay={{ delay: 3000 }}
                  navigation={false} // hides arrow buttons
                  className="hero-slider2"
                >
                  <SwiperSlide>
                    <div className="hero-single">
                      <div className="container">
                        <div className="row align-items-center">
                          <div className="col-md-6 col-lg-6 ">
                            <div className="hero-content">
                              <h6 className="hero-sub-title">
                                Welcome To Stories For You!
                              </h6>
                              <h1 className="hero-title">
                                Your Moments, Your <br />Masterpiece
                              </h1>
                              <p>
                                Design a book that captures your memories, all in less than 10 minutes.
                              </p>
                              <div className="hero-btn">
                                <a href="/design/book" className="theme-btn">
                                  Design Your Book{" "}
                                  <i className="fa fa-arrow-right"></i>
                                </a>
                              </div>
                            </div>
                          </div>

                          <div className="col-md-6 col-lg-6 order-md-2 order-1">
                            <div className="hero-img">
                              <img src={designBookPreviewImage01} alt="slide1" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </SwiperSlide>

                  <SwiperSlide>
                    <div className="hero-single">
                      <div className="container">
                        <div className="row align-items-center">
                          <div className="col-md-6 col-lg-6 ">
                            <div className="hero-content">
                              <h6 className="hero-sub-title">
                                Welcome To Stories For You!
                              </h6>
                              <h1 className="hero-title">
                                Capture. Create. <br />Cherish.
                              </h1>
                              <p>
                                Turn precious memories into a timeless album in under 10 minutes.
                              </p>
                              <div className="hero-btn">
                                <a href="/design" className="theme-btn">
                                  Design Your Album{" "}
                                  <i className="fa fa-arrow-right"></i>
                                </a>
                              </div>
                            </div>
                          </div>

                          <div className="col-md-6 col-lg-6 order-md-2 order-1">
                            <div className="hero-img">
                              <img src={designBookPreviewImage02} alt="slide2" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </SwiperSlide>
                </Swiper>
              </div>

              {/* banner slider code end here */}

              {/* About us section code start here */}
              <section className="about-area py-120" id="homeaboutarea">
                <div className="container">
                  <div className="row align-items-center">
                    <div className="col-md-4">
                      <div className="about-left">
                        <div className="about-img">
                          <img
                            className="about-img-1"
                            src={designBookPreviewImage03}
                            alt=""
                          />
                        </div>
                      </div>
                    </div>
                    <div className="col-md-8">
                      <div className="about-right">
                        <div className="site-heading mb-3">
                          <span className="site-title-tagline">About Us</span>
                          <h2 className="site-title">
                            Where Memories Find a Home
                          </h2>
                          <span className="shadow-title">About</span>
                        </div>
                        <p className="about-text">
                          Photographs and stories aren’t just keepsakes, they’re
                          living moments, revealing who we are and what we hold
                          dear. From a parent’s proud smile to a child’s
                          infectious laugh, every layout is designed to turn
                          fleeting moments into timeless keepsakes you can
                          touch, share, and cherish.
                        </p>
                        <div className="about-list-wrapper">
                          <ul className="about-list list-unstyled">
                            <li>Personalized storybooks for your loved ones</li>
                            <li>
                              Perfect for birthdays, anniversaries, weddings,
                              baby milestones and more
                            </li>
                            <li>
                              Your story, your photos, your memories—preserved
                              beautifully.
                            </li>
                          </ul>
                        </div>
                        <a
                          href="/about"
                          className="theme-btn mt-4 theme-btn inline-flex items-center "
                        >
                          Discover More <i className="fa fa-arrow-right"></i>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* abiut us section codened here */}

              <div className="newsection">
                <section className="blog-area py-120  threePoint brandHighlights ">
                  <div className="container">
                    <div className="desktopContent">
                      <div className="row ">
                        <div className="col-md-4">
                          <div className="brandHighlightsSection first-right">
                            <div className="brandImage">
                              <div className="">
                                <picture>
                                  <i className="fas fa-tag fa-2x"></i>
                                </picture>
                              </div>
                            </div>
                            <div className="brandTitle">Pricing</div>
                            <div className="brandDescription desktop">
                              Starting from ₹2999/- and enjoy an exclusive 10% off on your first order!
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="brandHighlightsSection first-right">
                            <div className="brandImage">
                              <div className="">
                                <picture>
                                  <i className="fas fa-book fa-2x"></i>
                                </picture>
                              </div>
                            </div>
                            <div className="brandTitle">Book Sizes</div>
                            <div className="brandDescription desktop">
                             
                              8*8 Inches
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="brandHighlightsSection lastiem ">
                            <div className="brandImage">
                              <div className="">
                                <picture>
                                  <i className="fas fa-file-alt fa-2x "></i>
                                </picture>
                              </div>
                            </div>
                            <div className="brandTitle">No. of Pages</div>
                            <div className="brandDescription desktop">
                              20 to 30 pages suitable to your needs.
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <section className="py-120 bg albumsection akuSection">
                <div className="container mx-auto px-4">
                  <div className="row align-items-center">
                    <div className="col-md-8">
                      <div className="about-right">
                        <div className="site-heading mb-3">
                          <span className="site-title-tagline">Albums</span>
                          <h2 className="site-title">
                            Preserve More Than Just Pictures
                          </h2>
                          <span className="shadow-title">Albums</span>
                        </div>

                        <p className="about-text">
                          Our handcrafted albums bring your photos and memories
                          to life in a way that feels personal and lasting.
                          <br />
                          Whether it’s your wedding day, a milestone birthday, a
                          family holiday, or the little in-between moments that
                          mean the most, we design albums that are as beautiful
                          as the memories they hold.
                        </p>

                        <a
                          href="/design"
                          className="theme-btn inline-flex items-center mt-4 mb-4"
                        >
                          Design Your Album
                          <i className="fa fa-arrow-right ml-2"></i>
                        </a>
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="about-left">
                        <div className="about-img">
                          <img
                            className="about-img-1 w-full h-auto"
                            src={designBookPreviewImage04}
                            alt=""
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="feature-area bg-white  py-120">
                <div className="container">
                  <div className="row">
                    <div className="col-lg-6 mx-auto">
                      <div className="site-heading text-center">
                        <span className="site-title-tagline">Steps</span>
                        <h2 className="site-title">Your Memories, Our Craft</h2>
                        <span className="shadow-title">Steps</span>
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-4">
                      <div className="proccessbox">
                        <div className="proccessBoxImg">
                          <img
                            src={designBookPreviewImage05}
                            alt="Create Characters"
                          />
                        </div>
                        <div className="proccessBoxContent">
                          <h3>Share Your Moments</h3>
                          <p>
                            Send us your photos and captions about the moments
                            you want to preserve.{" "}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="proccessbox">
                        <div className="proccessBoxImg">
                          <img
                            src={designBookPreviewImage06}
                            alt="Create Characters"
                          />
                        </div>
                        <div className="proccessBoxContent">
                          <h3>We Design with Heart</h3>
                          <p>
                            Our team carefully arranges your memories into a
                            beautiful flow, adding layouts, colors, and details
                            that reflect the essence of your journey.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="proccessbox">
                        <div className="proccessBoxImg">
                          <img
                            src={designBookPreviewImage07}
                            alt="Create Characters"
                          />
                        </div>
                        <div className="proccessBoxContent">
                          <h3>Receive Your Masterpiece</h3>
                          <p>
                            A timeless creation to relive and share whenever you
                            wish.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* prefect for every relation */}

              <section className="cp-case-study3-area py-120">
                <div className="container11">
                  <div className="row justify-content-center">
                    <div className="col-lg-8 mx-auto">
                      <div className="site-heading mb-0 text-center">
                        <span className="site-title-tagline">
                          Perfect For Every Relationship
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="cp-case-study-inner mt-8">
                    <div className="swiper-container cp-case-study3-active">
                      <Swiper
                        // modules={[Navigation, Autoplay]}
                        modules={[Autoplay]}
                        loop={true}
                        speed={5000}
                        autoplay={{
                          delay: 0,
                          disableOnInteraction: false,
                          pauseOnMouseEnter: true,
                        }}
                        navigation={true}
                        spaceBetween={20}
                        slidesPerView={1}
                        breakpoints={{
                        
                          640: { slidesPerView: 2, spaceBetween: 28 },
                          1024: { slidesPerView: 3, spaceBetween: 20 },
                          1280: { slidesPerView: 4, spaceBetween: 30 },
                        }}
                        className="cp-case-study3-active"
                        style={{ transitionTimingFunction: "linear" }}
                      >
                        {relationshipSlides.map(
                          ({ src, label, desc }, index) => (
                            <SwiperSlide key={index}>
                              <div className="cp-case-study3-item">
                                <div className="cp-case-study3-img">
                                  <a href="#">
                                    <img
                                      src={src}
                                      alt={label}
                                      className="w-full"
                                    />
                                  </a>
                                </div>
                                <div className="cp-case-study3-content">
                                  <h3 className="cp-case-study3-title">
                                    <a href="#">{label}</a>
                                  </h3>
                                  <p className="cp-case-study3-text">{desc}</p>
                                </div>
                              </div>
                            </SwiperSlide>
                          )
                        )}
                      </Swiper>
                    </div>
                  </div>
                </div>
              </section>

              {/* end here */}

              {/* faqs section code start here */}

              <section className="faq-area py-120 bg-white py-16 px-4 sm:px-6">
                <div className="container mx-auto">
                  <div className="row justify-content-center">
                    <div className="col-lg-8">
                      <div className="faq-right text-center mb-5">
                        <div className="site-heading mb-3">
                          <span className="site-title-tagline">Faq's</span>
                          <h2 className="site-title my-3">
                            Questions? We’ve Got You Covered
                          </h2>
                          <span className="shadow-title">Faq's</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row justify-content-center mt-3">
                    <div className="col-md-10">
                      <div className="space-y-4">
                        {homeFaqs.map((faq, index) => {
                          const isActive = index === activeFaqIndex;
                          const answerId = `home-faq-panel-${index}`;
                          const triggerId = `home-faq-trigger-${index}`;

                          return (
                            <div
                              key={faq.question}
                              className={`rounded-[10px] border
                             border-[#efe9dd] bg-[#fdfbf6]
                              shadow-[0_10px_30px_rgba(17,51,35,0.08)] 
                              transition-shadow duration-300 ${
                                isActive
                                  ? "shadow-[0_14px_38px_rgba(17,51,35,0.15)]"
                                  : ""
                              }`}
                            >
                              <button
                                type="button"
                                id={triggerId}
                                aria-expanded={isActive}
                                aria-controls={answerId}
                                onClick={() => handleToggleFaq(index)}
                                className="flex w-full items-center gap-4 rounded-[6px] px-6 py-5 text-left sm:px-10"
                                style={{
                                  paddingTop: "5px",
                                  paddingBottom: "5px",
                                }}
                              >
                                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[#f0e7cf] text-lg font-semibold text-[#133a27]">
                                  ?
                                </span>
                                <span className="flex-1 text-left text-lg font-semibold text-[#133a27]"style={{  borderRadius: "8px",
    background: "transparent",
    fontWeight: 640,
    fontFamily: "'Playfair Display', serif",
    fontSize: "18px",
    color: "#133a27",
    boxShadow: "none",
    padding: "7px 20px",
    cursor: "pointer",}}>
                                  {faq.question}
                                </span>
                                <ChevronDown
                                  className={`h-5 w-5 flex-shrink-0 text-[#133a27] transition-transform duration-300 ${
                                    isActive ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                              <div
                                id={answerId}
                                role="region"
                                aria-labelledby={triggerId}
                                aria-hidden={!isActive}
                                className={`px-6 pt-1 pb-1 text-sm leading-relaxed text-[#6b7f7a] sm:px-10 ${
                                  isActive ? "block" : "hidden"
                                }`}
                              ><p>
                                {faq.answer}
                              </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="faq-right mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => handleNavigate("contact")}
                      className="theme-btn mt-3"
                    >
                      Ask Your Question <i className="fa fa-arrow-right"></i>
                    </button>
                  </div>
                </div>
              </section>

              {/* faqs section code end here */}

              <section
                className="blog-area py-120 threePoint brandHighlights"
                style={{ paddingTop: "2.5rem", paddingBottom: "3.5rem" }}
              >
                <div className="container">
                  <div className="row">
                    <div className="col-md-10 mx-auto">
                      <div className="site-heading text-center">
                        <h2 className="site-title" style={{ color: "#133a27" }}>
                          Because Your Story Deserves the Best
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="desktopContent mt-4">
                    <div className="row ">
                      <div className="col-md-4">
                        <div className="brandHighlightsSection first-right">
                          <div className="brandImage">
                            <div className="">
                              <picture>
                                <img
                                  src={Icon1}
                                  alt="Create Icon"
                                  className="img-fluid"
                                />
                              </picture>
                            </div>
                          </div>
                          <div className="brandTitle">Create your way</div>
                          <div className="brandDescription desktop">
                            Bring your memories to life—make something special
                            in minutes or personalize every detail, just the way
                            you like.
                          </div>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="brandHighlightsSection first-right">
                          <div className="brandImage">
                            <div className="">
                              <picture>
                                <img
                                  src={Icon2}
                                  alt="Happiness Icon"
                                  className="img-fluid"
                                />
                              </picture>
                            </div>
                          </div>
                          <div className="brandTitle">
                            100% happiness guaranteed
                          </div>
                          <div className="brandDescription desktop">
                            Your joy matters most to us—we’ll make sure every
                            book feels perfect until you’re truly happy.
                          </div>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="brandHighlightsSection ">
                          <div className="brandImage">
                            <div className="">
                              <picture>
                                <img
                                  src={Icon3}
                                  alt="Quality Icon"
                                  className="img-fluid"
                                />
                              </picture>
                            </div>
                          </div>
                          <div className="brandTitle">Quality you can see</div>
                          <div className="brandDescription desktop">
                            From thoughtful design to premium printing in India,
                            our care shows in every page you hold.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </main>
          }
        />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/design"
          element={
            <RequireAuth
              session={session}
              onRequireLogin={() => handleRequireLogin("design")}
            >
              <DesignAlbumPage
                onNavigateHome={() => handleNavigate("home")}
                onChromeVisibilityChange={setChromeVisible}
              />
            </RequireAuth>
          }
        />
        <Route
          path="/design/book"
          element={
            <RequireAuth
              session={session}
              onRequireLogin={() => handleRequireLogin("design-book")}
            >
              <DesignBookPage onNavigateHome={() => handleNavigate("home")} />
            </RequireAuth>
          }
        />
        <Route
          path="/design/book/preview"
          element={
            <RequireAuth
              session={session}
              onRequireLogin={() => handleRequireLogin("design-book")}
            >
              <BookPrintPreviewPage />
            </RequireAuth>
          }
        />
        <Route path="/occasions/:slug" element={<DynamicOccasionPage />} />
        <Route
          path="/occasions/birthday/questionnaire"
          element={
            <BirthdayQuestionnairePage
              onDesignBook={() => handleNavigate("design-book")}
            />
          }
        />
        <Route
          path="/occasions/anniversary/questionnaire"
          element={
            <AnniversaryQuestionnairePage
              onDesignBook={() => handleNavigate("design-book")}
            />
          }
        />
        <Route
          path="/occasions/wedding/questionnaire"
          element={
            <WeddingQuestionnairePage
              onDesignBook={() => handleNavigate("design-book")}
            />
          }
        />
        <Route
          path="/blogs"
          element={<BlogsPage onNavigateHome={() => handleNavigate("home")} />}
        />
        <Route
          path="/faqs"
          element={<FaqsPage onNavigateHome={() => handleNavigate("home")} />}
        />
        <Route
          path="/login"
          element={
            <LoginPage
              onNavigateHome={() => handleNavigate("home")}
              onLoginSuccess={handleLoginSuccess}
            />
          }
        />
        <Route
          path="/dashboard"
          element={
            <UserDashboardPage
              onNavigateHome={() => handleNavigate("home")}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/profile"
          element={
            <UserProfilePage
              onNavigateHome={() => handleNavigate("home")}
              onNavigateDashboard={() => handleNavigate("dashboard")}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/orders"
          element={
            <OrdersPage
              onNavigateHome={() => handleNavigate("home")}
              onNavigateDashboard={() => handleNavigate("dashboard")}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/dashboard/saved"
          element={
            <SavedProjectPage
              onNavigateHome={() => handleNavigate("home")}
              onNavigateDashboard={() => handleNavigate("dashboard")}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/privacy"
          element={
            <PrivacyPolicyPage onNavigateHome={() => handleNavigate("home")} />
          }
        />
        <Route
          path="/terms"
          element={
            <TermsConditionsPage
              onNavigateHome={() => handleNavigate("home")}
            />
          }
        />
        <Route
          path="/returns"
          element={
            <ReturnPolicyPage onNavigateHome={() => handleNavigate("home")} />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {isChromeVisible && <Footer />}
      {isChromeVisible &&
        activePage !== "design" &&
        activePage !== "design-book" && (
        <MobileActionBar
          onDesignAlbum={() => handleNavigate("design")}
          onDesignBook={() => handleNavigate("design-book")}
        />
      )}
    </div>
  );
}

export default App;
