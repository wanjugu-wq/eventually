import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { toast } from "sonner";
import { SignOut } from "@phosphor-icons/react";
import BackButton from "@/components/back-button.tsx";
import Logo from "@/components/logo.tsx";
import { Button } from "@/components/ui/button.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { useBusiness } from "@/hooks/use-business.ts";
import { auth } from "@/lib/firebase.ts";

function HeaderLinks() {
  const { isBusiness, isAdmin, account } = useBusiness();
  const links = [
    ...(isBusiness || (account?.teams.length ?? 0) > 0 ? [{ to: "/dashboard/business", label: "Business & team" }] : []),
    ...(isAdmin ? [{ to: "/dashboard/admin", label: "Admin" }] : []),
  ];
  return links.map((l) => (
    <Link key={l.to} to={l.to} className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">{l.label}</Link>
  ));
}

function SignOutButton() {
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out");
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      className="cursor-pointer gap-1.5 text-[13px]"
      aria-label="Sign out"
      onClick={() => void handleSignOut()}
    >
      <SignOut size={16} />
      <span className="hidden sm:inline">Sign out</span>
    </Button>
  );
}

export default function DashboardLayout() {
  const { user } = useFirebaseAuth();
  const { pathname } = useLocation();
  // Other dashboard pages have their own back button; only the main dashboard goes back to the landing page
  const isDashboardHome = pathname.replace(/\/+$/, "") === "/dashboard";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[1300px] items-center justify-between gap-4 px-5 py-4 md:px-10">
          <Logo to="/dashboard" />
          <div className="flex items-center gap-4">
            <Authenticated>
              <HeaderLinks />
              <span className="hidden text-[13px] text-muted-foreground lg:inline">
                {user?.displayName ?? user?.email}
              </span>
              <SignOutButton />
            </Authenticated>
            <Unauthenticated>
              <SignInButton variant="ghost" size="sm" />
            </Unauthenticated>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1300px] px-5 py-8 md:px-10 md:py-12">
        {isDashboardHome && (
          <div className="pb-6">
            <BackButton to="/" label="Back to home" />
          </div>
        )}
        <AuthLoading>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </AuthLoading>
        <Unauthenticated>
          <div className="mx-auto max-w-md py-20 text-center">
            <h1 className="font-serif text-[48px] leading-none tracking-[-0.05em]">Host sign in</h1>
            <p className="pt-4 text-muted-foreground">Sign in to create and manage your events.</p>
            <div className="pt-8">
              <SignInButton size="lg" className="rounded-full px-7" />
            </div>
          </div>
        </Unauthenticated>
        <Authenticated>
          <Outlet />
        </Authenticated>
      </main>
    </div>
  );
}