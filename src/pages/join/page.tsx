import { useState } from "react";
import { Authenticated, AuthLoading, Unauthenticated, useMutation, useQuery } from "convex/react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { UsersThree } from "@phosphor-icons/react";
import { api } from "@/convex/_generated/api.js";
import BackButton from "@/components/back-button.tsx";
import Logo from "@/components/logo.tsx";
import { Button } from "@/components/ui/button.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { getErrorMessage } from "@/lib/format.ts";

function JoinButton({ code }: { code: string }) {
  const join = useMutation(api.team.join);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const handle = async () => {
    setBusy(true);
    try {
      await join({ code });
      toast.success("You've joined the team");
      navigate("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not join"));
      setBusy(false);
    }
  };
  return <Button size="lg" disabled={busy} className="cursor-pointer rounded-full px-7" onClick={() => void handle()}>Join team</Button>;
}

export default function JoinTeamPage() {
  const { code = "" } = useParams();
  const invite = useQuery(api.team.previewInvite, { code });

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <div className="absolute top-6 left-6">
        <BackButton to="/" label="Home" />
      </div>
      <Logo />
      <UsersThree size={52} weight="light" className="mt-12" />
      {invite === undefined ? (
        <Skeleton className="mt-6 h-12 w-72" />
      ) : invite === null ? (
        <>
          <p className="pt-6 font-serif text-[40px] leading-none tracking-[-0.04em]">Invite not valid</p>
          <p className="pt-3 text-muted-foreground">Ask for a fresh invite link.</p>
        </>
      ) : (
        <>
          <p className="pt-6 font-serif text-[clamp(2.2rem,6vw,3.5rem)] leading-none tracking-[-0.04em] text-balance">
            Join {invite.businessName}
          </p>
          <p className="max-w-sm pt-4 text-muted-foreground">You'll be able to create and manage their client events from your dashboard.</p>
          <div className="pt-8">
            <AuthLoading><Skeleton className="h-11 w-36 rounded-full" /></AuthLoading>
            <Unauthenticated>
              <SignInButton size="lg" className="rounded-full px-7" />
              <p className="pt-3 text-[13px] text-muted-foreground">After signing in, open this invite link again to join.</p>
            </Unauthenticated>
            <Authenticated><JoinButton code={code} /></Authenticated>
          </div>
        </>
      )}
    </div>
  );
}