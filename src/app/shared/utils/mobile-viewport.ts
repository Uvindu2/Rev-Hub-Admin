/** Keep responsive defaults aligned with the application's 767px mobile breakpoint. */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(max-width: 767px)').matches ?? window.innerWidth <= 767;
}
