import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import OccasionLayout from './OccasionLayout';
import { fetchOccasionBySlug, OccasionApiRecord, resolveOccasionAssetUrl } from '../../api/occasions';

const defaultSteps = [
  {
    title: 'Upload Your Photos',
    description: 'Simply upload the photos you love most and add heartfelt notes or captions to bring your story to life.',
    accentColor: '#f39c12',
  },
  {
    title: 'Personalise Every Page',
    description: 'Add your own captions, fonts and colors that reflect your story, turning each page into a true reflection of your journey.',
    accentColor: '#d252e3',
  },
  {
    title: 'Preview & Place Order',
    description: 'Check the live preview of your book before finalizing. Once ready, confirm your order and get it delivered to your doorstep.',
    accentColor: '#0f3b2c',
  },
];

const questionnaireRoutes: Record<string, string> = {
  birthday: '/occasions/birthday/questionnaire',
  anniversary: '/occasions/anniversary/questionnaire',
  wedding: '/occasions/wedding/questionnaire',
};

const DynamicOccasionPage = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [occasion, setOccasion] = useState<OccasionApiRecord | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    const loadOccasion = async () => {
      setStatus('loading');
      setErrorMessage(null);
      try {
        const data = await fetchOccasionBySlug(slug);
        if (!isActive) return;
        if (!data) {
          setOccasion(null);
          setStatus('error');
          setErrorMessage('The requested occasion page could not be found.');
          return;
        }
        setOccasion(data);
        setStatus('ready');
        const nextTitle = data.meta_title || data.title;
        if (nextTitle) {
          document.title = `${nextTitle} | Stories For You`;
        }
      } catch (error) {
        if (!isActive) return;
        setOccasion(null);
        setStatus('error');
        setErrorMessage(error instanceof Error ? error.message : 'Unable to load occasion details.');
      }
    };

    loadOccasion();

    return () => {
      isActive = false;
    };
  }, [slug]);

  const normalizedSlug = slug.toLowerCase();

  const layoutContent = useMemo(() => {
    if (!occasion) {
      return null;
    }
    const gallerySource =
      occasion.gallery_images?.length > 0
        ? occasion.gallery_images
        : [{ id: 0, image_url: occasion.banner_image_url, display_order: 0 }];

    const gallery = gallerySource.map((item, index) => ({
      id: `${item.id ?? index}`,
      image: resolveOccasionAssetUrl(item.image_url),
      alt: `${occasion.title} highlight ${index + 1}`,
    }));

    const bannerImage = resolveOccasionAssetUrl(occasion.banner_image_url);
    const faqs =
      occasion.faqs?.map((faq, index) => ({
        id: String(faq.id ?? index),
        question: faq.question,
        answer: faq.answer,
      })) || [];

    return {
      hero: {
        eyebrow: occasion.banner_heading,
        bannerTitle: occasion.banner_heading || occasion.title,
        title: occasion.title,
        description: occasion.banner_content,
        backgroundImage: bannerImage,
        primaryCtaLabel: occasion.primary_cta_label || 'Design Your Book',
      },
      feature: {
        eyebrow: 'Occasion Spotlight',
        title: occasion.about_heading,
        description: occasion.about_content,
        mainImage: gallery[0]?.image || bannerImage,
        gallery,
      },
      steps: defaultSteps,
      faqs,
    };
  }, [occasion]);

  const handlePrimaryCta = () => {
    const questionnairePath = questionnaireRoutes[normalizedSlug];
    if (questionnairePath) {
      navigate(questionnairePath);
      return;
    }
    navigate('/design/book');
  };

  if (status === 'loading') {
    return (
      <main className="min-h-screen bg-[#f5f1e8] flex items-center justify-center">
        <p className="text-sm text-[#1a4d3a]">Loading occasion...</p>
      </main>
    );
  }

  if (status === 'error' || !layoutContent) {
    return (
      <main className="min-h-screen bg-[#f5f1e8] flex flex-col items-center justify-center gap-4 text-center px-4">
        <h1 className="text-2xl font-semibold text-[#1a4d3a]">Occasion unavailable</h1>
        <p className="text-sm text-[#4b5f57] max-w-md">{errorMessage || 'Please check the URL or explore another occasion.'}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-full border border-[#1a4d3a] px-5 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#1a4d3a] hover:text-white transition"
          >
            Go Home
          </button>
          <button
            type="button"
            onClick={() => navigate('/design/book')}
            className="rounded-full bg-[#1a4d3a] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0f2a20] transition"
          >
            Design Your Book
          </button>
        </div>
      </main>
    );
  }

  return (
    <OccasionLayout
      content={layoutContent}
      onPrimaryCta={handlePrimaryCta}
      onSecondaryCta={() => navigate('/design')}
    />
  );
};

export default DynamicOccasionPage;
