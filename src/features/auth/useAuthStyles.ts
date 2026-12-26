import { makeStyles } from '@/theme';

export const useAuthStyles = makeStyles(theme => ({
  submit: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primaryStrong,
    borderColor: theme.colors.primaryStrong,
    ...theme.shadow.card,
  },
}));
