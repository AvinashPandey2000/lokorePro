import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Animated, { useAnimatedScrollHandler, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { TABLET_CONTENT_MAX } from '@/constants/layout';
import { useLocale } from '@/core/i18n/useLocale';
import { introCompleted } from '@/core/store/preferencesSlice';
import { useAppDispatch } from '@/core/store/hooks';
import { SlideIllustration } from '@/features/intro/components/SlideIllustration';
import { makeStyles, useTheme } from '@/theme';

// Intro slider on the navy brand panel: badge → headline → supporting line →
// check bullets. Copy lives in the translations under `intro.slides.<id>`.

type SlideId = 'login' | 'getStarted' | 'otp';

const SLIDES: { id: SlideId; image: number }[] = [
  { id: 'login', image: require('@assets/images/intro/practice.png') },
  { id: 'getStarted', image: require('@assets/images/intro/clinic.png') },
  { id: 'otp', image: require('@assets/images/intro/security.png') },
];
const BULLETS = ['b1', 'b2', 'b3'] as const;
const LOGO = require('@assets/images/loctoreLogo2.png');
// Vertical navy → bright blue panel, as in the design (stops at 0 / 38 / 72 / 100%).
const GRADIENT_LOCATIONS = [0, 0.38, 0.72, 1] as const;

const useStyles = makeStyles((theme) => ({
  fill: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
  },
  logo: { width: 95, height: 30 },
  skip: { minHeight: theme.control.iconButton, justifyContent: 'center', paddingHorizontal: theme.spacing.sm },
  slide: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.lg, gap: theme.spacing.md, flexGrow: 1 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.onBrandSurface,
  },
  title: { marginTop: theme.spacing.xs },
  bullets: { gap: theme.spacing.md, marginTop: theme.spacing.sm },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  bulletTile: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.onBrandSurface,
  },
  bulletText: { flex: 1 },
  footer: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.lg, gap: theme.spacing.lg },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dots: { flexDirection: 'row', alignItems: 'center' },
  // 12pt visual gap between dots (design); hitSlop lifts each target to 44 wide.
  dotTarget: { height: theme.control.iconButton, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.onBrand, opacity: 0.4 },
  dotActive: { width: 24, opacity: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  next: { flex: 1 },
  backButton: {
    width: theme.control.buttonHeight,
    height: theme.control.buttonHeight,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.onBrandSurface,
    borderColor: theme.colors.onBrandSurfaceSelected,
  },
  pressed: { opacity: theme.opacity.pressed },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
}));

export default function OnboardingScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLocale();
  const dispatch = useAppDispatch();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const pageWidth = Math.min(width, TABLET_CONTENT_MAX);
  const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const [index, setIndex] = useState(0);
  const illustrationHeight = Math.min(260, Math.max(144, height * 0.25), (pageWidth - theme.spacing.xl * 2) * 2 / 3);
  const onScroll = useAnimatedScrollHandler((event) => {
    progress.value = event.contentOffset.x / pageWidth;
  });
  // The list remounts at its selected page when the viewport width changes.
  const previousWidth = useRef(pageWidth);
  useEffect(() => {
    if (previousWidth.current !== pageWidth) {
      progress.set(index);
      previousWidth.current = pageWidth;
    }
  }, [pageWidth, index, progress]);
  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    dispatch(introCompleted());
    router.replace('/login');
  };
  const goTo = (next: number) => {
    setIndex(next);
    listRef.current?.scrollToIndex({ index: next, animated: !reducedMotion });
  };
  // Derive the page from the scroll offset, which cannot report a transient
  // empty viewable list the way onViewableItemsChanged can.
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    setIndex(Math.max(0, Math.min(next, SLIDES.length - 1)));
  };

  return (
    <LinearGradient
      colors={theme.colors.brandGradient}
      locations={GRADIENT_LOCATIONS}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.fill}
    >
      <StatusBar style="light" />
      <SafeAreaView style={styles.fill}>
        <View style={[styles.header, { width: pageWidth, alignSelf: 'center' }]}>
          <Image source={LOGO} style={styles.logo} contentFit="contain" tintColor={theme.colors.onBrand} accessibilityLabel="Loktoré" />
          <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('intro.skipA11y')} style={styles.skip}>
            <ThemedText weight="semibold" color="onBrand">
              {t('intro.skip')}
            </ThemedText>
          </Pressable>
        </View>
        <Animated.FlatList
          testID="intro-slides"
          onScroll={onScroll}
          scrollEventThrottle={16}
          initialNumToRender={SLIDES.length}
          removeClippedSubviews={false}
          key={pageWidth}
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          onMomentumScrollEnd={onScrollEnd}
          getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
          style={{ alignSelf: 'center', width: pageWidth }}
          renderItem={({ item, index: slideIndex }) => {
            const base = `intro.slides.${item.id}`;
            return (
              <ScrollView style={{ width: pageWidth }} contentContainerStyle={styles.slide}>
                <SlideIllustration source={item.image} page={slideIndex} progress={progress} height={illustrationHeight} reducedMotion={reducedMotion} />
                <View style={styles.badge}>
                  <Icon name="shield" size={theme.iconSize.sm} color="onBrand" />
                  <ThemedText variant="label" weight="semibold" color="onBrand">
                    {t(`${base}.badge`)}
                  </ThemedText>
                </View>
                <ThemedText variant="h1" color="onBrand" style={styles.title}>
                  {t(`${base}.title`)}
                </ThemedText>
                <ThemedText variant="bodyLg" color="onBrandMuted">
                  {t(`${base}.sub`)}
                </ThemedText>
                <View style={styles.bullets}>
                  {BULLETS.map((key) => (
                    <View key={key} style={styles.bullet}>
                      <View style={styles.bulletTile}>
                        <Icon name="check" size={18} color="onBrand" />
                      </View>
                      <ThemedText color="onBrand" style={styles.bulletText}>
                        {t(`${base}.${key}`)}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          }}
        />
        <View style={[styles.footer, { width: pageWidth, alignSelf: 'center' }]}>
          <View style={styles.progress}>
            <ThemedText variant="caption" color="onBrandMuted">
              {index + 1} {t('intro.of')} {SLIDES.length}
            </ThemedText>
            <View style={styles.dots}>
              {SLIDES.map((slide, i) => (
                <Pressable
                  key={slide.id}
                  onPress={() => goTo(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('intro.goToScreen')} ${i + 1}`}
                  accessibilityState={{ selected: i === index }}
                  hitSlop={{ left: 12, right: 12 }}
                  style={styles.dotTarget}
                >
                  <View style={[styles.dot, i === index && styles.dotActive]} />
                </Pressable>
              ))}
            </View>
          </View>
          <View style={styles.actions}>
            {index > 0 ? (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('intro.previousScreen')}
                onPress={() => goTo(index - 1)}
                style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
              >
                <Icon name="chevronLeft" size={theme.iconSize.lg} color="onBrand" />
              </PressableScale>
            ) : null}
            <View style={styles.next}>
              <Button
                title={isLast ? t('intro.getStarted') : t('intro.next')}
                accessibilityLabel={isLast ? t('intro.getStartedA11y') : t('intro.nextA11y')}
                variant="secondary"
                iconRight="arrowRight"
                onPress={() => (isLast ? finish() : goTo(index + 1))}
              />
            </View>
          </View>
          <View style={styles.note}>
            <Icon name="shield" size={14} color="onBrandMuted" />
            <ThemedText variant="caption" color="onBrandMuted">
              {t('intro.footer')}
            </ThemedText>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
