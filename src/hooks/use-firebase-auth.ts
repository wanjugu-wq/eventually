import { useCallback, useEffect, useMemo, useState } from "react";
import { onIdTokenChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";

export function useFirebaseAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    return onIdTokenChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsLoading(false);
    });
  }, []);

  const fetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
      const currentUser = auth.currentUser;
      if (!currentUser) return null;
      return currentUser.getIdToken(forceRefreshToken);
    },
    [],
  );

  return useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      fetchAccessToken,
    }),
    [user, isLoading, fetchAccessToken],
  );
}
