// DeepL API 번역 서비스
// API Key: DeepL Free 플랜 (:fx 접미사)

const DEEPL_API_URL = 'https://api-free.deepl.com/v2/translate';
const DEEPL_API_KEY = '9f625dc2-c44d-4912-b940-f4687f14e101:fx';

export interface TranslationResult {
    originalText: string;
    translatedText: string;
    sourceLang: string;
    targetLang: string;
    detectedSourceLang?: string;
    timestamp: number;
}

// 번역 캐시 (동일 문장 재번역 방지)
const translationCache = new Map<string, string>();

// DeepL 언어 코드 매핑
const DEEPL_LANG_MAP: Record<string, string> = {
    ko: 'KO',
    en: 'EN',
    ja: 'JA',
    zh: 'ZH',
    es: 'ES',
    fr: 'FR',
    de: 'DE',
    pt: 'PT-BR',
    ru: 'RU',
    // DeepL이 지원하지 않는 언어는 제외
};

/**
 * DeepL API로 텍스트를 번역합니다.
 */
export async function translateText(
    text: string,
    sourceLang: string = 'en',
    targetLang: string = 'ko'
): Promise<TranslationResult> {
    const trimmed = text.trim();
    if (!trimmed) {
        return {
            originalText: text,
            translatedText: '',
            sourceLang,
            targetLang,
            timestamp: Date.now(),
        };
    }

    // 캐시 확인
    const cacheKey = `${sourceLang}:${targetLang}:${trimmed}`;
    const cached = translationCache.get(cacheKey);
    if (cached) {
        return {
            originalText: trimmed,
            translatedText: cached,
            sourceLang,
            targetLang,
            timestamp: Date.now(),
        };
    }

    try {
        const deeplTarget = DEEPL_LANG_MAP[targetLang];
        if (!deeplTarget) {
            throw new Error(`지원하지 않는 번역 대상 언어: ${targetLang}`);
        }

        // DeepL API 요청 본문
        const params = new URLSearchParams();
        params.append('text', trimmed);
        params.append('target_lang', deeplTarget);

        // 원본 언어: 'auto'면 생략 (DeepL이 자동 감지)
        if (sourceLang !== 'auto') {
            const deeplSource = DEEPL_LANG_MAP[sourceLang];
            if (deeplSource) {
                // EN의 경우 source에서는 EN으로만 (EN-US/EN-GB 아님)
                const sourceCode = deeplSource.split('-')[0];
                params.append('source_lang', sourceCode);
            }
        }

        const response = await fetch(DEEPL_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('DeepL API Error:', response.status, errorText);
            throw new Error(`DeepL API 오류 (${response.status})`);
        }

        const data = await response.json();
        const translation = data.translations?.[0];

        if (!translation) {
            throw new Error('번역 결과가 없습니다');
        }

        const translatedText = translation.text;
        const detectedSourceLang = translation.detected_source_language?.toLowerCase();

        // 캐시 저장 (최대 500개)
        if (translationCache.size > 500) {
            const firstKey = translationCache.keys().next().value;
            if (firstKey) translationCache.delete(firstKey);
        }
        translationCache.set(cacheKey, translatedText);

        return {
            originalText: trimmed,
            translatedText,
            sourceLang,
            targetLang,
            detectedSourceLang,
            timestamp: Date.now(),
        };
    } catch (error) {
        console.error('Translation error:', error);

        // DeepL 실패 시 MyMemory 폴백
        try {
            return await translateWithFallback(trimmed, sourceLang, targetLang);
        } catch {
            return {
                originalText: trimmed,
                translatedText: `[번역 오류] ${trimmed}`,
                sourceLang,
                targetLang,
                timestamp: Date.now(),
            };
        }
    }
}

/**
 * 폴백: MyMemory API (무료, 키 불필요)
 */
async function translateWithFallback(
    text: string,
    sourceLang: string,
    targetLang: string
): Promise<TranslationResult> {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
    const response = await fetch(url);
    const data = await response.json();

    const translatedText =
        data.responseStatus === 200 && data.responseData?.translatedText
            ? data.responseData.translatedText
            : text;

    return {
        originalText: text,
        translatedText,
        sourceLang,
        targetLang,
        timestamp: Date.now(),
    };
}

// 지원 언어 목록 (DeepL 지원 기준)
export const LANGUAGES = [
    { code: 'ko', name: '한국어', flag: '🇰🇷' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'pt', name: 'Português', flag: '🇧🇷' },
    { code: 'ru', name: 'Русский', flag: '🇷🇺' },
];

// 자동 감지 옵션
export const AUTO_DETECT = { code: 'auto', name: '자동 감지', flag: '🔍' };
