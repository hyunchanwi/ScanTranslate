import FloatingOverlayModule from './src/FloatingOverlayModule';

export function checkPermission(): boolean {
    return FloatingOverlayModule.checkPermission();
}

export function requestPermission(): void {
    return FloatingOverlayModule.requestPermission();
}

export function showOverlay(): boolean {
    return FloatingOverlayModule.showOverlay();
}

export function hideOverlay(): void {
    return FloatingOverlayModule.hideOverlay();
}

export function updateText(text: string): void {
    return FloatingOverlayModule.updateText(text);
}
