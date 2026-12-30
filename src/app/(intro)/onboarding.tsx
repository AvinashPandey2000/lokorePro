import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, ScrollView, useWindowDimensions, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { AUTH_CONTENT_MAX } from '@/constants/layout';
import { useLocale } from '@/core/i18n/useLocale';
import { introCompleted } from '@/core/store/preferencesSlice';
import { useAppDispatch } from '@/core/store/hooks';
import { SlideIllustration } from '@/features/intro/components/SlideIllustration';
import { makeStyles, useTheme } from '@/theme';

const SLIDES = [
  { id: 'schedule', image: require('@assets/images/intro/schedule.png') },
  { id: 'clinics', image: require('@assets/images/intro/clinic.png') },
  { id: 'privacy', image: require('@assets/images/intro/security.png') },
] as const;
const LOGO = require('@assets/images/loctoreLogo2.png');

const useStyles = makeStyles((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.card, alignItems: 'center' },
  header: {
    width: '100%',
    maxWidth: AUTH_CONTENT_MAX,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  logo: { width: 95, height: 30 },
  skip: { minHeight: theme.control.iconButton, justifyContent: 'center', paddingHorizontal: theme.spacing.sm },
  slide: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: theme.spacing.xxl,
    paddingHorizontal: theme.spacing['2xl'],
    paddingVertical: theme.spacing.lg,
  },
  footer: {
    width: '100%',
    maxWidth: AUTH_CONTENT_MAX,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  dotTarget: {
    height: theme.control.iconButton,
    width: theme.control.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { height: theme.spacing.sm, borderRadius: theme.radius.pill, backgroundColor: theme.colors.primary },
  actions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  next: { flex: 1 },
  button: { backgroundColor: theme.colors.primaryStrong, borderColor: theme.colors.primaryStrong },
  pressed: { opacity: theme.opacity.pressed },
}));

interface PageDotProps {
  page: number;
  selected: boolean;
  progress: SharedValue<number>;
  reducedMotion: boolean;
}

function PageDot({ page, selected, progress, reducedMotion }: PageDotProps) {
  const styles = useStyles();
  const { spacing } = useTheme();
  const animation = useAnimatedStyle(() => {
    const active = reducedMotion ? Number(selected) : Math.max(0, 1 - Math.abs(progress.value - page));
    return { width: spacing.sm + spacing.lg * active, opacity: 0.4 + 0.6 * active };
  });
  return <Animated.View style={[styles.dot, animation]} />;
}

export default function OnboardingScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { t } = useLocale();
  const dispatch = useAppDispatch();
  const { width, height, fontScale } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const pageWidth = Math.min(width, AUTH_CONTENT_MAX);
  const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const [index, setIndex] = useState(0);
  const illustrationHeight = Math.min(Math.max(96, height * 0.34 / Math.max(1, fontScale)), (pageWidth - theme.spacing['2xl'] * 2) * 2 / 3);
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
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Image source={LOGO} style={styles.logo} contentFit="contain" tintColor={theme.colors.primary} accessibilityLabel="Loktoré" />
        <PressableScale
          onPress={finish}
          accessibilityRole="button"
          accessibilityLabel={t('intro.skipA11y')}
          style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
        >
          <ThemedText weight="semibold" color="primaryStrong">{t('intro.skip')}</ThemedText>
        </PressableScale>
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
            <ScrollView
              style={{ width: pageWidth }}
              contentContainerStyle={styles.slide}
              accessibilityElementsHidden={slideIndex !== index}
              importantForAccessibility={slideIndex === index ? 'auto' : 'no-hide-descendants'}
            >
              <SlideIllustration
                source={item.image}
                page={slideIndex}
                progress={progress}
                height={illustrationHeight}
                reducedMotion={reducedMotion}
                title={t(`${base}.title`)}
                description={t(`${base}.sub`)}
              />
            </ScrollView>
          );
        }}
      />
      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((slide, i) => (
            <PressableScale
              key={slide.id}
              onPress={() => goTo(i)}
              accessibilityRole="button"
              accessibilityLabel={`${t('intro.goToScreen')} ${i + 1} ${t('intro.of')} ${SLIDES.length}`}
              accessibilityState={{ selected: i === index }}
              style={({ pressed }) => [styles.dotTarget, pressed && styles.pressed]}
            >
              <PageDot page={i} selected={index === i} progress={progress} reducedMotion={reducedMotion} />
            </PressableScale>
          ))}
        </View>
        <View style={styles.actions}>
          {index > 0 ? (
            <IconButton
              icon="chevronLeft"
              accessibilityLabel={t('intro.previousScreen')}
              glyphSize={theme.iconSize.lg}
              onPress={() => goTo(index - 1)}
            />
          ) : null}
          <View style={styles.next}>
            <Button
              title={isLast ? t('intro.getStarted') : t('intro.next')}
              accessibilityLabel={isLast ? t('intro.getStartedA11y') : t('intro.nextA11y')}
              style={styles.button}
              iconRight="arrowRight"
              onPress={() => (isLast ? finish() : goTo(index + 1))}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
