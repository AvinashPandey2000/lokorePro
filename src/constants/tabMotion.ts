/** Liquid-tab geometry and spring tuning. Distances use the theme's spacing. */
export const TAB_MOTION = {
  chipWidth: 56,
  chipHeight: 32,
  maxStretch: 0.3,
  pressStretch: 0.08,
  pressSquash: 0.06,
  leadingSpring: { mass: 0.7, damping: 24, stiffness: 340 },
  trailingSpring: { mass: 0.9, damping: 25, stiffness: 190 },
  touchSpring: { mass: 0.6, damping: 20, stiffness: 280 },
} as const;
