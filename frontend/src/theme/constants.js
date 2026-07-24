import { colors } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';
import { radius } from './radius';
import { shadows } from './shadows';
import { animations } from './animations';

export const theme = {
  colors,
  typography,
  spacing,
  radius,
  shadows,
  animations,
  breakpoints: {
    mobile: '@media (min-width: 320px)',
    tablet: '@media (min-width: 768px)',
    laptop: '@media (min-width: 1024px)',
    desktop: '@media (min-width: 1440px)',
  },
};
