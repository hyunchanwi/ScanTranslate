import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Animated,
    Image,
    Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';
import TranslationResultView from '../components/TranslationResult';
import LanguageSelector from '../components/LanguageSelector';
import { translateText, TranslationResult } from '../services/translateService';
import { isDuplicateText, clearTextHistory } from '../utils/textFilter';
import { recognizeText } from '../services/ocrService';
import {
    startScreenCapture,
    stopScreenCapture,
    isCaptureActive,
    isScreenCaptureSupported,
} from '../services/screenCaptureService';
import * as FloatingOverlay from '../../modules/floating-overlay';

type CaptureMode = 'idle' | 'realtime' | 'camera' | 'screenshot';

export default function SubtitleScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [captureMode, setCaptureMode] = useState<CaptureMode>('idle');
    const [currentResult, setCurrentResult] = useState<TranslationResult | null>(null);
    const [history, setHistory] = useState<TranslationResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [sourceLang, setSourceLang] = useState('en');
    const [targetLang, setTargetLang] = useState('ko');
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [frameCount, setFrameCount] = useState(0);
    const [captureInterval, setCaptureIntervalSec] = useState(1); // 초 단위

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const processingRef = useRef(false);
    const silentAudioRef = useRef<Audio.Sound | null>(null);

    // 펄스 애니메이션 (실시간 모드 활성 중)
    useEffect(() => {
        if (captureMode === 'realtime') {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.1,
                        duration: 1000,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 1000,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        }
    }, [captureMode]);

    // 정리
    useEffect(() => {
        return () => {
            if (isCaptureActive()) {
                stopScreenCapture();
            }
            if (Platform.OS === 'android') {
                FloatingOverlay.hideOverlay();
            }
            if (silentAudioRef.current) {
                silentAudioRef.current.unloadAsync();
                silentAudioRef.current = null;
            }
        };
    }, []);

    /**
     * 프레임 처리 파이프라인
     * 캡처 → OCR → 중복체크 → 번역 → 표시
     */
    const processFrame = useCallback(
        async (imageUri: string) => {
            // 이전 프레임이 아직 처리 중이면 스킵 (병렬 처리 방지)
            if (processingRef.current) return;
            processingRef.current = true;
            setIsProcessing(true);

            try {
                if (Platform.OS === 'android') {
                    FloatingOverlay.updateText(`[디버그] 화면 캡처됨 📸\n분석 준비 중...`);
                }

                // 1. OCR: 이미지 → 텍스트
                const ocrResult = await recognizeText(imageUri);

                if (!ocrResult.text || ocrResult.text.trim().length < 2) {
                    if (Platform.OS === 'android') {
                        FloatingOverlay.updateText(`[디버그] 글자를 찾지 못했습니다.\n(인식 결과 없음 혹은 너무 짧음)`);
                    }
                    return;
                }

                if (Platform.OS === 'android') {
                    FloatingOverlay.updateText(`[디버그] 텍스트 인식됨:\n"${ocrResult.text.substring(0, 15)}..."`);
                }

                // 2. 중복 체크 (같은 자막 반복 번역 방지)
                if (isDuplicateText(ocrResult.text)) {
                    if (Platform.OS === 'android') {
                        FloatingOverlay.updateText(`[디버그] 동일 내용 스킵:\n"${ocrResult.text.substring(0, 15)}..."`);
                    }
                    return;
                }

                if (Platform.OS === 'android') {
                    FloatingOverlay.updateText(`[디버그] 온라인 번역 요청 중... 🌐`);
                }

                // 3. 번역
                const result = await translateText(ocrResult.text, sourceLang, targetLang);

                // 4. 결과 표시
                setCurrentResult(result);
                setHistory((prev) => [result, ...prev].slice(0, 50)); // 최대 50개
                setFrameCount((prev) => prev + 1);

                // 플로팅 오버레이창(Android)에도 최종 번역 텍스트 업데이트
                if (Platform.OS === 'android') {
                    FloatingOverlay.updateText(result.translatedText);
                }
            } catch (error) {
                console.error('[SubtitleScreen] Frame processing error:', error);
                if (Platform.OS === 'android') {
                    FloatingOverlay.updateText(`[디버그 오류] 파이프라인 에러:\n${String(error).substring(0, 30)}`);
                }
            } finally {
                processingRef.current = false;
                setIsProcessing(false);
            }
        },
        [sourceLang, targetLang]
    );

    /**
     * 🔴 실시간 화면 캡처 시작/중지
     */
    const toggleRealtimeCapture = async () => {
        if (captureMode === 'realtime') {
            // 중지
            await stopScreenCapture();
            if (Platform.OS === 'android') {
                FloatingOverlay.hideOverlay();
            }
            if (silentAudioRef.current) {
                await silentAudioRef.current.stopAsync();
                await silentAudioRef.current.unloadAsync();
                silentAudioRef.current = null;
            }

            setCaptureMode('idle');
            return;
        }

        // 시작 전 안드로이드 권한 확인
        if (Platform.OS === 'android' && !FloatingOverlay.checkPermission()) {
            Alert.alert(
                '권한 필요',
                '자막을 웹 브라우저나 동영상 플레이어 등 다른 앱 화면 위에 띄우기 위해 "다른 앱 위에 표시" 권한이 필요합니다.',
                [
                    { text: '취소', style: 'cancel' },
                    { text: '권한 설정하기', onPress: () => FloatingOverlay.requestPermission() }
                ]
            );
            return;
        }

        // 시작
        setCaptureMode('realtime');
        clearTextHistory();
        setFrameCount(0);

        if (Platform.OS === 'android') {
            FloatingOverlay.showOverlay();
            FloatingOverlay.updateText('번역 대기 중...');

            // 백그라운드에서 JS 스레드가 멈추지 않도록 무음 오디오 재생
            try {
                await Audio.setAudioModeAsync({
                    staysActiveInBackground: true,
                    shouldDuckAndroid: false,
                    playThroughEarpieceAndroid: false,
                });
                const silentBase64 = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAwADAAAA';
                const { sound } = await Audio.Sound.createAsync(
                    { uri: silentBase64 },
                    { shouldPlay: true, isLooping: true }
                );
                silentAudioRef.current = sound;
            } catch (e) {
                console.log('[Background Audio] Init error', e);
            }
        }

        const started = await startScreenCapture(
            (frame) => {
                processFrame(frame.uri);
            },
            { intervalMs: captureInterval * 1000, quality: 0.7 }
        );

        if (!started && !isScreenCaptureSupported()) {
            // Expo Go / 웹에서는 시뮬레이션 모드로 동작
            Alert.alert(
                '시뮬레이션 모드',
                '실기기 빌드(EAS Build)에서는 실제 화면 캡처가 동작합니다.\n\n현재 Expo Go에서는 데모 데이터로 시뮬레이션합니다.',
                [{ text: '확인' }]
            );
        }
    };

    /**
     * 📷 스크린샷 선택하여 OCR
     */
    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setCapturedImage(result.assets[0].uri);
                setCaptureMode('screenshot');
                processFrame(result.assets[0].uri);
            }
        } catch (error) {
            Alert.alert('오류', '이미지를 불러올 수 없습니다.');
        }
    };

    const handleClearHistory = () => {
        setHistory([]);
        setCurrentResult(null);
        clearTextHistory();
        setFrameCount(0);
    };

    const isRealtime = captureMode === 'realtime';

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>📸 자막 번역</Text>
                <Text style={styles.headerSubtitle}>
                    {isRealtime
                        ? `실시간 감지 중... (${frameCount}개 번역됨)`
                        : '실시간 화면 감지 또는 스크린샷을 선택하세요'}
                </Text>
            </View>

            {/* Language Selector */}
            <LanguageSelector
                sourceLanguage={sourceLang}
                targetLanguage={targetLang}
                onSourceChange={setSourceLang}
                onTargetChange={setTargetLang}
            />

            {/* Main Action — 실시간 캡처 버튼 */}
            <View style={styles.mainActionRow}>
                <Animated.View
                    style={[
                        styles.realtimeBtnOuter,
                        isRealtime && { transform: [{ scale: pulseAnim }] },
                    ]}
                >
                    <TouchableOpacity
                        style={[styles.realtimeBtn, isRealtime && styles.realtimeBtnActive]}
                        onPress={toggleRealtimeCapture}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.realtimeBtnIcon}>{isRealtime ? '⏹️' : '🔴'}</Text>
                        <Text style={styles.realtimeBtnText}>
                            {isRealtime ? '감지 중지' : '실시간 감지 시작'}
                        </Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>

            {/* 캡처 간격 조절 */}
            <View style={styles.intervalRow}>
                <Text style={styles.intervalLabel}>감지 간격:</Text>
                {[0.5, 1, 2, 3].map((sec) => (
                    <TouchableOpacity
                        key={sec}
                        style={[
                            styles.intervalBtn,
                            captureInterval === sec && styles.intervalBtnActive,
                        ]}
                        onPress={() => setCaptureIntervalSec(sec)}
                        disabled={isRealtime}
                    >
                        <Text
                            style={[
                                styles.intervalBtnText,
                                captureInterval === sec && styles.intervalBtnTextActive,
                            ]}
                        >
                            {sec}초
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Secondary Actions */}
            <View style={styles.actionRow}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={pickImage}
                    disabled={isRealtime}
                >
                    <Text style={styles.actionIcon}>🖼️</Text>
                    <Text style={styles.actionText}>스크린샷 번역</Text>
                </TouchableOpacity>

                {history.length > 0 && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.clearButton]}
                        onPress={handleClearHistory}
                    >
                        <Text style={styles.actionIcon}>🗑️</Text>
                        <Text style={styles.actionText}>초기화</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* 캡처된 이미지 미리보기 */}
            {capturedImage && captureMode === 'screenshot' && (
                <View style={styles.previewContainer}>
                    <Image source={{ uri: capturedImage }} style={styles.previewImage} />
                </View>
            )}

            {/* 실시간 상태 표시 */}
            {isRealtime && (
                <View style={styles.realtimeStatus}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE</Text>
                    <Text style={styles.liveDetail}>
                        {captureInterval}초 간격 • {isProcessing ? 'OCR 처리 중...' : '대기 중'}
                    </Text>
                </View>
            )}

            {/* Translation Results */}
            <TranslationResultView
                result={currentResult}
                isProcessing={isProcessing}
                history={history}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.bgDark,
    },
    header: {
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.xs,
    },
    headerTitle: {
        fontSize: FontSize.xxl,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    headerSubtitle: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },
    mainActionRow: {
        alignItems: 'center',
        paddingVertical: Spacing.md,
    },
    realtimeBtnOuter: {
        borderRadius: BorderRadius.lg,
    },
    realtimeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.bgCard,
        paddingVertical: Spacing.lg,
        paddingHorizontal: Spacing.xxl,
        borderRadius: BorderRadius.lg,
        gap: Spacing.sm,
        borderWidth: 2,
        borderColor: Colors.primary + '40',
    },
    realtimeBtnActive: {
        backgroundColor: Colors.error + '20',
        borderColor: Colors.error,
    },
    realtimeBtnIcon: {
        fontSize: 24,
    },
    realtimeBtnText: {
        fontSize: FontSize.lg,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    intervalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        paddingBottom: Spacing.sm,
    },
    intervalLabel: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        marginRight: Spacing.xs,
    },
    intervalBtn: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.bgCard,
        borderWidth: 1,
        borderColor: Colors.bgCardHover,
    },
    intervalBtnActive: {
        backgroundColor: Colors.primary + '30',
        borderColor: Colors.primary,
    },
    intervalBtnText: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
    },
    intervalBtnTextActive: {
        color: Colors.primaryLight,
        fontWeight: '600',
    },
    actionRow: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.md,
        gap: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.bgCard,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.md,
        gap: Spacing.xs,
        borderWidth: 1,
        borderColor: Colors.primary + '20',
    },
    clearButton: {
        flex: 0.5,
        borderColor: Colors.error + '20',
    },
    actionIcon: {
        fontSize: FontSize.lg,
    },
    actionText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        fontWeight: '500',
    },
    previewContainer: {
        marginHorizontal: Spacing.md,
        marginBottom: Spacing.sm,
        borderRadius: BorderRadius.md,
        overflow: 'hidden',
        height: 100,
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    realtimeStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.error,
    },
    liveText: {
        fontSize: FontSize.sm,
        fontWeight: '800',
        color: Colors.error,
        letterSpacing: 2,
    },
    liveDetail: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
    },
});
