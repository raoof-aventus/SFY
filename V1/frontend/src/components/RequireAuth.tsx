import { ReactNode, useEffect, useRef } from "react";
import { Navigate } from "react-router-dom";
import { StoredUserSession } from "../utils/userSession";

type RequireAuthProps = {
  session: StoredUserSession | null;
  onRequireLogin?: () => void;
  children: ReactNode;
};

const RequireAuth = ({ session, onRequireLogin, children }: RequireAuthProps) => {
  const triggeredRef = useRef(false);

  useEffect(() => {
    if (session?.id) {
      triggeredRef.current = false;
      return;
    }
    if (triggeredRef.current) {
      return;
    }
    onRequireLogin?.();
    triggeredRef.current = true;
  }, [onRequireLogin, session?.id]);

  if (session?.id) {
    return <>{children}</>;
  }

  return <Navigate to="/login" replace />;
};

export default RequireAuth;
