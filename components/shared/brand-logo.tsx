import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({
  href = "/",
  showWordmark = false,
  size = "md",
  className = "",
}: BrandLogoProps) {
  const content = (
    <span className={`brand-logo brand-logo-${size} ${className}`.trim()}>
      <span className="brand-logo-mark" aria-hidden="true">
        CH
      </span>
      {showWordmark ? (
        <span className="brand-logo-wordmark">
          <span className="brand-logo-title">Create House</span>
          <span className="brand-logo-subtitle">Creative membership ecosystem</span>
        </span>
      ) : null}
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
