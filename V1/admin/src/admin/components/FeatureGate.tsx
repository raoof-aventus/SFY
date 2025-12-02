import type { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../lib/authContext';

interface FeatureGateProps extends PropsWithChildren {
  feature: string;
  fallbackPath?: string;
}

export default function FeatureGate({ feature, fallbackPath, children }: FeatureGateProps) {
  const { hasFeature, firstFeature } = useAuth();

  if (!hasFeature(feature)) {
    const fallback = fallbackPath ?? (firstFeature ? `/${firstFeature}` : '/dashboard');
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
