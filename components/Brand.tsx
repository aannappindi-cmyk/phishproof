import Link from "next/link";

export function BrandMark({ size = 26, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 4 6.5v8.2C4 22.3 9.1 28.2 16 30c6.9-1.8 12-7.7 12-15.3V6.5z" fill={light ? "#ffffff" : "#0e2c4a"} />
      <path
        d="m10.5 16.2 3.8 3.8 7.4-7.6"
        fill="none"
        stroke={light ? "#0e2c4a" : "#ffffff"}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Brand({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="brand" aria-label="PhishProof home">
      <BrandMark light={light} />
      <span className="brand-name">PhishProof</span>
    </Link>
  );
}
