import { Tx } from "@/components/i18n/language-provider";
import { Badge } from "@/components/ui/badge";

type SectionTitleProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function SectionTitle({ eyebrow, title, description }: SectionTitleProps) {
  return (
    <div className="max-w-3xl">
      {eyebrow ? (
        <Badge>
          <Tx text={eyebrow} />
        </Badge>
      ) : null}
      <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        <Tx text={title} />
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-foreground/68">
          <Tx text={description} />
        </p>
      ) : null}
    </div>
  );
}
