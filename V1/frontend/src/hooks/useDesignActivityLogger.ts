import { useCallback } from 'react';
import { logUserActivity } from '../api/userActivity';
import { loadUserSession } from '../utils/userSession';

export type DesignProject = 'album' | 'book';

export function useDesignActivityLogger(project: DesignProject, userId?: string | number | null) {
  return useCallback(
    (action: string, metadata?: Record<string, unknown>) => {
      if (!action) {
        return;
      }
      let targetUserId = userId ?? null;
      if (!targetUserId && typeof window !== 'undefined') {
        const session = loadUserSession();
        targetUserId = session?.id ?? null;
      }
      if (!targetUserId) {
        return;
      }

      logUserActivity(targetUserId, {
        activity: `${project}:${action}`,
        ...(metadata ? { metadata } : {}),
      });
    },
    [project, userId]
  );
}
