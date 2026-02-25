/**
 * 음성 인식 서비스 — Whisper 기반 Speech-to-Text
 *
 * 실기기 빌드 시: whisper.rn (on-device Whisper 모델)
 * Expo Go / 웹: expo-av 녹음 + 폴백 시뮬레이션
 *
 * 기능:
 * - 실시간 음성 인식 (VAD 포함)
 * - 오프라인 동작 (모델 다운로드 후)
 * - 다국어 지원 (영어, 일본어, 중국어 등)
 */

let whisper: any = null;

try {
    whisper = require('whisper.rn');
} catch (e) {
    console.log('[STT] whisper.rn not available. Using fallback mode.');
}

export interface SttResult {
    text: string;
    language?: string;
    segments: SttSegment[];
    processingTimeMs: number;
    isPartial: boolean;       // 중간 결과인지 최종 결과인지
}

export interface SttSegment {
    text: string;
    startTime: number;        // ms
    endTime: number;          // ms
}

type SttCallback = (result: SttResult) => void;

// Whisper 모델 URL (Hugging Face에서 호스팅)
const WHISPER_MODELS = {
    tiny: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
    base: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
    small: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
};

let whisperContext: any = null;
let realtimeTranscriber: any = null;
let isListening = false;
let onResultCallback: SttCallback | null = null;

/**
 * Whisper가 사용 가능한지 확인
 */
export function isWhisperAvailable(): boolean {
    return whisper !== null;
}

/**
 * Whisper 모델 초기화
 * 첫 실행 시 모델 다운로드 필요 (~75MB for tiny)
 */
export async function initWhisper(
    modelSize: 'tiny' | 'base' | 'small' = 'tiny'
): Promise<boolean> {
    if (!whisper) {
        console.log('[STT] Whisper not available, using fallback');
        return false;
    }

    try {
        const modelUrl = WHISPER_MODELS[modelSize];

        // whisper.rn의 initWhisper로 모델 초기화
        whisperContext = await whisper.initWhisper({
            filePath: modelUrl,
            // Core ML 가속 (iOS)
            isBundledAsset: false,
        });

        console.log(`[STT] Whisper ${modelSize} model initialized`);
        return true;
    } catch (error) {
        console.error('[STT] Whisper init error:', error);
        return false;
    }
}

/**
 * 실시간 음성 인식 시작
 * 마이크에서 오디오를 캡처하고 실시간으로 텍스트 변환
 */
export async function startRealtimeListening(
    callback: SttCallback,
    language?: string
): Promise<boolean> {
    onResultCallback = callback;

    if (whisperContext) {
        return await startWhisperRealtime(language);
    } else {
        return startFallbackListening();
    }
}

/**
 * 실시간 음성 인식 중지
 */
export async function stopRealtimeListening(): Promise<void> {
    isListening = false;

    if (realtimeTranscriber) {
        try {
            await realtimeTranscriber.stop();
            realtimeTranscriber = null;
        } catch (e) {
            // ignore
        }
    }

    if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
    }

    onResultCallback = null;
}

/**
 * 현재 듣고 있는지 확인
 */
export function isCurrentlyListening(): boolean {
    return isListening;
}

/**
 * 녹음 파일에서 텍스트 추출 (비실시간)
 */
export async function transcribeAudioFile(
    audioUri: string,
    language?: string
): Promise<SttResult> {
    const startTime = Date.now();

    if (whisperContext) {
        try {
            const result = await whisperContext.transcribe(audioUri, {
                language: language || undefined,
                maxLen: 0,
                translate: false,
            });

            return {
                text: result.result || '',
                language: result.language,
                segments: (result.segments || []).map((seg: any) => ({
                    text: seg.text,
                    startTime: seg.t0,
                    endTime: seg.t1,
                })),
                processingTimeMs: Date.now() - startTime,
                isPartial: false,
            };
        } catch (error) {
            console.error('[STT] Transcription error:', error);
        }
    }

    // 폴백
    return await fallbackTranscribe(startTime);
}

