import { useId } from "react";
import type { ReactNode } from "react";

/** The shared frame for a settings page: a titled section and a readable column. */
const SettingsPage = ({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) => {
  const headingId = useId();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-6 py-8 md:py-10">
      <section aria-labelledby={headingId} className="flex flex-col gap-group">
        <div className="flex items-center justify-between gap-related px-4">
          <h1 id={headingId} className="text-subtitle">
            {title}
          </h1>
          {actions === undefined ? null : (
            <div className="flex shrink-0 items-center gap-related">
              {actions}
            </div>
          )}
        </div>
        {children}
      </section>
    </div>
  );
};

export { SettingsPage };
