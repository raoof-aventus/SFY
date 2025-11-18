import { resolveApiUrl } from '../../utils/apiBase';

const USERS_BASE_URL = resolveApiUrl('/api/users', import.meta.env.VITE_USERS_BASE_URL);
const QUESTIONNAIRE_BASE_URL = resolveApiUrl('/api/questionnaires');

export type QuestionnaireSubmissionParams = {
  occasion: string;
  answers: Record<string, string>;
  source: string;
  activityLabel: string;
  userId?: number | string | null;
};

export async function submitQuestionnaire(params: QuestionnaireSubmissionParams) {
  const { occasion, answers, source, activityLabel, userId } = params;
  const normalizedUserId =
    userId !== undefined && userId !== null ? Number(userId) : null;
  const validUserId =
    Number.isFinite(normalizedUserId) && normalizedUserId > 0 ? normalizedUserId : null;

  const requests: Promise<void>[] = [];

  if (QUESTIONNAIRE_BASE_URL) {
    requests.push(
      fetch(QUESTIONNAIRE_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          occasion,
          answers,
          metadata: { source },
          ...(validUserId ? { userId: validUserId } : {}),
        }),
      }).then((response) => {
        if (!response.ok) {
          throw new Error('Unable to save your answers right now.');
        }
      }),
    );
  }

  if (USERS_BASE_URL && validUserId) {
    requests.push(
      fetch(`${USERS_BASE_URL}/${validUserId}/activity`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          activity: activityLabel,
          metadata: {
            answers,
            source,
          },
        }),
      }).then((response) => {
        if (!response.ok) {
          throw new Error('Unable to save your answers right now.');
        }
      }),
    );
  }

  if (!requests.length) {
    throw new Error('No questionnaire endpoint is configured.');
  }

  await Promise.all(requests);
}
