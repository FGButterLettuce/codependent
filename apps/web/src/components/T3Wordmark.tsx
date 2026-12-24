import type { SVGProps } from "react";

/**
 * Codependent's mark: two chat bubbles that overlap and share one prompt. The component keeps its
 * upstream name so merges from upstream stay small.
 */
export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 96 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M20 5h28a15 15 0 0 1 15 15v14a15 15 0 0 1-15 15H29L15 60V48A15 15 0 0 1 5 34V20A15 15 0 0 1 20 5Z"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M48 5h28a15 15 0 0 1 15 15v14a15 15 0 0 1-10 14v12L67 49H48a15 15 0 0 1-15-15V20A15 15 0 0 1 48 5Z"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
