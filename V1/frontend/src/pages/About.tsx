import { ArrowRight, BookOpenCheck, FileText, PiggyBank } from 'lucide-react';

type AboutPageProps = {
  onNavigateHome: () => void;
  onNavigateDesignBook?: () => void;
  onNavigateDesignAlbum?: () => void;
};

const featureItems = [
  { label: 'Pricing', description: 'Starting from Rs. 11,999/-', Icon: PiggyBank },
  {
    label: 'Book Sizes',
    description: 'Multiple standard & custom options in 8"x8" & 10"x10"',
    Icon: BookOpenCheck,
  },
  { label: 'No. of Pages', description: '20 to 30 pages tailored to your story', Icon: FileText },
];

const AboutPage = ({ onNavigateHome, onNavigateDesignBook, onNavigateDesignAlbum }: AboutPageProps) => {
  return (
    <main id="about" className="bg-[#f5f1e8] py-14 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-14 sm:space-y-16">
        <div className="space-y-3 sm:space-y-4 text-center">
          <p className="text-xs sm:text-sm uppercase tracking-[0.3em] text-[#6b7f7a]">About Us</p>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#1a4d3a]">
            Personalized Storybooks Crafted With Love
          </h1>
          <p className="mx-auto max-w-3xl text-[#6b7f7a] text-sm sm:text-base leading-relaxed px-2">
            Every moment in life, big or small, is a story worth remembering. Here, those everyday joys and milestone
            chapters are delicately captured and transformed into keepsakes you&apos;ll love to hold, share, and revisit. The goal
            is simple: to turn memories into tangible treasures that bring warmth and meaning into your life.
          </p>
        </div>

        <section className="rounded-3xl bg-white px-6 py-10 shadow-xl shadow-[#1a4d3a]/10 sm:px-8 lg:px-10">
          <div className="text-center mb-8 sm:mb-12 space-y-2">
            <p className="text-xs sm:text-sm uppercase tracking-widest text-[#6b7f7a]">Books & Albums</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-serif text-[#1a4d3a]">Product Highlights</h2>
            <p className="mt-2 max-w-2xl mx-auto text-[#6b7f7a] text-sm sm:text-base px-2">
              Each book and album is carefully designed with the finest materials, ensuring clarity and durability for
              years to come.
            </p>
          </div>
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] items-center">
            <div className="relative flex flex-col items-center">
              <img
                src="https://images.pexels.com/photos/3775517/pexels-photo-3775517.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Premium photo album"
                className="w-full max-w-sm sm:max-w-md rounded-3xl shadow-2xl shadow-[#1a4d3a]/10"
              />
              <ul className="absolute inset-0 pointer-events-none hidden md:block">
                {[
                  { text: 'Fade-proof', className: 'top-6 left-12' },
                  { text: 'Build to last', className: 'top-10 right-0' },
                  { text: 'Ultra 4K HD print', className: 'bottom-8 right-0' },
                  { text: 'Premium hard cover for durability', className: 'bottom-0 left-1/2 -translate-x-1/2' },
                  { text: 'Vibrant color sharp details', className: 'bottom-8 left-0' },
                  { text: 'Spill-proof', className: 'top-16 left-0' },
                ].map(({ text, className }) => (
                  <li
                    key={text}
                    className={`absolute text-sm font-medium text-[#1a4d3a] bg-[#f5f1e8]/90 px-3 py-1 rounded-full shadow ${className}`}
                  >
                    {text}
                  </li>
                ))}
              </ul>
              <div className="mt-6 grid w-full grid-cols-2 gap-3 text-xs text-[#1a4d3a] md:hidden">
                {['Fade-proof', 'Build to last', 'Ultra 4K HD print', 'Premium hard cover', 'Vibrant details', 'Spill-proof'].map((label) => (
                  <div key={label} className="rounded-lg bg-[#f5f1e8] px-3 py-2 text-center shadow-sm">
                    {label}
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-5 text-center lg:text-left">
              <p className="text-[#1a4d3a] font-semibold uppercase tracking-[0.3em] text-xs sm:text-sm">Crafted Details</p>
              <p className="text-[#6b7f7a] leading-relaxed text-sm sm:text-base">
                Every Story For You album goes through meticulous quality checks. From premium paper selection to the
                final protective finish, each element is chosen to preserve your cherished moments. Spill-proof and
                fade-resistant pages mean your memories stay vibrant, while the sturdy hard cover offers lasting durability.
              </p>
              <p className="text-[#6b7f7a] leading-relaxed text-sm sm:text-base">
                Lay-flat spreads, vivid color reproduction, and sharp details ensure that every page feels immersive, just like reliving the moment all over again.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#d7e3db] bg-white px-6 py-8 shadow-lg shadow-[#1a4d3a]/10 sm:px-8">
          <div className="grid gap-6 text-center sm:grid-cols-3">
            {featureItems.map(({ label, description, Icon }) => (
              <div key={label} className="flex flex-col items-center gap-3 py-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f1e8] text-[#1a4d3a] shadow-sm">
                  <Icon size={26} />
                </div>
                <h3 className="text-lg font-semibold text-[#1a4d3a]">{label}</h3>
                <p className="text-sm text-[#6b7f7a] max-w-xs">{description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-gradient-to-br from-[#f8efe0] via-[#f6f3ea] to-[#f5f1e8] px-6 py-10 shadow-lg shadow-[#1a4d3a]/10 sm:px-8 lg:px-10">
          <div className="text-center space-y-6">
            <p className="text-xs sm:text-sm uppercase tracking-[0.3em] text-[#6b7f7a]">Why Choose Us</p>
            <h2 className="text-2xl sm:text-3xl font-serif text-[#1a4d3a]">Because Every Bond Deserves A Forever</h2>
            <p className="mx-auto max-w-3xl text-[#6b7f7a] leading-relaxed text-sm sm:text-base px-2">
              Memories matter because they hold the feelings and bonds that make life rich. Every keepsake created here is
              a blend of design, care, and emotion, crafted with a genuine understanding of what makes your story unique.
              Cherish your relationships and milestones with albums that truly reflect the authenticity of each connection,
              preserving them for generations to come.
            </p>
            <p className="mx-auto max-w-3xl text-[#6b7f7a] leading-relaxed text-sm sm:text-base px-2">
              Your relationships are irreplaceable, and so are the memories you&apos;ve built together. We capture those feelings in
              a way that&apos;s as authentic and lasting as the connections themselves.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-4">
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[#1a4d3a] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#133d2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
                type="button"
                onClick={onNavigateDesignBook}
              >
                Design Your Book
                <ArrowRight size={18} />
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-full border border-[#1a4d3a] px-8 py-3 text-sm font-semibold text-[#1a4d3a] transition-colors hover:bg-[#1a4d3a] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
                type="button"
                onClick={onNavigateDesignAlbum}
              >
                Design Your Album
                <ArrowRight size={18} />
              </button>
            </div>
            <button
              type="button"
              onClick={onNavigateHome}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1a4d3a] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a]"
            >
              Return to Home
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default AboutPage;
