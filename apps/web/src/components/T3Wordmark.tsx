import type { SVGProps } from "react";
import smallLogoUrl from "../../../../assets/codependent/logo-small.svg";

/**
 * Codependent's logo at icon size. The component keeps its upstream name so merges from upstream
 * stay small.
 */
export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <image href={smallLogoUrl} width="100" height="100" />
    </svg>
  );
}
