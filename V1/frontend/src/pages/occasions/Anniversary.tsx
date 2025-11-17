import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import OccasionLayout from './OccasionLayout';
import { resolveApiUrl } from '../../utils/apiBase';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { DESIGN_FLOW_ANNIVERSARY, DESIGN_FLOW_STORAGE_KEY } from '../../constants/designFlow';

const USERS_BASE_URL = resolveApiUrl('/api/users', import.meta.env.VITE_USERS_BASE_URL);

type AnniversaryOccasionPageProps = {
  onDesignBook: () => void;
  onDesignAlbum: () => void;
};

type QuestionnaireAnswers = {
  impression: string;
  realization: string;
  firstTrip: string;
};

const QUESTION_FIELDS: Array<{
  id: keyof QuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'impression',
    label: '1. What was your first impression of each other?',
    placeholder: 'Recall the spark that started it all',
  },
  {
    id: 'realization',
    label: '2. When did you know they were "the one"?',
    placeholder: 'Share the moment you felt certain',
  },
  {
    id: 'firstTrip',
    label: '3. Describe your first trip or vacation together?',
    placeholder: 'Where did you go, and what made it unforgettable?',
  },
];

const INITIAL_ANSWERS: QuestionnaireAnswers = {
  impression: '',
  realization: '',
  firstTrip: '',
};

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
        aria-label="Anniversary questionnaire"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-2 text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[#1a4d3a]/70">Answer A Few Questions</p>
          <h3 className="text-2xl font-semibold text-[#1a4d3a]">Tell us about the love story</h3>
          <p className="text-sm text-[#53605e]">These details help us celebrate the moments that matter most.</p>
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
            Signing in lets us link these answers to your profile for the anniversary review dashboard.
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

const AnniversaryOccasionPage = ({ onDesignBook, onDesignAlbum }: AnniversaryOccasionPageProps) => {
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
      window.localStorage.setItem(DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_ANNIVERSARY);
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
            activity: 'anniversary_questionnaire',
            metadata: {
              answers,
              source: 'anniversary-occasions',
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
        content={anniversaryContent}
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

export default AnniversaryOccasionPage;
