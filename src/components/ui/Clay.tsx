import React from "react";
import { Check } from "lucide-react";

export function ClayCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`fh-clay-card border border-white/80 p-6 ${className}`}>
      {children}
    </div>
  );
}

export function ClayBanner({
  eyebrow,
  title,
  subtitle,
  actions,
  badge,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="rounded-[26px] bg-[#3B1AF5] p-2 shadow-lg sm:p-3">
      <div className="fh-clay-hero flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7 sm:py-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {eyebrow && (
              <span className="rounded-full bg-white/85 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#3B1AF5]">
                {eyebrow}
              </span>
            )}
            {badge}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141B29] sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm font-medium text-[#141B29]/85">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
    </div>
  );
}

export function ClayButton({
  variant = "primary",
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
}) {
  const base =
    "inline-flex min-h-[46px] items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60";
  const style =
    variant === "primary" ? "fh-clay-btn-primary" : "fh-clay-btn-secondary";

  return (
    <button className={`${base} ${style} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function CheckBullet({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3 text-[15px] font-medium text-[#141B29]">
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#3B1AF5]"
        style={{ boxShadow: "var(--fh-shadow-clay-pill)" }}
      >
        <Check className="h-3.5 w-3.5 stroke-[3]" />
      </span>
      <span>{text}</span>
    </li>
  );
}
