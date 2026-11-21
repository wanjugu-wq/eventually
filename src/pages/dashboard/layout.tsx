import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { Link, Outlet } from "react-router-dom";
import Logo from "@/components/logo.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { useBusiness } from "@/hooks/use-business.ts";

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

export default function DashboardLayout() {
  const { user } = useFirebaseAuth();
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
            </Authenticated>
            <SignInButton variant="ghost" size="sm" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1300px] px-5 py-8 md:px-10 md:py-12">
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
