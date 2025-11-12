import { Calendar, User } from 'lucide-react';

type BlogsPageProps = {
  onNavigateHome: () => void;
};

const blogPosts = [
  {
    title: 'A Birthday Gift That Lasts Forever: Personalized Albums & Storybooks',
    image: 'https://images.pexels.com/photos/19233374/pexels-photo-19233374.jpeg?auto=compress&cs=tinysrgb&w=600',
    date: 'September 8, 2025',
    excerpt:
      'Celebrate milestones with keepsakes that capture smiles, stories, and the magic of every birthday moment.',
  },
  {
    title: 'Why A Personalized Storybook Is The Most Meaningful Anniversary Gift',
    image: 'https://images.pexels.com/photos/6273565/pexels-photo-6273565.jpeg?auto=compress&cs=tinysrgb&w=600',
    date: 'September 8, 2025',
    excerpt:
      'Transform treasured memories into a heartfelt narrative that celebrates the journey you share as a couple.',
  },
  {
    title: 'From Digital To Timeless – Why Printed Albums Are Still Special',
    image: 'https://images.pexels.com/photos/6947409/pexels-photo-6947409.jpeg?auto=compress&cs=tinysrgb&w=600',
    date: 'September 4, 2025',
    excerpt:
      'Hold on to memories with beautifully crafted albums that bring stories to life beyond the screen.',
  },
];

const BlogsPage = ({ onNavigateHome }: BlogsPageProps) => {
  return (
    <main id="blogs" className="bg-[#f5f1e8] py-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-12">
        <header className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-serif text-[#1a4d3a]">Blogs</h1>
          <p className="text-sm sm:text-base text-[#6b7f7a] max-w-2xl mx-auto">
            Discover inspiring stories, heartfelt ideas, and creative ways to turn your memories into heirloom keepsakes.
          </p>
        </header>

        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map(({ title, image, date, excerpt }) => (
            <article
              key={title}
              className="rounded-3xl bg-white shadow-lg shadow-[#1a4d3a]/10 overflow-hidden flex flex-col transition-transform hover:-translate-y-1"
            >
              <img src={image} alt={title} className="h-48 w-full object-cover" />

              <div className="flex items-center gap-4 px-6 py-4 text-xs sm:text-sm text-[#6b7f7a]">
                <span className="inline-flex items-center gap-2">
                  <User size={16} className="text-[#1a4d3a]" />
                  By Admin
                </span>
                <span className="inline-flex items-center gap-2">
                  <Calendar size={16} className="text-[#1a4d3a]" />
                  {date}
                </span>
              </div>

              <div className="px-6 pb-6 flex flex-col gap-4 flex-1">
                <h2 className="text-lg sm:text-xl font-semibold text-[#1a4d3a] leading-snug">{title}</h2>
                <p className="text-sm text-[#6b7f7a] flex-1">{excerpt}</p>
                <button
                  type="button"
                  className="inline-flex items-center justify-center self-start rounded-full bg-[#12432f] px-5 py-2 text-sm font-semibold text-white shadow hover:bg-[#0f3525] transition-colors"
                >
                  Read More →
                </button>
              </div>
            </article>
          ))}
        </section>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-sm font-semibold text-[#1a4d3a] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] rounded-full px-4 py-2"
          >
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
};

export default BlogsPage;
