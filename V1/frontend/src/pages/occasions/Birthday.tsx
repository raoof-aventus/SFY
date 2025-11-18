import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import OccasionLayout from './OccasionLayout';

const birthdayContent = {
  hero: {
    eyebrow: 'Celebrate Life, One Birthday At A Time',
    title: 'Fill their special day with keepsake memories crafted just for them.',
    description:
      'Birthdays deserve more than a cake. Build a joyful storybook or album that captures the laughter, smiles, and heartfelt wishes that made their day unforgettable.',
    backgroundImage:
      'https://images.unsplash.com/photo-1496417263034-38ec4f0b665a?auto=format&fit=crop&w=1600&q=80',
    primaryCtaLabel: 'Design Your Book',
  },
  feature: {
    eyebrow: 'Crafted With Love',
    title: 'Because Every Birthday Tells A Story',
    description:
      'From first milestones to surprise parties, we help you weave favourite photos and words into a keepsake they will cherish for years. Each page is a celebration of the moments that matter most.',
    mainImage:
      'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      {
        id: 'gallery-1',
        image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80',
        alt: 'Birthday memories captured in a keepsake album',
      },
      {
        id: 'gallery-2',
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=400&q=80',
        alt: 'Decorated cake with candles ready to celebrate',
      },
      {
        id: 'gallery-3',
        image: 'https://images.unsplash.com/photo-1542830617-4f1dc021cf97?auto=format&fit=crop&w=400&q=80',
        alt: 'Joyful birthday celebration with family and friends',
      },
    ],
  },
  steps: [
    {
      title: 'Upload Your Photos',
      description: 'Drop in the smiles, surprises, and candid snapshots that made their birthday unforgettable.',
      accentColor: '#f39c12',
    },
    {
      title: 'Personalise Every Page',
      description: 'Choose vibrant colours, playful fonts, and captions that bring the story of their day to life.',
      accentColor: '#d252e3',
    },
    {
      title: 'Preview & Place Order',
      description: 'Review the keepsake, confirm your design, and we’ll take care of printing and delivery.',
      accentColor: '#0f3b2c',
    },
  ],
};

const BirthdayOccasionPage = () => {
  const navigate = useNavigate();
  const handleNavigateToQuestionnaire = useCallback(() => {
    navigate('/occasions/birthday/questionnaire');
  }, [navigate]);

  return <OccasionLayout content={birthdayContent} onPrimaryCta={handleNavigateToQuestionnaire} />;
};

export default BirthdayOccasionPage;
