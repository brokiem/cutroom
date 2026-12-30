import type { Transition } from 'motion/react';

/**
 * Cutroom Motion-Language Spec (Calm-Sharp / After Effects Graph-Editor)
 *
 * Personality: precise, trustworthy, deliberate (0% overshoot).
 * Base timing unit: 0.28s.
 *
 * - Enter: cubic-bezier(0.16, 1, 0.3, 1) — easeOutExpo (~85% decel influence)
 * - Exit:  cubic-bezier(0.5, 0, 0.75, 0) — easeInQuart (crisp pull-away)
 * - Move:  cubic-bezier(0.76, 0, 0.24, 1) — easeInOutQuart (punchy reposition)
 */
export const EASE_ENTER = [0.16, 1, 0.3, 1] as const;
export const EASE_EXIT = [0.5, 0, 0.75, 0] as const;
export const EASE_MOVE = [0.76, 0, 0.24, 1] as const;

export const MICRO_TRANSITION: Transition = {
  duration: 0.14,
  ease: EASE_ENTER,
};

export const ENTER_FAST: Transition = {
  duration: 0.22,
  ease: EASE_ENTER,
};

export const ENTER_BASE: Transition = {
  duration: 0.34,
  ease: EASE_ENTER,
};

export const ENTER_PANEL: Transition = {
  duration: 0.4,
  ease: EASE_ENTER,
};

export const EXIT_FAST: Transition = {
  duration: 0.16,
  ease: EASE_EXIT,
};

export const EXIT_BASE: Transition = {
  duration: 0.22,
  ease: EASE_EXIT,
};

export const MOVE_PILL: Transition = {
  duration: 0.3,
  ease: EASE_MOVE,
};

export const MOVE_INDICATOR: Transition = {
  duration: 0.32,
  ease: EASE_MOVE,
};

/** 40ms top-to-bottom cascade capped at 320ms so large lists stay decisive. */
export function staggerDelay(index: number, step = 0.04, maxTotal = 0.32): number {
  return Math.min(index * step, maxTotal);
}
