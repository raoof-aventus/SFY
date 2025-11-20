import blogsPreviewImage01 from '../assets/blog/blogsPreviewImage01.png';
import blogsPreviewImage02 from '../assets/blog/blogsPreviewImage02.png';
import blogsPreviewImage03 from '../assets/blog/blogsPreviewImage03.png';

export type BlogPost = {
  title: string;
  image: string;
  date: string;
  excerpt: string;
  author: string;
};

export const blogPosts: BlogPost[] = [
  {
    title: 'A Birthday Gift That Lasts Forever: Personalized Albums & Storybooks',
    image: blogsPreviewImage01,
    date: 'September 8, 2025',
    excerpt:
      'Celebrate milestones with keepsakes that capture smiles, stories, and the magic of every birthday moment.',
    author: 'Admin',
  },
  {
    title: 'Why A Personalized Storybook Is The Most Meaningful Anniversary Gift',
    image: blogsPreviewImage02,
    date: 'September 8, 2025',
    excerpt:
      'Transform treasured memories into a heartfelt narrative that celebrates the journey you share as a couple.',
    author: 'Admin',
  },
  {
    title: 'From Digital To Timeless - Why Printed Albums Are Still Special',
    image: blogsPreviewImage03,
    date: 'September 4, 2025',
    excerpt:
      'Hold on to memories with beautifully crafted albums that bring stories to life beyond the screen.',
    author: 'Admin',
  },
];

export const featuredBlogPosts = blogPosts.slice(0, 3);
