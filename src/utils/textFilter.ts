/**
 * 중복 텍스트 감지 유틸리티
 * 같은 자막이 반복 번역되는 것을 방지합니다.
 */

// 이전 텍스트 저장
let previousTexts: string[] = [];
const MAX_HISTORY = 10;

/**
 * 현재 텍스트가 이전에 감지된 것과 동일한지 확인
 * 유사도 기반 비교 (약간의 OCR 오차 허용)
 */
export function isDuplicateText(newText: string): boolean {
    const normalized = normalizeText(newText);
    if (!normalized) return true; // 빈 문자열은 스킵

    for (const prev of previousTexts) {
        const similarity = calculateSimilarity(normalized, prev);
        if (similarity > 0.85) return true; // 85% 이상 유사하면 중복
    }

    // 새 텍스트 추가
    previousTexts.push(normalized);
    if (previousTexts.length > MAX_HISTORY) {
        previousTexts.shift();
    }

    return false;
}

/**
 * 텍스트 정규화 (공백, 특수문자 정리)
 */
function normalizeText(text: string): string {
    return text
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^\w\s\u3000-\u9FFF\uAC00-\uD7AF]/g, '')
        .toLowerCase();
}

/**
 * 두 텍스트 간 유사도 계산 (0~1)
 * 간단한 Levenshtein distance 기반
 */
function calculateSimilarity(a: string, b: string): number {
    if (a === b) return 1;
    if (!a || !b) return 0;

    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;

    const distance = levenshteinDistance(a, b);
    return 1 - distance / maxLen;
}

function levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= a.length; i++) {
        matrix[i] = [i];
    }
    for (let j = 0; j <= b.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            );
        }
    }

    return matrix[a.length][b.length];
}

/**
 * 히스토리 초기화
 */
export function clearTextHistory(): void {
    previousTexts = [];
}
