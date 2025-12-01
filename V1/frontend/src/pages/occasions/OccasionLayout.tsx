import { cloneElement, isValidElement, ReactElement, useEffect, useState, CSSProperties } from 'react';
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

const defaultIcons: ReactElement[] = [
  <UploadCloud key="upload" size={20} />,
  <Sparkles key="sparkle" size={20} />,
  <BookOpen key="book" size={20} />,
];

const cardSpacingStyles: CSSProperties[] = [
  { marginTop: '5rem' },
  { marginBottom: '5rem' },
  { marginTop: '5rem' },
];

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
      <section className="relative overflow-hidden ">
        <img
          src={hero.backgroundImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 " style={{ position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  background: "rgba(2, 1, 1, 0.7)",
  zIndex: 0 }} />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:py-24">
          
          <h1 className="max-w-3xl text-3xl font-serif text-white sm:text-4xl lg:text-5xl"style={{marginLeft:"-13%"}}>
            {hero.bannerTitle || hero.title}
          </h1>
          <p className="max-w-2xl text-sm text-slate-100 sm:text-base"style={{marginLeft:"-13%"}}>{hero.description}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onPrimaryCta}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#133a27] shadow transition hover:-translate-y-0.5 hover:bg-[#f4efdc]" style={{
  fontSize: "16px",
    color: "#ffffff",
    fontWeight: 500,
    padding: "15px 20px 15px 25px",
    transition: "all 0.5s",
    textTransform: "capitalize",
    position: "relative",
    cursor: "pointer",
    textAlign: "center",
    border: "none",
    borderRadius: "50px",
    background: "#23231e",
    boxShadow: "0 3px 24px rgb(0 0 0 / 10%)",
}}
            >
              {hero.primaryCtaLabel}
              <ArrowRight size={18} />
            </button>
            
          </div>
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-[100rem] px-4 sm:px-6"style={{marginTop: "0rem", paddingLeft: "0rem", paddingRight: "0rem"}}>
        <div className="rounded-1xl bg-white shadow-xl shadow-[#133a27]/10">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center"style={{marginLeft: "2rem",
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
                          ? 'border-[#133a27] shadow'
                          : 'border-[#e0eadf] hover:border-[#133a27]'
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-[#133a27] p-3 text-white shadow hover:bg-[#0f2a20]"
                  >
                    <ArrowLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next slide"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-[#133a27] p-3 text-white shadow hover:bg-[#0f2a20]"
                  >
                    <ArrowRight size={22} />
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-center gap-4  lg:px-8" style={{marginTop:"3rem", paddingLeft:"0rem", paddingRight:"7rem"}} >
              <div className="flex items-center gap-2">
                
                <h3 className="text-xs font-semiitalic uppercase tracking-[0.3em] text-[#6b7f7a]"style={{
  textTransform: "capitalize",
  letterSpacing: "2px",
  fontSize: "22px",
  color: "#23231e",
  position: "relative",
  fontFamily: "Pacifico, cursive"
}}>Crafted With Love</h3>
              </div>
              <h2 className="text-4xl font-serif text-[#133a27]"style={{
  fontWeight: 500,
  textTransform: "capitalize",
  fontSize: "36px",
  color: "#133a27",
  marginTop: "3px",
  marginBottom: "0",
  letterSpacing: "1.5px",
}}>{feature.title}</h2>
              <p className="text-sm text-[#6b7f7a]"style={{ fontSize: "1rem", lineHeight: "1.5rem"}}>{feature.description}</p>
              <div className="flex flex-wrap gap-4 pt-2"style={{paddingBottom:"3rem"}}>
                <button
                  type="button"
                  onClick={onPrimaryCta}
                  className="inline-flex items-center gap-2 rounded-full bg-[#133a27] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#0f2a20]"
                >
                  Design Your Story
                  <ArrowRight size={16} />
                </button>
                {onSecondaryCta && (
                  <button
                    type="button"
                    onClick={onSecondaryCta}
                    className="inline-flex items-center gap-2 rounded-full border border-[#133a27] px-6 py-3 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:bg-[#f4f8f4]"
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

        

<section className="bg-[#f5eedc] pt-20 pb-10"style={{paddingTop:"4rem", paddingBottom:"0rem"}}>
  <div className="mx-auto max-w-7xl px-4 sm:px-6">
    <div className="grid gap-12 lg:grid-cols-[3fr_7fr] lg:items-start"style={{marginLeft:"-6%", marginRight:"-7%"}}>

      {/* LEFT SIDE TEXT */}
      <div className="space-y-6">
        <h3
          className="text-lg font-semiitalic uppercase tracking-[0.4em]"
          style={{
            textTransform: "capitalize",
            letterSpacing: "2px",
            fontSize: "22px",
            color: "#23231e",
            fontFamily: "Pacifico, cursive",
          }}
        >
          How Love Flows
        </h3>

        <h3
          className="text-4xl font-serif text-[#133a27] sm:text-5xl"
          style={{
            fontWeight: 500,
            textTransform: "capitalize",
            fontSize: "36px",
            color: "#133a27",
            letterSpacing: "1.5px",
          }}
        >
          How It Works
        </h3>

        <p className="max-w-lg text-base leading-relaxed text-[#5b6861]">
          Simply share your photos, words, and special memories with us, and our team will thoughtfully design them into a storybook or album.
        </p>
      </div>

      {/* RIGHT SIDE BOXES */}
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step, index) => {
          const iconElement = step.icon ?? defaultIcons[index % defaultIcons.length];
          const spacingStyle = cardSpacingStyles[index] ?? {};

          return (
            <article
              key={step.title}
              className="flex flex-col justify-between rounded-[28px] p-6 text-white shadow-xl transition-all hover:-translate-y-2"
              style={{
                ...spacingStyle,
                backgroundColor: step.accentColor,
                boxShadow: `0 20px 40px -15px ${step.accentColor}60`,
              }}
            >
              <div className="flex items-center justify-between">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#133a27] shadow"
                >
                  <span className="text-xl">
                    {isValidElement(iconElement)
                      ? cloneElement(iconElement, {  })
                      : iconElement}
                  </span>
                </div>

              </div>

              <div className="mt-6 space-y-3">
                <h4 className="text-xl font-semibold">{step.title}</h4>
                <p className="text-sm leading-relaxed text-white/90">
                  {step.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

    </div>
  </div>
</section>


      {faqs?.length ? (
        <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6"style={{marginTop: "4rem"}}>
          <header className="text-center mb-8">
            <h3 className="text-xs font-semiitalic uppercase tracking-[0.3em] text-[#6b7f7a]" style={{
    textTransform: "capitalize",
    letterSpacing: "2px",
    fontSize: "22px",
    color: "#23231e",
    position: "relative",
    fontFamily: '"Pacifico", cursive',
  }}>Faq's</h3>
            <h3 className="mt-3 text-3xl font-serif text-[#133a27]">Your Questions, Answered With Love</h3>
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
                    <span className="text-base font-semibold text-[#133a27]">{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-[#133a27] transition-transform ${isActive ? 'rotate-180' : ''}`}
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
         <div className="text-center mt-10">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 rounded-full border border-black bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-black/80"
              >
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
