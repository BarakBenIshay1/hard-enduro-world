"use client";

import { AlertTriangle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-screen bg-surface pt-28 text-foreground">
      <Container className="py-16">
        <EmptyState
          icon={AlertTriangle}
          title="This page is temporarily unavailable"
          description="The archive could not load its data. Please try again shortly. No missing data has been replaced with estimates."
        />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <ButtonLink href="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
      </Container>
    </main>
  );
}
