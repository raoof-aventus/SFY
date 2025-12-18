import { cloneElement, isValidElement, ReactElement, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Sparkles, UploadCloud } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
type StepCard = {
  title: string;
  description: string;
  accentColor: string;
  icon?: ReactElement;
};

type GallerySlide = {
  id: string;
  image: string;
  alt: string;
};

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
};

type OccasionContent = {
  hero: {
    eyebrow: string;
    bannerTitle?: string;
    title: string;
    description: string;
    backgroundImage: string;
    primaryCtaLabel: string;
  };
  feature: {
    eyebrow?: string;
    title: string;
    description: string;
    mainImage: string;
    gallery: GallerySlide[];
  };
  steps: StepCard[];
  faqs?: FaqEntry[];
};

type OccasionLayoutProps = {
  content: OccasionContent;
  onPrimaryCta: () => void;
  onSecondaryCta?: () => void;
};

const defaultIcons: ReactElement[] = [
  <UploadCloud key="upload" size={20} />,
  <Sparkles key="sparkle" size={20} />,
  <BookOpen key="book" size={20} />,
];

const cardSpacingClasses = ['lg:mt-20', 'lg:mb-20', 'lg:mt-20'];

export const OccasionLayout = ({ content, onPrimaryCta, onSecondaryCta }: OccasionLayoutProps) => {
  const navigate = useNavigate();
  const { hero, feature, steps, faqs } = content;
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(faqs?.length ? 0 : null);
  const gallerySlides = feature.gallery;
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);

  useEffect(() => {
    if (!gallerySlides.length) {
      setActiveGalleryIndex(0);
      return;
    }
    setActiveGalleryIndex((prevIndex) => Math.min(prevIndex, gallerySlides.length - 1));
  }, [gallerySlides.length]);

  useEffect(() => {
    setActiveFaqIndex(faqs?.length ? 0 : null);
  }, [faqs?.length]);

  const handlePrevSlide = () => {
    if (!gallerySlides.length) return;
    setActiveGalleryIndex((prevIndex) => (prevIndex - 1 + gallerySlides.length) % gallerySlides.length);
  };

  const handleNextSlide = () => {
    if (!gallerySlides.length) return;
    setActiveGalleryIndex((prevIndex) => (prevIndex + 1) % gallerySlides.length);
  };

  const activeSlide = gallerySlides[activeGalleryIndex] ?? gallerySlides[0];

  return (
    <main className="bg-[#ffffff] pb-20 text-[#133a27]">
      <section className="relative isolate overflow-hidden">
        <img
          src={hero.backgroundImage}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 -z-10 bg-[#020101]/70" />
        <div className="relative flex min-h-[420px] w-full flex-col items-start justify-center gap-6 px-4 py-16 text-left sm:px-6 sm:py-20 lg:min-h-[520px] lg:px-8 lg:py-24 ">
          {hero.eyebrow ? (
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-100 "style={{display:"none"}}>
              {hero.eyebrow}
            </span>
          ) : null}
          <h1 className="w-full text-3xl font-serif text-white sm:text-4xl lg:text-5xl">
            {hero.bannerTitle || hero.title}
          </h1>
          
          <p className="max-w-2xl text-sm text-slate-100 sm:text-base">{hero.description}</p>
          <div className="d-flex gap-3 align-items-center flex-wrap design-btn-mobile">
    <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
            <button
              type="button"
              onClick={onPrimaryCta}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-transparent bg-[#23231e] px-6 py-3 text-base font-medium capitalize text-white shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#2f2f29] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23231e] sm:w-auto sm:px-8 sm:py-3.5"
            >
              {hero.primaryCtaLabel}
              <ArrowRight size={18} />
            </button>
             <a
    className="theme-btn theme-btn-one w-100 w-md-auto"
    href="/design"
    data-aos="zoom-in"
  >
    Design Your Album <i className="fa fa-arrow-right"></i>
  </a>
          </div>

 
</div>

        </div>
      </section>

      <section className="mx-auto akuDnone">
        <div className="container"style={{padding:"4rem"}}>
          <div className="row">
            <div className="col-md-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="order-2 flex w-full gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:order-1 sm:w-24 sm:flex-col sm:gap-4 sm:overflow-visible sm:snap-none">
                  {gallerySlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveGalleryIndex(index)}
                      className={`h-20 min-w-[5.5rem] snap-start overflow-hidden rounded-2xl border transition focus-visible:outline focus-visible:outline-2 sm:h-24 sm:min-w-0 sm:w-full ${
                        index === activeGalleryIndex
                          ? 'border-[#133a27] shadow'
                          : 'border-[#e0eadf] hover:border-[#133a27]'
                      }`}
                    >
                      <img src={slide.image} alt={slide.alt} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="order-1 relative aspect-[4/3] w-full overflow-hidden rounded-2xl sm:order-2 sm:aspect-auto sm:flex-1 sm:rounded-3xl">
                  <img
                    src={activeSlide?.image ?? feature.mainImage}
                    alt={activeSlide?.alt ?? feature.title}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-[#133a27] p-2 text-white shadow transition hover:bg-[#0f2a20] sm:p-3"
                  >
                    <ArrowLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-[#133a27] p-2 text-white shadow transition hover:bg-[#0f2a20] sm:p-3"
                  >
                    <ArrowRight size={22} />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="col-md-6 ">
              <div className="flex items-center justify-center gap-2 lg:justify-start">
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-[#6b7f7a] sm:text-base">
                  {feature.eyebrow || 'Crafted With Love'}
                </h3>
              </div>
              <h2 className="text-3xl font-serif text-[#133a27] sm:text-4xl">{feature.title}</h2>
              <p className="text-base leading-relaxed text-[#6b7f7a] sm:text-lg">{feature.description}</p>
              <div className="flex w-full flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={onPrimaryCta}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#133a27] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#0f2a20] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133a27] sm:w-auto"
                >
                  Design Your Story
                  <ArrowRight size={16} />
                </button>
                {onSecondaryCta && (
                  <button
                    type="button"
                    onClick={onSecondaryCta}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#133a27] px-6 py-3 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:bg-[#f4f8f4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#133a27] sm:w-auto"
                  >
                    Design Your Album
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>

            
          </div>
        </div>
      </section>

      <section className="bg-[#f5eedc] py-16 sm:py-20"style={{paddingTop:"5rem", paddingBottom:"1rem"}}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"style={{maxWidth:'85rem'}}>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] lg:items-start">
            <div className="space-y-6 text-center lg:text-left">
              <h3
                className=""
                style={{  letterSpacing: "1px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: '"Pacifico", cursive', }}
              >
                How Love Flows
              </h3>

              <h3 className="text-3xl font-serif font-medium capitalize text-[#133a27] sm:text-4xl lg:text-5xl">
                How It Works
              </h3>

              <p className="mx-auto max-w-xl text-base leading-relaxed text-[#5b6861] sm:text-lg lg:mx-0">
                Simply share your photos, words, and special memories with us, and our team will thoughtfully design
                them into a storybook or album.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {steps.map((step, index) => {
                const iconElement = step.icon ?? defaultIcons[index % defaultIcons.length];
                const spacingClass = cardSpacingClasses[index] ?? '';

                return (
                  <article
                    key={step.title}
                    className={`flex flex-col justify-between rounded-[28px] p-6 text-white shadow-xl transition-all hover:-translate-y-2 ${spacingClass}`}
                    style={{
                      backgroundColor: step.accentColor,
                      boxShadow: `0 20px 40px -15px ${step.accentColor}60`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#133a27] shadow">
                        <span className="text-xl">
                          {isValidElement(iconElement) ? cloneElement(iconElement, {}) : iconElement}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 space-y-3">
                      <h4 className="text-xl font-semibold">{step.title}</h4>
                      <p className="text-sm leading-relaxed text-white/90">{step.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>


      {faqs?.length ? (
        <section className="mx-auto mt-16 w-full max-w-5xl px-4 sm:px-6 lg:px-0">
          <header className="mb-8 text-center">
            <h3
              className="site-title-tagline"
              style={{ fontFamily: '"Pacifico", cursive' }}
            >
              Faq's
            </h3>
            <h3 className="site-title my-3">Your Questions, Answered With Love</h3>
          </header>
          <div className="space-y-4">
  {faqs.map((faq, index) => {
    const isActive = index === activeFaqIndex;
    const answerId = `occasion-faq-${faq.id}`;
    const triggerId = `occasion-faq-trigger-${faq.id}`;

    return (
      <div
        key={faq.id}
        className={`rounded-[10px] border border-[#efe9dd] bg-[#fdfbf6]
        shadow-[0_10px_30px_rgba(17,51,35,0.08)] transition-shadow duration-300
        ${isActive ? "shadow-[0_14px_38px_rgba(17,51,35,0.15)]" : ""}`}
      >
        <button
          type="button"
          id={triggerId}
          aria-expanded={isActive}
          aria-controls={answerId}
          onClick={() => setActiveFaqIndex(isActive ? null : index)}
          className="flex w-full items-center gap-4 rounded-[6px] px-6 py-5 text-left sm:px-10"
          style={{ paddingTop: "5px", paddingBottom: "5px" }}
        >
          {/* ICON CIRCLE */}
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[#f0e7cf] text-lg font-semibold text-[#133a27]">
            ?
          </span>

          {/* QUESTION TEXT */}
          <span
            className="flex-1 text-left text-lg font-semibold text-[#133a27]"
            style={{
              borderRadius: "8px",
              background: "transparent",
              fontWeight: 640,
              fontFamily: "'Playfair Display', serif",
              fontSize: "18px",
              color: "#133a27",
              boxShadow: "none",
              padding: "7px 20px",
              cursor: "pointer",
            }}
          >
            {faq.question}
          </span>

          {/* ARROW ICON */}
          <ChevronDown
            className={`h-5 w-5 flex-shrink-0 text-[#133a27] transition-transform duration-300 ${
              isActive ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* ANSWER PANEL */}
        <div
          id={answerId}
          aria-labelledby={triggerId}
          aria-hidden={!isActive}
          className={`px-6 pt-1 pb-1 text-sm leading-relaxed text-[#6b7f7a] sm:px-10 ${
            isActive ? "block" : "hidden"
          }`}
        >
          <p>{faq.answer}</p>
        </div>
      </div>
    );
  })}
</div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-black/80 sm:w-auto"
            style={{fontFamily: "Kanit, sans-serif", fontSize: "16px"}}>
              Ask Your Question
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
};

export default OccasionLayout;
