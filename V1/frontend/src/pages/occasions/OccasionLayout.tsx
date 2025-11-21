import { ReactNode, cloneElement, isValidElement, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Sparkles, UploadCloud } from 'lucide-react';

type StepCard = {
  title: string;
  description: string;
  accentColor: string;
  icon?: ReactNode;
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
    eyebrow: string;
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

const defaultIcons = [<UploadCloud key="upload" size={20} />, <Sparkles key="sparkle" size={20} />, <BookOpen key="book" size={20} />];

export const OccasionLayout = ({ content, onPrimaryCta, onSecondaryCta }: OccasionLayoutProps) => {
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
    <main className="bg-[#ffffff] pb-20 text-[#1a4d3a]">
      <section className="relative overflow-hidden bg-[#1a4d3a]">
        <img
          src={hero.backgroundImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a4d3a]/80 via-[#1a4d3a]/70 to-transparent" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:py-24">
          
          <h1 className="max-w-3xl text-3xl font-serif text-white sm:text-4xl lg:text-5xl">
            {hero.bannerTitle || hero.title}
          </h1>
          <p className="max-w-2xl text-sm text-slate-100 sm:text-base">{hero.description}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onPrimaryCta}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#1a4d3a] shadow transition hover:-translate-y-0.5 hover:bg-[#f5f1e8]" style={{
  fontSize: "16px",
  color: "#ffffff",
  fontWeight: 500,
  padding: "6px 6px 6px 25px",
  transition: "all 0.5s",
  textTransform: "capitalize",
  position: "relative",
  cursor: "pointer",
  textAlign: "center",
  border: "none",
  borderRadius: "50px",
  background: "#23231e",
  boxShadow: "0 3px 24px rgba(0, 0, 0, 0.1)",
}}
            >
              {hero.primaryCtaLabel}
              <ArrowRight size={18} />
            </button>
            
          </div>
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-[100rem] px-4 sm:px-6"style={{marginTop: "0rem", paddingLeft: "0rem", paddingRight: "0rem"}}>
        <div className="rounded-1xl bg-white shadow-xl shadow-[#1a4d3a]/10">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center"style={{marginLeft: "5rem",
    marginRight: "0rem"}}>
            <div className="rounded-3xl bg-white p-6 lg:p-8">
              <div className="flex gap-6">
                <div className="flex w-32 flex-col gap-4">
                  {gallerySlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveGalleryIndex(index)}
                      className={`h-24 w-full overflow-hidden rounded-2xl border transition focus-visible:outline focus-visible:outline-2 ${
                        index === activeGalleryIndex
                          ? 'border-[#1a4d3a] shadow'
                          : 'border-[#e0eadf] hover:border-[#1a4d3a]'
                      }`}
                    >
                      <img src={slide.image} alt={slide.alt} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 overflow-hidden rounded-3xl" style={{marginBottom: "-1rem"}}>
                  <img
                    src={activeSlide?.image ?? feature.mainImage}
                    alt={activeSlide?.alt ?? feature.title}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous slide"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-[#1a4d3a] p-3 text-white shadow hover:bg-[#0f2a20]"
                  >
                    <ArrowLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-[#1a4d3a] p-3 text-white shadow hover:bg-[#0f2a20]"
                  >
                    <ArrowRight size={22} />
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-center gap-4  lg:px-8" style={{marginTop:"3rem", paddingLeft:"0rem", paddingRight:"7rem"}} >
              <div className="flex items-center gap-2">
                
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#6b7f7a]"style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive"
}}>Crafted With Love</p>
              </div>
              <h2 className="text-4xl font-serif text-[#1a4d3a]"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "3px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}>{feature.title}</h2>
              <p className="text-sm text-[#6b7f7a]"style={{ fontSize: "1rem", lineHeight: "1.5rem"}}>{feature.description}</p>
              <div className="flex flex-wrap gap-4 pt-2"style={{paddingBottom:"14rem"}}>
                <button
                  type="button"
                  onClick={onPrimaryCta}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1a4d3a] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#0f2a20]"
                >
                  Design Your Story
                  <ArrowRight size={16} />
                </button>
                {onSecondaryCta && (
                  <button
                    type="button"
                    onClick={onSecondaryCta}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1a4d3a] px-6 py-3 text-sm font-semibold text-[#1a4d3a] transition hover:-translate-y-0.5 hover:bg-[#f4f8f4]"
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

        <section
          className="mt-16 bg-[#f5eedc]"
          style={{
            marginTop: '0rem',
          }}
        >
          <div
            className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20"
            style={{
              paddingLeft: '0.5rem',
              paddingRight: '4.5rem',
              paddingTop: '5rem',
              paddingBottom: '2rem',
            }}
          >
            <div
              className="grid gap-10 lg:grid-cols-[3fr_7fr] lg:items-start"
              style={{
                marginRight: '-8rem',
                marginLeft: '-4rem',
              }}
            >
              <div className="space-y-6 lg:pr-8" style={{ paddingBottom: '2rem' }}>
                <p
                  className="text-lg font-semibold uppercase tracking-[0.4em]"
                  style={{
                    textTransform: 'capitalize',
                    letterSpacing: '2px',
                    fontSize: '22px',
                    color: '#23231e',
                    position: 'relative',
                    fontFamily: 'Pacifico, cursive',
                  }}
                >
                  How Love Flows
                </p>
                <h3
                  className="text-4xl font-serif text-[#133a27] sm:text-5xl"
                  style={{
                    fontWeight: 500,
                    textTransform: 'capitalize',
                    fontSize: '36px',
                    color: '#133a27',
                    marginTop: '3px',
                    marginBottom: '0',
                    letterSpacing: '1.5px',
                  }}
                >
                  How It Works
                </h3>
                <p className="max-w-lg text-base leading-relaxed text-[#5b6861]">
                  Simply share your photos, words, and special memories with us, and our team will thoughtfully design
                  them into a storybook or album that mirrors the warmth of your love.
                </p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {steps.map((step, index) => {
                  const iconElement = step.icon ?? defaultIcons[index % defaultIcons.length];
                  return (
                    <article
                      key={step.title}
                      className="flex h-full flex-col justify-between rounded-[28px] p-6 text-white shadow-[0_25px_45px_-20px_rgba(0,0,0,0.75)] transition hover:-translate-y-0.5 hover:shadow-[0_30px_55px_-25px_rgba(0,0,0,0.6)]"
                      style={{
                        backgroundColor: step.accentColor,
                        boxShadow: `0 24px 50px -30px ${step.accentColor}aa`,
                        ...(index === 0 || index === 2 ? { marginTop: '50%' } : index === 1 ? { marginBottom: '50px' } : {}),
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#133a27]"
                          style={{ boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.35)' }}
                        >
                          <span className="text-xl" style={{ color: '#133a27' }}>
                            {isValidElement(iconElement) ? cloneElement(iconElement, { size: 18 }) : iconElement}
                          </span>
                        </div>
                        <span className="text-xs font-semibold tracking-[0.4em] text-white/80">Step {index + 1}</span>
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
        <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6"style={{marginTop: "9rem"}}>
          <header className="text-center mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#6b7f7a]">FAQs</p>
            <h3 className="mt-3 text-3xl font-serif text-[#1a4d3a]">Your Questions, Answered With Love</h3>
          </header>
          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isActive = index === activeFaqIndex;
              const answerId = `occasion-faq-${faq.id}`;
              return (
                <div
                  key={faq.id}
                  className={`rounded-3xl border border-[#e0eadf] bg-white px-5 py-4 shadow transition ${isActive ? 'shadow-lg' : ''}`}
                >
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 text-left"
                    onClick={() => setActiveFaqIndex(isActive ? null : index)}
                    aria-expanded={isActive}
                    aria-controls={answerId}
                  >
                    <span className="text-base font-semibold text-[#1a4d3a]">{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-[#1a4d3a] transition-transform ${isActive ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <div
                    id={answerId}
                    role="region"
                    aria-hidden={!isActive}
                    className={`mt-3 text-sm text-[#6b7f7a] ${isActive ? 'block' : 'hidden'}`}
                  >
                    {faq.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
};

export default OccasionLayout;
