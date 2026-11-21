import { forwardRef, useCallback, useState } from "react";
import { type VariantProps } from "class-variance-authority";
import { Loader2, LogIn, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { signInWithPopup } from "firebase/auth";
import { Link } from "react-router-dom";
import { auth, googleProvider } from "@/lib/firebase";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { Button, buttonVariants } from "@/components/ui/button.tsx";

export interface SignInButtonProps
  extends
    Omit<React.ComponentProps<"button">, "onClick">,
    VariantProps<typeof buttonVariants> {
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  showIcon?: boolean;
  signInText?: string;
  signOutText?: string;
  loadingText?: string;
  asChild?: boolean;
}

export const SignInButton = forwardRef<HTMLButtonElement, SignInButtonProps>(
  (
    {
      onClick,
      disabled,
      showIcon = true,
      signInText = "Sign in",
      loadingText = "Signing in...",
      className,
      variant,
      size,
      asChild = false,
      ...props
    },
    ref,
  ) => {
    const { isAuthenticated, isLoading } = useFirebaseAuth();
    const [isAuthenticating, setIsAuthenticating] = useState(false);

    const handleClick = useCallback(
      async (event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        setIsAuthenticating(true);

        try {
          await signInWithPopup(auth, googleProvider);
        } catch (err) {
          const error =
            err instanceof Error ? err : new Error("Authentication failed");

          toast.error("Login error", { description: error.message });
          console.error("Authentication error:", error);
        } finally {
          setIsAuthenticating(false);
        }
      },
      [onClick],
    );

    const busy = isLoading || isAuthenticating;

    if (isAuthenticated) {
      return (
        <Button
          ref={ref}
          asChild
          variant={variant}
          size={size}
          className={className}
          disabled={disabled}
          {...props}
        >
          <Link to="/dashboard">
            Go to dashboard
            {showIcon && <ArrowRight className="size-4" />}
          </Link>
        </Button>
      );
    }

    return (
      <Button
        ref={ref}
        onClick={handleClick}
        disabled={disabled || busy}
        variant={variant}
        size={size}
        className={className}
        asChild={asChild}
        {...props}
      >
        {showIcon &&
          (busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogIn className="size-4" />
          ))}
        {busy ? loadingText : signInText}
      </Button>
    );
  },
);

SignInButton.displayName = "SignInButton";
