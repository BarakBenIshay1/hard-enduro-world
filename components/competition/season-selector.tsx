import { Tx } from "@/components/i18n/language-provider";
import { cn } from "@/lib/cn";

export type SeasonSelectorOption = {
  value: string;
  label: string;
};

type SeasonSelectorProps = {
  value: string;
  onChange: (value: string) => void;
  options: SeasonSelectorOption[];
  label?: string;
};

export function SeasonSelector({
  value,
  onChange,
  options,
  label = "Season",
}: SeasonSelectorProps) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-semibold text-foreground/[0.64]">
        <Tx text={label} />
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-11 rounded-md border border-border bg-surface px-3 text-sm font-semibold",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <option value="all">
          <Tx text={"All"} />
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            <Tx text={option.label} />
          </option>
        ))}
      </select>
    </label>
  );
}
