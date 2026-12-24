import type { Options } from 'canvas-confetti';

export function fireConfetti(options: Options = {}): void {
  if (typeof window === 'undefined') return;
  const isLite = typeof document !== 'undefined' && document.body.classList.contains('lite-mode');
  if (isLite) return;
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  void import('canvas-confetti')
    .then((mod) => {
      const confetti = mod.default;
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.6 },
        ...options,
      });
    })
    .catch(() => {
      // Ignore lazy chunk errors offline
    });
}
