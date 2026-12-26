import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { iconGlyphs } from '../iconGlyphs';

it('matches the installed MaterialCommunityIcons font for every bundled glyph', () => {
  expect(MaterialCommunityIcons.getRawGlyphMap()).toMatchObject(iconGlyphs);
});
