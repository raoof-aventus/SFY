import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import OccasionLayout from './OccasionLayout';

const anniversaryContent = {
  hero: {
    eyebrow: 'Celebrate Love, Cherish Every Moment',
    title: 'Turn milestones into treasured keepsakes that tell your shared story.',
    description:
      'Anniversaries deserve more than a fleeting gesture. Create a personalised book or album that captures the laughter, milestones, and everyday magic that define your love.',
    backgroundImage:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80',
    primaryCtaLabel: 'Design Your Book',
  },
  feature: {
    eyebrow: 'Crafted With Love',
    title: 'Celebrate Love, Cherish Every Moment',
    description:
      'From the vows you exchanged to the tiny moments only you two share, every spread is designed to honour your unique journey. Revisit the memories that made you fall in love over and over again.',
    mainImage:
      'https://images.unsplash.com/photo-1511288598353-13a39ba4caaa?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      {
        id: 'ann-gallery-1',
        image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
        alt: 'Timeless anniversary portrait of a loving couple',
      },
      {
        id: 'ann-gallery-2',
        image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=400&q=80',
        alt: 'Romantic evening celebrating a milestone',
      },
      {
        id: 'ann-gallery-3',
        image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=400&q=80',
        alt: 'Gift with red rose and handwritten note',
      },
    ],
  },
  steps: [
    {
      title: 'Share Your Photos',
      description: 'Gather the treasured snapshots from your journey and add them to your album workspace.',
      accentColor: '#f26b6b',
    },
    {
      title: 'Personalise With Heart',
      description: 'Sprinkle in meaningful captions, your favourite colours, and fonts that reflect your style.',
      accentColor: '#ff8ccf',
    },
    {
      title: 'Review & Celebrate',
      description: 'Preview every page, approve the final look, and let us deliver a keepsake made for the two of you.',
      accentColor: '#0f3b2c',
    },
  ],
};

const AnniversaryOccasionPage = () => {
  const navigate = useNavigate();
  const handleNavigateToQuestionnaire = useCallback(() => {
    navigate('/occasions/anniversary/questionnaire');
  }, [navigate]);

  return <OccasionLayout content={anniversaryContent} onPrimaryCta={handleNavigateToQuestionnaire} />;
};

export default AnniversaryOccasionPage;
