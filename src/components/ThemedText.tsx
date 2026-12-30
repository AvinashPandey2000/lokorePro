import { AppText } from './AppText';

// Existing screens and new AppText consumers share one renderer.
export const ThemedText = AppText;
export type { AppTextProps as ThemedTextProps, TextWeight } from './AppText';
