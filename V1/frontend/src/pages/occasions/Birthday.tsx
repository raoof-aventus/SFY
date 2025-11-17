import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import OccasionLayout from './OccasionLayout';
import { resolveApiUrl } from '../../utils/apiBase';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';

const USERS_BASE_URL = resolveApiUrl('/api/users', import.meta.env.VITE_USERS_BASE_URL);

type BirthdayOccasionPageProps = {
  onDesignBook: () => void;
  onDesignAlbum: () => void;
};

type QuestionnaireAnswers = {
  bestMemory: string;
  activities: string;
  favoriteThing: string;
};

const QUESTION_FIELDS: Array<{
  id: keyof QuestionnaireAnswers;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'bestMemory',
    label: '1. Best memory of them you cherish',
    placeholder: 'Share a moment that still makes you smile',
  },
  {
    id: 'activities',
    label: '2. Activities you like to do together?',
    placeholder: 'What brings you both joy?',
  },
  {
    id: 'favoriteThing',
    label: '3. Favorite thing about your friend?',
    placeholder: 'Why are they special to you?',
  },
];

const INITIAL_ANSWERS: QuestionnaireAnswers = {
  bestMemory: '',
  activities: '',
  favoriteThing: '',
};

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
      description: 'Review the keepsake, confirm your design, and weâ€™ll take care of printing and delivery.',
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
        aria-label="Birthday questionnaire"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="space-y-2 text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[#1a4d3a]/70">Answer A Few Questions</p>
          <h3 className="text-2xl font-semibold text-[#1a4d3a]">Tell us about the special person</h3>
          <p className="text-sm text-[#53605e]">The answers help us keep a note of the joy you want to relive.</p>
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
            Signing in lets us link these answers to your profile for the birthday review dashboard.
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

const BirthdayOccasionPage = ({ onDesignBook, onDesignAlbum }: BirthdayOccasionPageProps) => {
  const session = useMemo<StoredUserSession | null>(() => loadUserSession(), []);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>({ ...INITIAL_ANSWERS });
  const [isQuestionnaireVisible, setQuestionnaireVisible] = useState(false);
  const [isSubmittingAnswers, setSubmittingAnswers] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const canSubmitAnswers = Object.values(answers).every((value) => value.trim().length > 0);

  const handleAnswerChange = (field: keyof QuestionnaireAnswers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  };

  const handleDesignBookClick = () => {
    setSubmissionError(null);
    setQuestionnaireVisible(true);
  };

  const closeQuestionnaire = () => {
    setQuestionnaireVisible(false);
  };

  const userId = session?.id;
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
            activity: 'birthday_questionnaire',
            metadata: {
              answers,
              source: 'birthday-occasions',
            },
          }),
        });

        if (!response.ok) {
          throw new Error('Unable to save your answers right now.');
        }
      }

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
        content={birthdayContent}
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

export default BirthdayOccasionPage;
