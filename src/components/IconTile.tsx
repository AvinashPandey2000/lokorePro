import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

import { Icon } from './Icon';
import type { IconName } from './Icon';

export type IconTileTone = 'brand' | 'accent' | 'info' | 'warning' | 'danger' | 'muted';

const TONES: Record<IconTileTone, { bg: ColorRole; fg: ColorRole }> = {
  brand: { bg: 'primarySoft', fg: 'primary' },
  accent: { bg: 'warningSurface', fg: 'warning' },
  info: { bg: 'infoSurface', fg: 'primaryStrong' },
  warning: { bg: 'warningSurface', fg: 'warning' },
  danger: { bg: 'dangerSurface', fg: 'danger' },
  muted: { bg: 'surfaceMuted', fg: 'textMuted' },
};

export interface IconTileProps {
  icon: IconName;
  tone?: IconTileTone;
  size?: number;
  round?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A tinted square/circle holding one icon — the leading slot of rows and cards. */
export function IconTile({ icon, tone = 'brand', size = 36, round = false, style }: IconTileProps) {
  const theme = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: round ? size / 2 : theme.radius.md,
          backgroundColor: theme.colors[bg],
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={fg} />
    </View>
  );
}
