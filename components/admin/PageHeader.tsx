import { Fragment } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type Crumb = { href: string; label: string };

export default function PageHeader({
  back,
  title,
  meta,
  actions,
}: {
  back?: Crumb[];
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        {back && (
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <ArrowLeft aria-hidden className="size-4 text-fg-3" />
            {back.map((crumb, i) => (
              <Fragment key={crumb.href}>
                {i > 0 && <span aria-hidden className="text-fg-3">/</span>}
                <Link
                  href={crumb.href}
                  className="rounded-sm text-fg-2 transition-colors duration-150 ease-out hover:text-fg"
                >
                  {crumb.label}
                </Link>
              </Fragment>
            ))}
          </nav>
        )}
        <h1 className="font-russo text-title break-words text-fg uppercase">{title}</h1>
        {meta && <p className="text-base text-fg-2">{meta}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-col gap-3 sm:flex-row">{actions}</div>}
    </header>
  );
}
