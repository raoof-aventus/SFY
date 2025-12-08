export type OccasionAnswerEntry = {
  id: string;
  question: string;
  answer: string;
};

export type OccasionAnswersSnapshot = {
  occasion: string;
  storedAt: string;
  answers: OccasionAnswerEntry[];
};

const DESIGN_FLOW_ANSWERS_STORAGE_KEY = 'stories-design-flow-answers';
const MAX_AGE_MS = 1000 * 60 * 60 * 6; // 6 hours

const getSessionStorage = () => {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch (error) {
    console.warn('Session storage unavailable', error);
    return null;
  }
};

export const persistOccasionAnswers = (payload: {
  occasion: string;
  answers: OccasionAnswerEntry[];
}) => {
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }
  const snapshot: OccasionAnswersSnapshot = {
    occasion: payload.occasion,
    answers: payload.answers,
    storedAt: new Date().toISOString(),
  };
  try {
    storage.setItem(DESIGN_FLOW_ANSWERS_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    console.warn('Unable to persist design flow answers', error);
  }
};

export const loadOccasionAnswers = (): OccasionAnswersSnapshot | null => {
  const storage = getSessionStorage();
  if (!storage) {
    return null;
  }
  const raw = storage.getItem(DESIGN_FLOW_ANSWERS_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as OccasionAnswersSnapshot;
    if (!parsed || !Array.isArray(parsed.answers)) {
      return null;
    }
    const storedTime = parsed.storedAt ? new Date(parsed.storedAt).getTime() : NaN;
    if (Number.isFinite(storedTime) && Date.now() - storedTime > MAX_AGE_MS) {
      storage.removeItem(DESIGN_FLOW_ANSWERS_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch (error) {
    console.warn('Failed to read design flow answers from storage', error);
    return null;
  }
};

export const clearOccasionAnswers = () => {
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }
  storage.removeItem(DESIGN_FLOW_ANSWERS_STORAGE_KEY);
};
