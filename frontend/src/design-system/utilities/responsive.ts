// Responsive utility functions

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export const isMobile = (width: number): boolean => width < breakpoints.md;
export const isTablet = (width: number): boolean =>
  width >= breakpoints.md && width < breakpoints.lg;
export const isDesktop = (width: number): boolean => width >= breakpoints.lg;
