import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import OccasionLayout from './OccasionLayout';
import { resolveApiUrl } from '../../utils/apiBase';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_WEDDING } from '../../constants/designFlow';

const USERS_BASE_URL = resolveApiUrl('/api/users', import.meta.env.VITE_USERS_BASE_URL);

type WeddingOccasionPageProps = {
  onDesignBook: () => void;
  onDesignAlbum: () => void;
};

type QuestionnaireAnswers = {
  appreciations: string;
  activitiesTogether: string;
  favoriteThing: string;
};

const QUESTION_FIELDS: Array<{
  id: keyof QuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'appreciations',
    label: '1. Three things you appreciate about them?',
    placeholder: 'List what keeps you grateful for them',
  },
  {
    id: 'activitiesTogether',
    label: '2. Activities you like to do together?',
    placeholder: 'What experiences bring you closer?',
  },
  {
    id: 'favoriteThing',
    label: '3. Favorite thing about your partner?',
    placeholder: 'Share what you admire the most',
  },
];

const INITIAL_ANSWERS: QuestionnaireAnswers = {
  appreciations: '',
  activitiesTogether: '',
  favoriteThing: '',
};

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

type QuestionnaireModalProps = {
  visible: boolean;
  answers: QuestionnaireAnswers;
  canSubmit: boolean;
  isSubmitting: boolean;
  error: string | null;
  requiresLogin: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onAnswerChange: (field: keyof QuestionnaireAnswers, value: string) => void;
};

const QuestionnaireModal = ({
  visible,
  answers,
  canSubmit,
  isSubmitting,
  error,
  requiresLogin,
  onClose,
  onSubmit,
  onAnswerChange,
}: QuestionnaireModalProps) => {
  if (!visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-4 py-6">
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md space-y-6 rounded-3xl bg-white/95 px-6 py-8 shadow-2xl shadow-[#1a4d3a]/10"
        aria-label="Wedding questionnaire"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-2 text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[#1a4d3a]/70">Answer A Few Questions</p>
          <h3 className="text-2xl font-semibold text-[#1a4d3a]">Tell us about the one who holds your heart</h3>
          <p className="text-sm text-[#53605e]">These answers help us weave your love story into every page.</p>
        </div>
        <div className="space-y-4">
          {QUESTION_FIELDS.map(({ id, label, placeholder }) => (
            <label key={id} className="block space-y-2 text-sm text-[#1a4d3a]">
              <span className="font-medium">{label}</span>
              <input
                type="text"
                value={answers[id]}
                onChange={(event: ChangeEvent<HTMLInputElement>) => onAnswerChange(id, event.target.value)}
                placeholder={placeholder}
                className="w-full rounded-2xl border border-[#d6d7d5] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9e9e9e] focus:border-[#1a4d3a] focus:outline-none"
              />
            </label>
          ))}
        </div>
        {error && <p className="text-xs text-rose-600">{error}</p>}
        {requiresLogin && (
          <p className="text-xs text-[#1a4d3a]/70">
            Signing in lets us link these answers to your profile for the wedding review dashboard.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#1a4d3a]/40 px-5 py-3 text-sm font-semibold text-[#1a4d3a] transition hover:border-[#1a4d3a]"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={!canSubmit || isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a4d3a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#154233] disabled:cursor-not-allowed disabled:bg-[#1a4d3a]/40"
          >
            {isSubmitting ? 'Saving...' : 'Proceed'}
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

const WeddingOccasionPage = ({ onDesignBook, onDesignAlbum }: WeddingOccasionPageProps) => {
  const session = useMemo<StoredUserSession | null>(() => loadUserSession(), []);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>({ ...INITIAL_ANSWERS });
  const [isQuestionnaireVisible, setQuestionnaireVisible] = useState(false);
  const [isSubmittingAnswers, setSubmittingAnswers] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const canSubmitAnswers = Object.values(answers).every((value) => value.trim().length > 0);
  const userId = session?.id;

  const handleAnswerChange = (field: keyof QuestionnaireAnswers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  };

  const markDesignFlow = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_WEDDING);
    }
  };

  const handleDesignBookClick = () => {
    setSubmissionError(null);
    setQuestionnaireVisible(true);
  };

  const closeQuestionnaire = () => {
    setQuestionnaireVisible(false);
  };

  const handleQuestionnaireSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmitAnswers) {
      return;
    }

    setSubmissionError(null);
    setSubmittingAnswers(true);

    const shouldLog = Boolean(userId && USERS_BASE_URL);

    try {
      if (shouldLog && userId) {
        const response = await fetch(`${USERS_BASE_URL}/${userId}/activity`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            activity: 'wedding_questionnaire',
            metadata: {
              answers,
              source: 'wedding-occasions',
            },
          }),
        });

        if (!response.ok) {
          throw new Error('Unable to save your answers right now.');
        }
      }

      markDesignFlow();
      setQuestionnaireVisible(false);
      setAnswers({ ...INITIAL_ANSWERS });
      onDesignBook();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setSubmissionError(message);
    } finally {
      setSubmittingAnswers(false);
    }
  };

  return (
    <>
      <OccasionLayout
        content={weddingContent}
        onPrimaryCta={handleDesignBookClick}
        onSecondaryCta={onDesignAlbum}
      />
      <QuestionnaireModal
        visible={isQuestionnaireVisible}
        answers={answers}
        canSubmit={canSubmitAnswers}
        isSubmitting={isSubmittingAnswers}
        error={submissionError}
        requiresLogin={!session?.id}
        onClose={closeQuestionnaire}
        onSubmit={handleQuestionnaireSubmit}
        onAnswerChange={handleAnswerChange}
      />
    </>
  );
};

export default WeddingOccasionPage;
