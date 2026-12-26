import createIconSet from '@expo/vector-icons/createIconSet';
import { iconGlyphs } from './iconGlyphs';
import type { StyleProp, TextStyle } from 'react-native';

import { useTheme } from '@/theme';
import type { ColorRole } from '@/theme';

// The app's one icon family (DESIGN_RULES §1): MaterialCommunityIcons. Screens
// use semantic names; this map is the single place a glyph is chosen, so a
// visual refresh is a one-file change. `filled` picks the solid glyph (focused
// tab, selected state).

// Keep Expo's font and family, but ship only the lookup entries this app uses.
const MaterialCommunityIcons = createIconSet(
  iconGlyphs,
  'material-community',
  require('@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
);
type GlyphName = keyof typeof iconGlyphs;

const GLYPHS = {
  home: ['home-outline', 'home'],
  grid: ['view-grid-outline', 'view-grid'],
  moreGrid: ['dots-grid', 'dots-grid'],
  calendar: ['calendar-blank-outline', 'calendar-blank'],
  calendarPlus: ['calendar-plus-outline', 'calendar-plus'],
  calendarMinus: ['calendar-minus-outline', 'calendar-minus'],
  calendarCheck: ['calendar-check-outline', 'calendar-check'],
  calendarWeek: ['calendar-week', 'calendar-week'],
  clock: ['clock-outline', 'clock'],
  clockStart: ['clock-start', 'clock-start'],
  clockEnd: ['clock-end', 'clock-end'],
  clockPlus: ['clock-plus-outline', 'clock-plus'],
  users: ['account-multiple-outline', 'account-multiple'],
  patientGroup: ['account-group-outline', 'account-group'],
  globe: ['earth', 'earth'],
  userDetails: ['account-details-outline', 'account-details'],
  noShow: ['account-off-outline', 'account-off'],
  user: ['account-outline', 'account'],
  building: ['office-building-outline', 'office-building'],
  mapPin: ['map-marker-outline', 'map-marker'],
  bell: ['bell-outline', 'bell'],
  mail: ['email-outline', 'email'],
  wallet: ['wallet-outline', 'wallet'],
  gear: ['cog-outline', 'cog'],
  search: ['magnify', 'magnify'],
  plus: ['plus', 'plus'],
  minus: ['minus', 'minus'],
  chevronRight: ['chevron-right', 'chevron-right'],
  chevronLeft: ['chevron-left', 'chevron-left'],
  chevronDown: ['chevron-down', 'chevron-down'],
  chevronUp: ['chevron-up', 'chevron-up'],
  arrowRight: ['arrow-right', 'arrow-right'],
  activity: ['pulse', 'pulse'],
  check: ['check', 'check'],
  checkCircle: ['check-circle-outline', 'check-circle'],
  logout: ['logout', 'logout'],
  trash: ['trash-can-outline', 'trash-can'],
  edit: ['pencil-outline', 'pencil'],
  shield: ['shield-check-outline', 'shield-check'],
  lock: ['lock-outline', 'lock'],
  phone: ['phone-outline', 'phone'],
  video: ['video-outline', 'video'],
  close: ['close', 'close'],
  dots: ['dots-horizontal', 'dots-horizontal'],
  stethoscope: ['stethoscope', 'stethoscope'],
  briefcase: ['briefcase-outline', 'briefcase'],
  star: ['star-outline', 'star'],
  ratingStar: ['star', 'star'],
  medicalHome: ['hospital-building', 'hospital-building'],
  filter: ['filter-variant', 'filter-variant'],
  list: ['format-list-bulleted', 'format-list-bulleted'],
  menu: ['menu', 'menu'],
  chat: ['chat-outline', 'chat'],
  send: ['send-outline', 'send'],
  upload: ['upload-outline', 'upload'],
  camera: ['camera-outline', 'camera'],
  image: ['image-outline', 'image'],
  clipboard: ['clipboard-text-outline', 'clipboard-text'],
  fileText: ['file-document-outline', 'file-document'],
  play: ['play-outline', 'play'],
  pill: ['pill', 'pill'],
  info: ['information-outline', 'information'],
  warningTriangle: ['alert-outline', 'alert'],
  alertCircle: ['alert-circle-outline', 'alert-circle'],
  sunrise: ['weather-sunset-up', 'weather-sunset-up'],
  moon: ['weather-night', 'weather-night'],
  sun: ['white-balance-sunny', 'white-balance-sunny'],
  heart: ['heart-outline', 'heart'],
  eye: ['eye-outline', 'eye'],
  eyeOff: ['eye-off-outline', 'eye-off'],
  translate: ['translate', 'translate'],
  wifiOff: ['wifi-off', 'wifi-off'],
  refresh: ['refresh', 'refresh'],
  circle: ['checkbox-blank-circle-outline', 'checkbox-blank-circle'],
  cash: ['cash', 'cash'],
  timer: ['timer-outline', 'timer'],
  idCard: ['card-account-details-outline', 'card-account-details'],
  insurance: ['shield-plus-outline', 'shield-plus'],
  doctor: ['doctor', 'doctor'],
  history: ['history', 'history'],
  radioOn: ['radiobox-marked', 'radiobox-marked'],
  lockCheck: ['lock-check-outline', 'lock-check'],
  medicalBag: ['medical-bag', 'medical-bag'],
  checkDecagram: ['check-decagram', 'check-decagram'],
  checkAll: ['check-all', 'check-all'],
  closeCircle: ['close-circle-outline', 'close-circle'],
  seat: ['seat-outline', 'seat'],
  chartLine: ['chart-line', 'chart-line'],
  clockCheck: ['clock-check-outline', 'clock-check'],
  coffee: ['coffee-outline', 'coffee'],
  cancel: ['cancel', 'cancel'],
  shieldOutline: ['shield-outline', 'shield'],
  shieldAccount: ['shield-account-outline', 'shield-account'],
} as const satisfies Record<string, readonly [GlyphName, GlyphName]>;

export type IconName = keyof typeof GLYPHS;

export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

export interface IconProps {
  name: IconName;
  size?: number;
  /** A theme colour role; ignored when `colorValue` is given. */
  color?: ColorRole;
  /** A resolved colour for callers that already hold one (e.g. an active tint). */
  colorValue?: string;
  filled?: boolean;
  style?: StyleProp<TextStyle>;
}

/** Decorative by default: pair it with text or an accessibilityLabel on its pressable. */
export function Icon({ name, size = 20, color = 'textMuted', colorValue, filled = false, style }: IconProps) {
  const theme = useTheme();
  const [outline, solid] = GLYPHS[name];
  return (
    <MaterialCommunityIcons
      name={filled ? solid : outline}
      size={size}
      color={colorValue ?? theme.colors[color]}
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
