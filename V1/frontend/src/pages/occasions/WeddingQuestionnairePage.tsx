import { ChangeEvent, FormEvent, useCallback, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_WEDDING } from '../../constants/designFlow';
import {
  WEDDING_INITIAL_ANSWERS,
  WEDDING_QUESTION_FIELDS,
  WeddingQuestionnaireAnswers,
} from './weddingQuestionnaireData';
import { submitQuestionnaire } from './questionnaireApi';

const QUESTIONNAIRE_SOURCE = 'wedding-occasions';

type WeddingQuestionnairePageProps = {
  onDesignBook: () => void;
};

const WeddingQuestionnairePage = ({ onDesignBook }: WeddingQuestionnairePageProps) => {
  const navigate = useNavigate();
  const session = useMemo<StoredUserSession | null>(() => loadUserSession(), []);
  const [answers, setAnswers] = useState<WeddingQuestionnaireAnswers>({ ...WEDDING_INITIAL_ANSWERS });
  const [isSubmitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const canSubmitAnswers = Object.values(answers).every((value) => value.trim().length > 0);

  const markDesignFlow = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_WEDDING);
    }
  };

  const handleAnswerChange = useCallback((field: keyof WeddingQuestionnaireAnswers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  }, []);

  const handleBackToOccasion = useCallback(() => {
    navigate('/occasions/wedding');
  }, [navigate]);

  const handleQuestionnaireSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmitAnswers) {
      return;
    }

    setSubmissionError(null);
    setSubmitting(true);

    try {
      await submitQuestionnaire({
        occasion: 'wedding',
        answers,
        source: QUESTIONNAIRE_SOURCE,
        activityLabel: 'wedding_questionnaire',
        userId: session?.id,
      });

      markDesignFlow();
      setAnswers({ ...WEDDING_INITIAL_ANSWERS });
      onDesignBook();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setSubmissionError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f1e8] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-[#6b7f7a]">
            Wedding Questionnaire
          </p>
          <h1 className="text-3xl font-serif text-[#1a4d3a]">Reflect on the moments that made your union unique.</h1>
          <p className="text-sm text-[#6b7f7a]">
            Share a few answers so we can infuse the designer with the love story you created together.
          </p>
        </header>

        <div className="rounded-3xl border border-[#d9d9d7] bg-white p-6 shadow-xl shadow-[#1a4d3a]/10">
          <form className="space-y-6" onSubmit={handleQuestionnaireSubmit}>
            <div className="space-y-5">
              {WEDDING_QUESTION_FIELDS.map(({ id, label, placeholder }) => (
                <label key={id} className="flex flex-col gap-2 text-sm text-[#1a4d3a]">
                  <span className="text-base font-semibold text-[#1a4d3a]">{label}</span>
                  <input
                    type="text"
                    value={answers[id]}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      handleAnswerChange(id, event.target.value)
                    }
                    placeholder={placeholder}
                    className="w-full rounded-2xl border border-[#d6d7d5] px-4 py-3 text-sm text-[#1a4d3a] placeholder:text-[#9e9e9e] focus:border-[#1a4d3a] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            {submissionError && <p className="text-xs text-rose-600">{submissionError}</p>}
            {!session?.id && (
              <p className="text-xs text-[#1a4d3a]/70">
                Signing in lets us link these answers to your profile for the wedding review dashboard.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBackToOccasion}
                className="rounded-full border border-[#1a4d3a]/40 px-5 py-3 text-sm font-semibold text-[#1a4d3a] transition hover:border-[#1a4d3a]"
              >
                Back to Wedding
              </button>
              <button
                type="submit"
                disabled={!canSubmitAnswers || isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a4d3a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#154233] disabled:cursor-not-allowed disabled:bg-[#1a4d3a]/40"
              >
                {isSubmitting ? 'Saving...' : 'Proceed'}
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};

export default WeddingQuestionnairePage;
