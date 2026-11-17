import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

// UX only: the backend enforces every business permission
export function useBusiness() {
  const { isAuthenticated } = useConvexAuth();
  const account = useQuery(api.business.getMine, isAuthenticated ? {} : "skip");
  return {
    account,
    isBusiness: account?.status === "approved",
    isAdmin: account?.isAdmin ?? false,
  };
}
