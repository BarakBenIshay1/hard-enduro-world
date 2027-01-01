import { Tx } from "@/components/i18n/language-provider";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
};

export function MetricCard({ label, value, detail, icon: Icon }: MetricCardProps) {
  return (
    <Card className="p-5">
      <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
      <p className="mt-6 text-xs uppercase tracking-[0.16em] text-foreground/[0.48]">
        <Tx text={label} />
      </p>
      <p className="mt-2 text-3xl font-black">
        <Tx text={value} />
      </p>
      {detail ? (
        <p className="mt-2 text-sm text-foreground/[0.58]">
          <Tx text={detail} />
        </p>
      ) : null}
    </Card>
  );
}
