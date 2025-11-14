import { useEffect, useState } from 'react';
import { loadUserSession, StoredUserSession } from '../utils/userSession';

const useProtectedSession = (onNavigateHome: () => void) => {
  const [session, setSession] = useState<StoredUserSession | null>(null);

  useEffect(() => {
    const stored = loadUserSession();
    if (!stored) {
      onNavigateHome();
      return;
    }
    setSession(stored);
  }, [onNavigateHome]);

  return session;
};

export default useProtectedSession;
