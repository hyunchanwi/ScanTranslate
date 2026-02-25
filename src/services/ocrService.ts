/**
 * OCR 서비스 — 이미지에서 텍스트 추출
 *
 * 실기기 빌드 시: rn-mlkit-ocr (Google ML Kit, on-device)
 * 웹/Expo Go 시: 폴백 모드 (시뮬레이션)
 */

let MlkitOcr: any = null;

// rn-mlkit-ocr는 네이티브 모듈이므로 동적 import 시도
try {
    MlkitOcr = require('rn-mlkit-ocr').default;
} catch (e) {
    console.log('[OCR] rn-mlkit-ocr not available (Expo Go / Web). Using fallback mode.');
}

export interface OcrResult {
    text: string;
    blocks: OcrBlock[];
    processingTimeMs: number;
}

export interface OcrBlock {
    text: string;
    confidence?: number;
    boundingBox?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

/**
 * 이미지 파일에서 텍스트를 추출합니다.
 * @param imageUri - 이미지 파일 경로 (file:// 또는 content://)
 * @returns OCR 결과 (추출된 텍스트 + 구간 정보)
 */
export async function recognizeText(imageUri: string): Promise<OcrResult> {
    const startTime = Date.now();

    if (MlkitOcr) {
        return await recognizeWithMlKit(imageUri, startTime);
    } else {
        return await recognizeWithFallback(imageUri, startTime);
    }
}

/**
 * Google ML Kit OCR (실기기 빌드 시)
 */
async function recognizeWithMlKit(imageUri: string, startTime: number): Promise<OcrResult> {
    try {
        const result = await MlkitOcr.detectFromUri(imageUri);

        const blocks: OcrBlock[] = result.map((block: any) => ({
            text: block.text,
            confidence: block.confidence,
            boundingBox: block.bounding
                ? {
                    x: block.bounding.left,
                    y: block.bounding.top,
                    width: block.bounding.width,
                    height: block.bounding.height,
                }
                : undefined,
        }));

        // 전체 텍스트 조합
        const fullText = blocks.map((b) => b.text).join('\n');

        return {
            text: fullText,
            blocks,
            processingTimeMs: Date.now() - startTime,
        };
    } catch (error) {
        console.error('[OCR] ML Kit error:', error);
        return {
            text: '',
            blocks: [],
            processingTimeMs: Date.now() - startTime,
        };
    }
}

/**
 * 폴백 모드 (Expo Go / 웹에서 사용)
 * 실제 OCR 없이 데모 텍스트 반환
 */
async function recognizeWithFallback(imageUri: string, startTime: number): Promise<OcrResult> {
    // 시뮬레이션 딜레이
    await new Promise((resolve) => setTimeout(resolve, 800));

    const demoSubtitles = [
        "I'll be right back, don't go anywhere.",
        "The world is full of obvious things which nobody ever observes.",
        "May the Force be with you, always.",
        "To infinity and beyond!",
        "Here's looking at you, kid.",
        "私はあなたを愛しています",
        "Life is like a box of chocolates. You never know what you're gonna get.",
        "I see dead people.",
        "Why so serious?",
        "Hasta la vista, baby.",
        "You shall not pass!",
        "彼は毎日日本語を勉強しています",
    ];

    const text = demoSubtitles[Math.floor(Math.random() * demoSubtitles.length)];

    return {
        text,
        blocks: [
            {
                text,
                confidence: 0.95,
                boundingBox: { x: 50, y: 600, width: 500, height: 40 },
            },
        ],
        processingTimeMs: Date.now() - startTime,
    };
}

/**
 * 자막 영역 필터링
 * 화면 하단 30%에 있는 텍스트만 자막으로 간주
 */
export function filterSubtitleBlocks(
    blocks: OcrBlock[],
    imageHeight: number
): OcrBlock[] {
    const subtitleThreshold = imageHeight * 0.65; // 하단 35%

    return blocks.filter((block) => {
        if (!block.boundingBox) return true; // bounding box 없으면 포함
        return block.boundingBox.y >= subtitleThreshold;
    });
}
