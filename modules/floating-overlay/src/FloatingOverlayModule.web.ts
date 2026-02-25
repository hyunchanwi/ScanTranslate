import { registerWebModule, NativeModule } from 'expo';

import { ChangeEventPayload } from './FloatingOverlay.types';

type FloatingOverlayModuleEvents = {
  onChange: (params: ChangeEventPayload) => void;
}

class FloatingOverlayModule extends NativeModule<FloatingOverlayModuleEvents> {
  PI = Math.PI;
  async setValueAsync(value: string): Promise<void> {
    this.emit('onChange', { value });
  }
  hello() {
    return 'Hello world! 👋';
  }
};

export default registerWebModule(FloatingOverlayModule, 'FloatingOverlayModule');
