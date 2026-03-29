import { useEffect, useState, useCallback } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth } from "../lib/firebase";
import { logout as logoutService } from "../services/auth";

interface UseAuthReturn {
  user: User | null;
  loading: boolean;
  error: Error | null;
  logout: () => Promise<void>;
}

/**
 * Hook to monitor Firebase authentication state
 * Automatically detects login/logout changes and persists session
 *
 * Usage:
 *   const { user, loading, error, logout } = useAuth();
 *   if (loading) return <LoadingSpinner />;
 *   if (!user) return <LoginPage />;
 *   return <Dashboard />;
 */
export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Set up listener for auth state changes
    const unsubscribe = onAuthStateChanged(
      auth,
      (authUser) => {
        setUser(authUser);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, []);

  // Logout handler with error handling
  const handleLogout = useCallback(async () => {
    try {
      setError(null);
      await logoutService();
      setUser(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Logout failed"));
      throw err;
    }
  }, []);

  return {
    user,
    loading,
    error,
    logout: handleLogout,
  };
}
