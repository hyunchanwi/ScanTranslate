/**
 * 화면 캡처 서비스 — Android MediaProjection 기반 실시간 화면 캡처
 *
 * 실기기 빌드 시: react-native-frame-capture (MediaProjection API)
 * Expo Go / 웹: 폴백 모드 (사용 불가 안내)
 *
 * 동작 방식:
 * 1. 사용자가 화면 캡처 권한 승인
 * 2. 설정된 간격(기본 2초)마다 자동으로 화면 캡처
 * 3. 캡처된 이미지를 OCR → 번역 파이프라인으로 전달
 */

let FrameCapture: any = null;

try {
    FrameCapture = require('react-native-frame-capture');
} catch (e) {
    console.log('[ScreenCapture] react-native-frame-capture not available. Using fallback.');
}

export interface ScreenCaptureConfig {
    intervalMs: number;       // 캡처 간격 (밀리초)
    quality: number;          // 이미지 품질 (0.0 ~ 1.0)
    maxWidth?: number;        // 최대 너비 (성능 최적화)
    maxHeight?: number;       // 최대 높이
}

export interface CapturedFrame {
    uri: string;              // 캡처된 이미지 URI
    width: number;
    height: number;
    timestamp: number;
}

type FrameCallback = (frame: CapturedFrame) => void;

const DEFAULT_CONFIG: ScreenCaptureConfig = {
    intervalMs: 2000,         // 2초마다 캡처
    quality: 0.7,
    maxWidth: 1080,
    maxHeight: 1920,
};

let isCapturing = false;
let captureTimer: ReturnType<typeof setInterval> | null = null;
let frameCallback: FrameCallback | null = null;
let frameCount = 0;

/**
 * 화면 캡처가 지원되는지 확인
 */
export function isScreenCaptureSupported(): boolean {
    return FrameCapture !== null;
}

/**
 * 화면 캡처 권한 요청 (Android MediaProjection)
 */
export async function requestCapturePermission(): Promise<boolean> {
    if (!FrameCapture) {
        console.log('[ScreenCapture] Not supported in this environment');
        return false;
    }

    try {
        const granted = await FrameCapture.requestPermission();
        return granted;
    } catch (error) {
        console.error('[ScreenCapture] Permission error:', error);
        return false;
    }
}

/**
 * 실시간 화면 캡처 시작
 * @param callback - 각 프레임이 캡처될 때 호출되는 콜백
 * @param config - 캡처 설정
 */
export async function startScreenCapture(
    callback: FrameCallback,
    config: Partial<ScreenCaptureConfig> = {}
): Promise<boolean> {
    const finalConfig = { ...DEFAULT_CONFIG, ...config };
    frameCallback = callback;
    frameCount = 0;

    if (FrameCapture) {
        return await startNativeCapture(finalConfig);
    } else {
        return startFallbackCapture(finalConfig);
    }
}

/**
 * 화면 캡처 중지
 */
export async function stopScreenCapture(): Promise<void> {
    isCapturing = false;

    if (captureTimer) {
        clearInterval(captureTimer);
        captureTimer = null;
    }

    if (FrameCapture) {
        try {
            await FrameCapture.stopCapture();
        } catch (e) {
            // ignore
        }
    }

    frameCallback = null;
    frameCount = 0;
}

/**
 * 캡처 중인지 확인
 */
export function isCaptureActive(): boolean {
    return isCapturing;
}

/**
 * 네이티브 화면 캡처 (Android MediaProjection)
 */
async function startNativeCapture(config: ScreenCaptureConfig): Promise<boolean> {
    try {
        const hasPermission = await requestCapturePermission();
        if (!hasPermission) return false;

        // react-native-frame-capture의 이벤트 리스너 등록
        FrameCapture.onFrameCaptured((event: any) => {
            if (frameCallback && isCapturing) {
                frameCallback({
                    uri: event.uri || event.path,
                    width: event.width || 0,
                    height: event.height || 0,
                    timestamp: Date.now(),
                });
            }
        });

        await FrameCapture.startCapture({
            interval: config.intervalMs,
            quality: config.quality,
            maxWidth: config.maxWidth,
            maxHeight: config.maxHeight,
        });

        isCapturing = true;
        return true;
    } catch (error) {
        console.error('[ScreenCapture] Native capture error:', error);
        return false;
    }
}

/**
 * 폴백 모드 (Expo Go / 웹)
 * 실제 화면 캡처 없이 시뮬레이션
 */
function startFallbackCapture(config: ScreenCaptureConfig): boolean {
    isCapturing = true;

    captureTimer = setInterval(() => {
        if (!isCapturing || !frameCallback) return;

        frameCount++;
        frameCallback({
            uri: `fallback-frame-${frameCount}`,
            width: 1080,
            height: 1920,
            timestamp: Date.now(),
        });
    }, config.intervalMs);

    return true;
}

/**
 * 캡처 간격 변경 (실시간)
 */
export function setCaptureInterval(intervalMs: number): void {
    if (FrameCapture && isCapturing) {
        try {
            FrameCapture.setInterval(intervalMs);
        } catch (e) {
            // ignore
        }
    }
}
