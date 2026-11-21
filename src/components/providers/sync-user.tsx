import { useEffect, useRef } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";

export function SyncUser() {
  const { isAuthenticated } = useConvexAuth();
  const { user } = useFirebaseAuth();
  const updateCurrentUser = useMutation(api.users.updateCurrentUser);
  const syncedUid = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      syncedUid.current = null;
      return;
    }

    if (syncedUid.current === user.uid) return;

    let cancelled = false;

    updateCurrentUser()
      .then(() => {
        if (!cancelled) syncedUid.current = user.uid;
      })
      .catch((error) => {
        console.error("Failed to sync user with Convex:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, updateCurrentUser]);

  return null;
}
