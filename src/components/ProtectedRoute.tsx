import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading, authDisabled } = useAuth();

  console.log('ProtectedRoute - Loading:', loading, 'User:', user?.email || 'none', 'AuthDisabled:', authDisabled);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (authDisabled) {
    console.log('Auth disabled - allowing access in local mode');
    return (
      <>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 text-yellow-800 dark:text-yellow-200 p-4 mb-4">
          <p className="font-bold">⚠️ Running in Local Mode</p>
          <p className="text-sm">Authentication is disabled. All data is stored locally in your browser.</p>
        </div>
        {children}
      </>
    );
  }

  if (!user) {
    console.log('No user found, redirecting to /auth');
    return <Navigate to="/auth" replace />;
  }

  console.log('User authenticated, rendering protected content');
  return <>{children}</>;
};
