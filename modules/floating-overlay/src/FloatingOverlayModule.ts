import { NativeModule, requireNativeModule } from 'expo';

export type FloatingOverlayModuleEvents = {};

declare class FloatingOverlayModule extends NativeModule<FloatingOverlayModuleEvents> {
  checkPermission(): boolean;
  requestPermission(): void;
  showOverlay(): boolean;
  hideOverlay(): void;
  updateText(text: string): void;
}

export default requireNativeModule<FloatingOverlayModule>('FloatingOverlay');
