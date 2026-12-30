import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { makeStyles } from '@/theme';

// Paged image slider with dots — replaces the legacy AppImageSlider
// (react-native-web-swiper). Uses expo-image for caching remote images.

export interface ImageCarouselProps {
  /** Remote image URIs, one per slide. */
  images: readonly string[];
  height?: number;
  /** Autoplay interval in ms; 0 disables. */
  autoplayMs?: number;
  accessibilityLabel: string;
}

const useStyles = makeStyles((theme) => ({
  slide: { overflow: 'hidden', borderRadius: theme.radius.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  dot: { width: 8, height: 8, borderRadius: theme.radius.full, backgroundColor: theme.colors.border },
  dotActive: { width: 20, backgroundColor: theme.colors.primary },
}));

export function ImageCarousel({ images, height = 180, autoplayMs = 0, accessibilityLabel }: ImageCarouselProps) {
  const styles = useStyles();
  const listRef = useRef<FlatList<string>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!autoplayMs || images.length < 2 || width === 0) return;
    const timer = setInterval(() => {
      setIndex((current) => {
        const next = (current + 1) % images.length;
        listRef.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [autoplayMs, images.length, width]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessibilityLabel={accessibilityLabel}>
      {width > 0 ? (
        <FlatList
          ref={listRef}
          data={images}
          keyExtractor={(uri, i) => `${i}-${uri}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width, height }]}>
              <Image source={{ uri: item }} style={{ width, height }} contentFit="cover" transition={150} />
            </View>
          )}
        />
      ) : null}
      {images.length > 1 ? (
        <View style={styles.dots} accessibilityRole="adjustable" accessibilityValue={{ min: 1, max: images.length, now: index + 1 }}>
          {images.map((uri, i) => (
            <View key={`${i}-${uri}`} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
