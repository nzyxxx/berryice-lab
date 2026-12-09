import { SiteHeader } from "@/components/lab/site-header";
import { SiteShell } from "@/components/lab/site-shell";
import Link from "next/link";
import type { ReactNode } from "react";

function backText(label: string) {
  if (label.startsWith("返回") || label.startsWith("回到")) return label;
  return `返回${label}`;
}

export function PageShell({
  children,
  backHref,
  backLabel = "返回",
  hideFooter = false,
}: {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  hideFooter?: boolean;
}) {
  return (
    <SiteShell hideFooter={hideFooter}>
      <SiteHeader />
      {backHref && backHref !== "/" ? (
        <div className="mx-auto w-full max-w-6xl px-6 pt-6">
          <Link
            href={backHref}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm tracking-normal text-lab-ink-muted outline-none hover:text-lab-ink focus-visible:ring-2 focus-visible:ring-lab-primary"
          >
            <span aria-hidden>←</span>
            {backText(backLabel)}
          </Link>
        </div>
      ) : null}
      {children}
    </SiteShell>
  );
}
