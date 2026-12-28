import "react";

declare module "react" {
  /** Lets inline styles set CSS variables. */
  interface CSSProperties {
    [variable: `--${string}`]: string | undefined;
  }
}
