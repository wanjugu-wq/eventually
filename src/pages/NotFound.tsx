import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import BackButton from "@/components/back-button.tsx";
import { Button } from "@/components/ui/button.tsx";

export default function NotFound() {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
          <h2 className="text-2xl font-semibold">Page Not Found</h2>
        </div>
        <p className="text-lg text-muted-foreground max-w-md mx-auto">
          This page does not exist.
        </p>
        <div className="flex flex-col items-center gap-4 pt-4">
          <Button asChild>
            <Link to="/">Return to Home</Link>
          </Button>
          <BackButton to="/" label="Go back" preferHistory />
        </div>
      </div>
    </div>
  );
}