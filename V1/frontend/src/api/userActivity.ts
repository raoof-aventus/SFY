import { resolveApiUrl } from '../utils/apiBase';

const USERS_BASE_URL = resolveApiUrl('/api/users', import.meta.env.VITE_USERS_BASE_URL);

type ActivityMetadata = Record<string, unknown>;

const normalizeUserId = (value: string | number | undefined | null) => {
  if (value === undefined || value === null) {
    return null;
  }
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : null;
};

export type UserActivityPayload = {
  activity: string;
  metadata?: ActivityMetadata;
};

export async function logUserActivity(userId: string | number | undefined | null, payload: UserActivityPayload) {
  if (!USERS_BASE_URL || !payload?.activity) {
    return;
  }

  const normalizedUserId = normalizeUserId(userId);
  if (!normalizedUserId) {
    return;
  }

  try {
    const response = await fetch(`${USERS_BASE_URL}/${normalizedUserId}/activity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        activity: payload.activity,
        ...(payload.metadata ? { metadata: payload.metadata } : {}),
      }),
    });

    if (!response.ok) {
      // eslint-disable-next-line no-console
      console.warn('Failed to record user activity', response.status);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('Failed to record user activity', error);
  }
}

