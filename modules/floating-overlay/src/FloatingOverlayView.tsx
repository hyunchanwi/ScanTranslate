import { requireNativeView } from 'expo';
import * as React from 'react';

import { FloatingOverlayViewProps } from './FloatingOverlay.types';

const NativeView: React.ComponentType<FloatingOverlayViewProps> =
  requireNativeView('FloatingOverlay');

export default function FloatingOverlayView(props: FloatingOverlayViewProps) {
  return <NativeView {...props} />;
}
