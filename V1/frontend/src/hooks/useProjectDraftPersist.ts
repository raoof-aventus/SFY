import { useCallback, useState } from 'react';
import { projectDraftsBaseUrl } from '../pages/dashboardHelpers';

type ProjectType = 'album' | 'book';

type UseProjectDraftPersistConfig = {
  projectType: ProjectType;
  userId?: number | string | null;
  initialDraftId?: number | null;
  initialProjectKey?: string | null;
};

export type DraftSavePayload = {
  step: number;
  title?: string | null;
  coverImageUrl?: string | null;
  payload?: unknown;
};

export type DraftRecord = {
  id: number;
  userId: number;
  projectKey: string;
  projectType: ProjectType;
  step: number;
  title?: string | null;
  coverImageUrl?: string | null;
  payload?: string | null;
  createdAt: string;
  updatedAt: string;
};

const createProjectKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(16).slice(2)}`;
};

export const useProjectDraftPersist = ({
  projectType,
  userId,
  initialDraftId = null,
  initialProjectKey = null,
}: UseProjectDraftPersistConfig) => {
  const [draftId, setDraftId] = useState<number | null>(initialDraftId);
  const [projectKey, setProjectKey] = useState<string>(() => initialProjectKey ?? createProjectKey());
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registerDraft = useCallback((id: number | null, key?: string | null) => {
    setDraftId(id);
    if (typeof key === 'string' && key.length) {
      setProjectKey(key);
    } else if (key === null) {
      setProjectKey(createProjectKey());
    }
  }, []);

  const persistDraft = useCallback(
    async (savePayload: DraftSavePayload) => {
      if (!userId) {
        return null;
      }
      setSaving(true);
      setError(null);
      const endpoint = draftId ? `${projectDraftsBaseUrl}/${draftId}` : projectDraftsBaseUrl;
      const method = draftId ? 'PUT' : 'POST';
      try {
        const response = await fetch(endpoint, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...savePayload,
            userId: Number(userId),
            projectType,
            projectKey,
          }),
        });
        if (!response.ok) {
          throw new Error('Unable to save your draft right now.');
        }
        const record: DraftRecord = await response.json();
        setDraftId(record.id);
        setProjectKey(record.projectKey);
        return record;
      } catch (persistError) {
        setError(persistError instanceof Error ? persistError.message : 'Unable to save your draft.');
        throw persistError;
      } finally {
        setSaving(false);
      }
    },
    [draftId, projectKey, projectType, userId]
  );

  return {
    draftId,
    projectKey,
    persistDraft,
    isSaving,
    error,
    registerDraft,
  };
};
