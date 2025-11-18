import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import OccasionLayout from './OccasionLayout';

const weddingContent = {
  hero: {
    eyebrow: 'Everlasting Vows, Endless Memories',
    title: 'Preserve the magic of your union in a storybook crafted page by page.',
    description:
      'Your wedding day is a mosaic of moments big and small. Transform those memories into a beautifully designed keepsake that captures your emotions, laughter, and love.',
    backgroundImage:
      'https://images.unsplash.com/photo-1520854221050-0f4caff449fb?auto=format&fit=crop&w=1600&q=80',
    primaryCtaLabel: 'Design Your Book',
  },
  feature: {
    eyebrow: 'Crafted With Love',
    title: 'Crafted With Love, Celebrating Your Union',
    description:
      'Whether it was a grand celebration or an intimate gathering, we help you retell each heartfelt moment through stunning layouts, premium finishes, and personal touches.',
    mainImage:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      {
        id: 'wed-gallery-1',
        image: 'https://images.unsplash.com/photo-1520854221050-0f4caff449fb?auto=format&fit=crop&w=400&q=80',
        alt: 'Bride and groom celebrating their wedding day',
      },
      {
        id: 'wed-gallery-2',
        image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80',
        alt: 'Wedding couple exchanging gifts',
      },
      {
        id: 'wed-gallery-3',
        image: 'https://images.unsplash.com/photo-1445527815219-ecbfec67492e?auto=format&fit=crop&w=400&q=80',
        alt: 'Elegant wedding decor with florals',
      },
    ],
  },
  steps: [
    {
      title: 'Collect Your Moments',
      description: 'Upload cherished photos from your ceremony, reception, and the candid in-betweens.',
      accentColor: '#f15b74',
    },
    {
      title: 'Design With Style',
      description: 'Mix layouts, textures, and heartfelt words to create a keepsake that reflects your union.',
      accentColor: '#ffb347',
    },
    {
      title: 'Approve & Treasure',
      description: 'Preview every spread, confirm your order, and receive a keepsake ready to be shared for a lifetime.',
      accentColor: '#0f3b2c',
    },
  ],
};

const WeddingOccasionPage = () => {
  const navigate = useNavigate();
  const handleNavigateToQuestionnaire = useCallback(() => {
    navigate('/occasions/wedding/questionnaire');
  }, [navigate]);

  return <OccasionLayout content={weddingContent} onPrimaryCta={handleNavigateToQuestionnaire} />;
};

export default WeddingOccasionPage;
