import { ConvexProviderWithAuth, ConvexReactClient } from "convex/react";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { SyncUser } from "./sync-user";

const convexUrl = import.meta.env.VITE_CONVEX_URL ?? "http://localhost:3000";
const convex = new ConvexReactClient(convexUrl);

export function ConvexProvider({ children }: { children: React.ReactNode }) {
  return (
    <ConvexProviderWithAuth client={convex} useAuth={useFirebaseAuth}>
      <SyncUser />
      {children}
    </ConvexProviderWithAuth>
  );
}
