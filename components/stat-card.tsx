import { Tx } from "@/components/i18n/language-provider";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

type StatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
};

export function StatCard({ label, value, icon: Icon }: StatCardProps) {
  return (
    <Card className="group p-5">
      <Icon className="mb-5 h-5 w-5 text-accent" aria-hidden="true" />
      <p className="text-sm text-foreground/64">
        <Tx text={label} />
      </p>
      <p className="mt-1 text-2xl font-semibold">
        <Tx text={value} />
      </p>
    </Card>
  );
}
