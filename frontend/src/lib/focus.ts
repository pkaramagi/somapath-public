/**
 * Moves keyboard focus after React has rendered the change that caused it, so a keyboard or
 * screen-reader user keeps their place. The target is looked up when the timer fires, because the
 * element often does not exist until the state change has rendered.
 */
export function focusSoon(target: string | (() => HTMLElement | null | undefined)): void {
  window.setTimeout(() => {
    const element = typeof target === 'string' ? document.getElementById(target) : target();
    element?.focus();
  }, 0);
}
