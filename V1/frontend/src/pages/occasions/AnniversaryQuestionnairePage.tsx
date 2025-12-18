import { ChangeEvent, FormEvent, useCallback, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { loadUserSession, StoredUserSession } from '../../utils/userSession';
import { DESIGN_FLOW_ANNIVERSARY, DESIGN_FLOW_STORAGE_KEY } from '../../constants/designFlow';
import {
  INITIAL_ANSWERS,
  QUESTION_FIELDS,
  QuestionnaireAnswers,
} from './anniversaryQuestionnaireData';
import { submitQuestionnaire } from './questionnaireApi';
import { persistOccasionAnswers } from '../../utils/designFlowAnswers';

const QUESTIONNAIRE_SOURCE = 'anniversary-occasions';

type AnniversaryQuestionnairePageProps = {
  onDesignBook: () => void;
};

const AnniversaryQuestionnairePage = ({ onDesignBook }: AnniversaryQuestionnairePageProps) => {
  const navigate = useNavigate();
  const session = useMemo<StoredUserSession | null>(() => loadUserSession(), []);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>({ ...INITIAL_ANSWERS });
  const [isSubmitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const canSubmitAnswers = Object.values(answers).every((value) => value.trim().length > 0);

  const markDesignFlow = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DESIGN_FLOW_STORAGE_KEY, DESIGN_FLOW_ANNIVERSARY);
    }
  };

  const handleAnswerChange = useCallback((field: keyof QuestionnaireAnswers, value: string) => {
    setAnswers((previous) => ({ ...previous, [field]: value }));
  }, []);

  const handleBackToOccasion = useCallback(() => {
    navigate('/occasions/anniversary');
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
        occasion: 'anniversary',
        answers,
        source: QUESTIONNAIRE_SOURCE,
        activityLabel: 'anniversary_questionnaire',
        userId: session?.id,
      });

      markDesignFlow();
      persistOccasionAnswers({
        occasion: 'anniversary',
        answers: QUESTION_FIELDS.map(({ id, label }) => ({
          id: String(id),
          question: label,
          answer: answers[id],
        })),
      });
      setAnswers({ ...INITIAL_ANSWERS });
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
          <h4 className="text-3xl font-serif text-[#133a27]"style={{ fontWeight: 500,
  textTransform: "capitalize",
  fontFamily: "'Playfair Display' serif",
  fontSize: "34px",
  color: "#133a27",
  marginTop: "3px",
  marginBottom: "0",
  letterSpacing: "1.5px",}}>
            Answer a few questions
          </h4>
          <h4 className="text-3xl font-serif text-[#133a27]"style={{color: "#133a27",
    fontSize: "20px",
    margin: "0px",
    fontWeight: 600,
    fontFamily: "'Playfair Display', serif",
    lineHeight: 1.2,
    letterSpacing: "1.5px",}}>Tell us few more things about the special person</h4>
          
        </header>

        <div className="rounded-3xl border border-[#d9d9d7] bg-white p-6 shadow-xl shadow-[#133a27]/10">
          <form className="space-y-6" onSubmit={handleQuestionnaireSubmit}>
            <div className="space-y-5">
               <h4 className="" style={{ fontSize: 18, marginTop: 7,  color: "#133a27",
                  margin: "0px",
                  fontWeight: 600,
                  fontFamily: "'Playfair Display', serif",
                  lineHeight: 1.2,
                  letterSpacing: "1.5px", marginBottom:"2%" }}> Ready, Set, Answer!</h4>
              {QUESTION_FIELDS.map(({ id, label, placeholder }) => (
                <label key={id} className="flex flex-col gap-2 text-sm text-[#133a27]"style={{fontFamily: 'Kanit, sans-serif', fontSize:'16px'}}>
                  
                  <span className="text-base text-[#133a27]">{label}</span>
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
                Signing in lets us link these answers to your profile for the anniversary review dashboard.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBackToOccasion}
                className="rounded-full border border-[#133a27]/40 px-5 py-3 text-sm  text-[#133a27] transition hover:border-[#133a27]"
              style={{fontFamily: 'Kanit, sans-serif', fontSize:'16px'}}>
                Back to Anniversary
              </button>
              <button
                type="submit"
                disabled={!canSubmitAnswers || isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#133a27] px-5 py-3 text-sm  text-white transition hover:bg-[#154233] disabled:cursor-not-allowed disabled:bg-[#133a27]/40"
              style={{fontFamily: 'Kanit, sans-serif', fontSize:'16px'}}>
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

export default AnniversaryQuestionnairePage;
