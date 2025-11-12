import { ReactNode } from 'react';
import { ArrowRight, BookOpen, Heart, Sparkles, UploadCloud } from 'lucide-react';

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

type OccasionContent = {
  hero: {
    eyebrow: string;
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
};

type OccasionLayoutProps = {
  content: OccasionContent;
  onPrimaryCta: () => void;
  onSecondaryCta?: () => void;
};

const defaultIcons = [<UploadCloud key="upload" size={20} />, <Sparkles key="sparkle" size={20} />, <BookOpen key="book" size={20} />];

export const OccasionLayout = ({ content, onPrimaryCta, onSecondaryCta }: OccasionLayoutProps) => {
  const { hero, feature, steps } = content;

  return (
    <main className="bg-[#f5f1e8] pb-20 text-[#1a4d3a]">
      <section className="relative overflow-hidden bg-[#1a4d3a]">
        <img
          src={hero.backgroundImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a4d3a]/80 via-[#1a4d3a]/70 to-transparent" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 lg:py-24">
          <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <Heart size={14} />
            {hero.eyebrow}
          </p>
          <h1 className="max-w-3xl text-3xl font-serif text-white sm:text-4xl lg:text-5xl">{hero.title}</h1>
          <p className="max-w-2xl text-sm text-slate-100 sm:text-base">{hero.description}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onPrimaryCta}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#1a4d3a] shadow transition hover:-translate-y-0.5 hover:bg-[#f5f1e8]"
            >
              {hero.primaryCtaLabel}
              <ArrowRight size={18} />
            </button>
            {onSecondaryCta && (
              <button
                type="button"
                onClick={onSecondaryCta}
                className="inline-flex items-center gap-2 rounded-full border border-white/60 px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-white/10"
              >
                Design Your Album
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[320px_1fr] lg:items-center">
        <div className="flex flex-col gap-4">
          {feature.gallery.map((slide) => (
            <div
              key={slide.id}
              className="group flex items-center gap-3 rounded-3xl border border-[#e0eadf] bg-white p-3 shadow transition hover:-translate-y-0.5 hover:border-[#1a4d3a]"
            >
              <div className="h-14 w-14 overflow-hidden rounded-2xl">
                <img src={slide.image} alt={slide.alt} className="h-full w-full object-cover" />
              </div>
              <p className="text-xs font-semibold text-[#1a4d3a]">{slide.alt}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 rounded-3xl border border-[#e0eadf] bg-white p-6 shadow-xl shadow-[#1a4d3a]/10 lg:grid-cols-[1.1fr_1fr] lg:p-8">
          <div className="overflow-hidden rounded-3xl">
            <img src={feature.mainImage} alt={feature.title} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-center gap-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6b7f7a]">{feature.eyebrow}</p>
            <h2 className="text-2xl font-serif text-[#1a4d3a]">{feature.title}</h2>
            <p className="text-sm text-[#6b7f7a]">{feature.description}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onPrimaryCta}
                className="inline-flex items-center gap-2 rounded-full bg-[#1a4d3a] px-5 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#0f2a20]"
              >
                Design Your Story
                <ArrowRight size={16} />
              </button>
              {onSecondaryCta && (
                <button
                  type="button"
                  onClick={onSecondaryCta}
                  className="inline-flex items-center gap-2 rounded-full border border-[#1a4d3a] px-5 py-2 text-xs font-semibold text-[#1a4d3a] transition hover:-translate-y-0.5 hover:bg-[#f4f8f4]"
                >
                  Design Your Album
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6">
        <header className="text-center">
          <h3 className="font-serif text-3xl text-[#1a4d3a]">How Love Flows</h3>
          <p className="mt-3 text-sm text-[#6b7f7a]">
            In just a few steps your treasured memories become a keepsake filled with heart and colour.
          </p>
        </header>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {steps.map((step, index) => (
            <article
              key={step.title}
              className="relative rounded-3xl border border-transparent bg-white p-6 shadow-lg shadow-[#1a4d3a]/10 transition hover:-translate-y-0.5 hover:shadow-xl"
              style={{ boxShadow: `0 12px 24px -10px ${step.accentColor}45` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full text-white" style={{ backgroundColor: step.accentColor }}>
                {step.icon ?? defaultIcons[index % defaultIcons.length]}
              </div>
              <h4 className="mt-4 text-lg font-semibold text-[#1a4d3a]">{step.title}</h4>
              <p className="mt-2 text-sm text-[#6b7f7a]">{step.description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
};

export default OccasionLayout;
