import { ChangeEvent, FormEvent, useCallback, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import {
  BIRTHDAY_INITIAL_ANSWERS,
  BIRTHDAY_QUESTION_FIELDS,
  BirthdayQuestionnaireAnswers,
} from './birthdayQuestionnaireData';
import { submitQuestionnaire } from './questionnaireApi';
import { persistOccasionAnswers } from '../../utils/designFlowAnswers';

const QUESTIONNAIRE_SOURCE = 'birthday-occasions';

type BirthdayQuestionnairePageProps = {
  onDesignBook: () => void;
};

const BirthdayQuestionnairePage = ({ onDesignBook }: BirthdayQuestionnairePageProps) => {
  const navigate = useNavigate();
  const session = useMemo<StoredUserSession | null>(() => loadUserSession(), []);
  const [answers, setAnswers] = useState<BirthdayQuestionnaireAnswers>({ ...BIRTHDAY_INITIAL_ANSWERS });
  const [isSubmitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const canSubmitAnswers = Object.values(answers).every((value) => value.trim().length > 0);

  const handleAnswerChange = useCallback((field: keyof BirthdayQuestionnaireAnswers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  }, []);

  const handleBackToOccasion = useCallback(() => {
    navigate('/occasions/birthday');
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
        occasion: 'birthday',
        answers,
        source: QUESTIONNAIRE_SOURCE,
        activityLabel: 'birthday_questionnaire',
        userId: session?.id,
      });

      persistOccasionAnswers({
        occasion: 'birthday',
        answers: BIRTHDAY_QUESTION_FIELDS.map(({ id, label }) => ({
          id: String(id),
          question: label,
          answer: answers[id],
        })),
      });
      setAnswers({ ...BIRTHDAY_INITIAL_ANSWERS });
      onDesignBook();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setSubmissionError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f4efdc] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-[#6b7f7a]">
            Birthday Questionnaire
          </p>
          <h1 className="text-3xl font-serif text-[#133a27]">Share the moments that make their day unforgettable.</h1>
          <p className="text-sm text-[#6b7f7a]">
            Your answers help us understand the joy behind every snapshot before you start designing.
          </p>
        </header>

        <div className="rounded-3xl border border-[#d9d9d7] bg-white p-6 shadow-xl shadow-[#133a27]/10">
          <form className="space-y-6" onSubmit={handleQuestionnaireSubmit}>
            <div className="space-y-5">
              {BIRTHDAY_QUESTION_FIELDS.map(({ id, label, placeholder }) => (
                <label key={id} className="flex flex-col gap-2 text-sm text-[#133a27]">
                  <span className="text-base font-semibold text-[#133a27]">{label}</span>
                  <input
                    type="text"
                    value={answers[id]}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      handleAnswerChange(id, event.target.value)
                    }
                    placeholder={placeholder}
                    className="w-full rounded-2xl border border-[#d6d7d5] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9e9e9e] focus:border-[#133a27] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            {submissionError && <p className="text-xs text-rose-600">{submissionError}</p>}
            {!session?.id && (
              <p className="text-xs text-[#133a27]/70">
                Signing in lets us link these answers to your profile for the birthday review dashboard.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBackToOccasion}
                className="rounded-full border border-[#133a27]/40 px-5 py-3 text-sm font-semibold text-[#133a27] transition hover:border-[#133a27]"
              >
                Back to Birthday
              </button>
              <button
                type="submit"
                disabled={!canSubmitAnswers || isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#133a27] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#154233] disabled:cursor-not-allowed disabled:bg-[#133a27]/40"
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

export default BirthdayQuestionnairePage;
