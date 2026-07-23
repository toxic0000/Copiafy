import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import { ColorMatrix, brightness, concatColorMatrices, contrast, grayscale, threshold } from 'react-native-color-matrix-image-filters';

// Normalize exposure first (grayscale, brighten, boost contrast) so lighting from a
// normally-lit phone photo (not a bright scanner backlight) is even across the page,
// then binarize with `threshold` for the stark black-text-on-white-paper photocopy look.
const SCAN_MATRIX = concatColorMatrices(grayscale(), brightness(1.3), contrast(1.15), threshold(0.2));

export type ScanFilterHandle = {
  capture: () => Promise<string>;
};

type Props = {
  uri: string;
  width: number;
  height: number;
};

// Rendered off-screen (see App.tsx), then captured to a real image file via view-shot.
export const ScanFilter = forwardRef<ScanFilterHandle, Props>(({ uri, width, height }, ref) => {
  const shotRef = useRef<ViewShotRef>(null);
  const imageReady = useRef<Promise<void> | undefined>(undefined);
  const resolveReady = useRef<(() => void) | undefined>(undefined);

  if (!imageReady.current) {
    imageReady.current = new Promise((resolve) => {
      resolveReady.current = resolve;
    });
  }

  useImperativeHandle(ref, () => ({
    capture: async () => {
      await imageReady.current;
      if (!shotRef.current?.capture) {
        throw new Error('ScanFilter is not ready to capture');
      }
      return shotRef.current.capture();
    },
  }));

  return (
    <View style={[styles.offscreen, { width, height }]} pointerEvents="none">
      <ViewShot ref={shotRef} options={{ format: 'jpg', quality: 0.9 }}>
        <ColorMatrix matrix={SCAN_MATRIX}>
          <Image
            source={{ uri }}
            style={{ width, height }}
            resizeMode="contain"
            onLoadEnd={() => resolveReady.current?.()}
          />
        </ColorMatrix>
      </ViewShot>
    </View>
  );
});

const styles = StyleSheet.create({
  offscreen: {
    position: 'absolute',
    top: -100000,
    left: -100000,
    backgroundColor: '#fff',
  },
});