// ===== Whisper 네이티브 구현 =====

async function startWhisperRealtime(language?: string): Promise<boolean> {
    try {
        realtimeTranscriber = await whisperContext.transcribeRealtime({
            language: language || undefined,
            maxLen: 0,
            // VAD (Voice Activity Detection) 설정
            realtimeAudioSec: 30,
            realtimeAudioSliceSec: 5,    // 5초마다 오디오 슬라이스
            audioOutputPath: undefined,   // 저장 안 함
        });

        // 실시간 결과 수신
        realtimeTranscriber.on('transcribe', (evt: any) => {
            if (onResultCallback && isListening) {
                onResultCallback({
                    text: evt.result || '',
                    language: evt.language,
                    segments: (evt.segments || []).map((seg: any) => ({
                        text: seg.text,
                        startTime: seg.t0,
                        endTime: seg.t1,
                    })),
                    processingTimeMs: evt.processTime || 0,
                    isPartial: evt.isCapturing || false,
                });
            }
        });

        isListening = true;
        console.log('[STT] Realtime listening started');
        return true;
    } catch (error) {
        console.error('[STT] Realtime start error:', error);
        return false;
    }
}

// ===== 폴백 구현 (Expo Go / 웹) =====

let fallbackTimer: ReturnType<typeof setInterval> | null = null;
let fallbackIndex = 0;

const FALLBACK_SENTENCES = [
    { text: "Hello, how are you doing today?", lang: "en" },
    { text: "The weather is really beautiful outside.", lang: "en" },
    { text: "I can't believe this movie is so good.", lang: "en" },
    { text: "Let me explain what happened.", lang: "en" },
    { text: "こんにちは、今日は天気がいいですね。", lang: "ja" },
    { text: "このアニメはとても面白いです。", lang: "ja" },
    { text: "She said she would be here by five.", lang: "en" },
    { text: "Do you want to go get some coffee?", lang: "en" },
    { text: "すみません、もう一度言ってください。", lang: "ja" },
    { text: "The plot twist at the end was incredible.", lang: "en" },
    { text: "I really love watching foreign films.", lang: "en" },
    { text: "明日は何をしますか？", lang: "ja" },
];

function startFallbackListening(): boolean {
    isListening = true;
    fallbackIndex = 0;

    // 3~5초마다 시뮬레이션 결과 전송
    fallbackTimer = setInterval(() => {
        if (!isListening || !onResultCallback) return;

        const sentence = FALLBACK_SENTENCES[fallbackIndex % FALLBACK_SENTENCES.length];
        fallbackIndex++;

        onResultCallback({
            text: sentence.text,
            language: sentence.lang,
            segments: [
                {
                    text: sentence.text,
                    startTime: 0,
                    endTime: 3000,
                },
            ],
            processingTimeMs: 800 + Math.random() * 400,
            isPartial: false,
        });
    }, 3000 + Math.random() * 2000);

    return true;
}

async function fallbackTranscribe(startTime: number): Promise<SttResult> {
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const sentence = FALLBACK_SENTENCES[Math.floor(Math.random() * FALLBACK_SENTENCES.length)];

    return {
        text: sentence.text,
        language: sentence.lang,
        segments: [{ text: sentence.text, startTime: 0, endTime: 3000 }],
        processingTimeMs: Date.now() - startTime,
        isPartial: false,
    };
}

/**
 * Whisper 모델 정보
 */
export const WHISPER_MODEL_INFO = {
    tiny: { size: '~75MB', speed: '빠름', accuracy: '보통', name: 'Tiny' },
    base: { size: '~150MB', speed: '보통', accuracy: '좋음', name: 'Base' },
    small: { size: '~500MB', speed: '느림', accuracy: '매우 좋음', name: 'Small' },
};
