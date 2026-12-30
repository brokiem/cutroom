import type { Transition } from 'motion/react';

/**
 * Cutroom Motion System — tactile, snappy, After Effects–inspired physics.
 * Combines fast launches, subtle overshoot springs, and brisk whip exits.
 */
export const EASE_ENTER = [0.16, 1, 0.3, 1] as const;
export const EASE_SNAP = [0.22, 1.35, 0.36, 1] as const;
export const EASE_EXIT = [0.55, 0, 0.85, 0.2] as const;

/** Magnetic, snappy spring for pills, toggles, and active indicators. */
export const SPRING_PILL: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 28,
  mass: 0.7,
};

/** Weighted spring with crisp settle for panels, modals, and the player dock. */
export const SPRING_SURFACE: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 26,
  mass: 0.85,
};

/** Energetic spring for cascading track rows. */
export const SPRING_ROW: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 30,
  mass: 0.75,
};

export const ENTER_FAST: Transition = {
  duration: 0.18,
  ease: EASE_SNAP,
};

export const ENTER_BASE: Transition = {
  duration: 0.28,
  ease: EASE_ENTER,
};

export const ENTER_PANEL: Transition = SPRING_SURFACE;

export const EXIT_FAST: Transition = {
  duration: 0.13,
  ease: EASE_EXIT,
};

export const EXIT_BASE: Transition = {
  duration: 0.18,
  ease: EASE_EXIT,
};

export const MOVE_PILL: Transition = SPRING_PILL;
export const MOVE_INDICATOR: Transition = SPRING_PILL;

/** Tight 35ms cascade capped so lists snap in with rhythm. */
export function staggerDelay(index: number, step = 0.035, maxTotal = 0.28): number {
  return Math.min(index * step, maxTotal);
}
