import * as React from 'react';

import { FloatingOverlayViewProps } from './FloatingOverlay.types';

export default function FloatingOverlayView(props: FloatingOverlayViewProps) {
  return (
    <div>
      <iframe
        style={{ flex: 1 }}
        src={props.url}
        onLoad={() => props.onLoad({ nativeEvent: { url: props.url } })}
      />
    </div>
  );
}
