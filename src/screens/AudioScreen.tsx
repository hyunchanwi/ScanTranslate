import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Animated,
    Easing,
    ScrollView,
} from 'react-native';
import { Audio } from 'expo-av';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';
import TranslationResultView from '../components/TranslationResult';
import LanguageSelector from '../components/LanguageSelector';
import { translateText, TranslationResult } from '../services/translateService';
import { isDuplicateText, clearTextHistory } from '../utils/textFilter';
import {
    startRealtimeListening,
    stopRealtimeListening,
    isCurrentlyListening,
    isWhisperAvailable,
    transcribeAudioFile,
    SttResult,
} from '../services/sttService';

type AudioMode = 'idle' | 'realtime' | 'recording';

export default function AudioScreen() {
    const [audioMode, setAudioMode] = useState<AudioMode>('idle');
    const [currentResult, setCurrentResult] = useState<TranslationResult | null>(null);
    const [history, setHistory] = useState<TranslationResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [sourceLang, setSourceLang] = useState('en');
    const [targetLang, setTargetLang] = useState('ko');
    const [listenDuration, setListenDuration] = useState(0);
    const [partialText, setPartialText] = useState('');
    const [recognizedCount, setRecognizedCount] = useState(0);

    const recording = useRef<Audio.Recording | null>(null);
    const durationInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const waveAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const processingRef = useRef(false);

    // 애니메이션
    useEffect(() => {
        if (audioMode !== 'idle') {
            const wave = Animated.loop(
                Animated.timing(waveAnim, {
                    toValue: 1,
                    duration: 2000,
                    easing: Easing.linear,
                    useNativeDriver: true,
                })
            );
            wave.start();

            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.15,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();

            return () => {
                wave.stop();
                pulse.stop();
            };
        } else {
            waveAnim.setValue(0);
            pulseAnim.setValue(1);
        }
    }, [audioMode]);

    // 정리
    useEffect(() => {
        return () => {
            if (isCurrentlyListening()) {
                stopRealtimeListening();
            }
            if (durationInterval.current) {
                clearInterval(durationInterval.current);
            }
        };
    }, []);

    /**
     * 음성 인식 결과 처리 → 번역
     */
    const handleSttResult = async (sttResult: SttResult) => {
        if (processingRef.current) return;
        if (!sttResult.text || sttResult.text.trim().length < 2) return;

        // 부분 결과 표시
        if (sttResult.isPartial) {
            setPartialText(sttResult.text);
            return;
        }

        setPartialText('');

        // 중복 체크
        if (isDuplicateText(sttResult.text)) return;

        processingRef.current = true;
        setIsProcessing(true);

        try {
            const detected = sttResult.language || sourceLang;
            const result = await translateText(sttResult.text, detected, targetLang);
            setCurrentResult(result);
            setHistory((prev) => [result, ...prev].slice(0, 50));
            setRecognizedCount((prev) => prev + 1);
        } catch (error) {
            console.error('[Audio] Translation error:', error);
        } finally {
            processingRef.current = false;
            setIsProcessing(false);
        }
    };

    /**
     * 🎤 실시간 음성 인식 시작/중지
     */
    const toggleRealtimeListening = async () => {
        if (audioMode === 'realtime') {
            await stopRealtimeListening();
            if (durationInterval.current) {
                clearInterval(durationInterval.current);
                durationInterval.current = null;
            }
            setAudioMode('idle');
            return;
        }

        // 마이크 권한 요청
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('권한 필요', '마이크 권한이 필요합니다.');
            return;
        }

        await Audio.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
        });

        setAudioMode('realtime');
        setListenDuration(0);
        setRecognizedCount(0);
        clearTextHistory();

        durationInterval.current = setInterval(() => {
            setListenDuration((prev) => prev + 1);
        }, 1000);

        const started = await startRealtimeListening(handleSttResult, sourceLang);

        if (!started && !isWhisperAvailable()) {
            Alert.alert(
                '시뮬레이션 모드',
                '실기기 빌드에서는 Whisper가 실제로 동작합니다.\n\n현재 Expo Go에서는 데모 데이터로 시뮬레이션합니다.',
                [{ text: '확인' }]
            );
        }
    };

    /**
     * 🎙️ 녹음 후 번역 (비실시간)
     */
    const startSingleRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('권한 필요', '마이크 권한이 필요합니다.');
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording: newRecording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            recording.current = newRecording;
            setAudioMode('recording');
            setListenDuration(0);

            durationInterval.current = setInterval(() => {
                setListenDuration((prev) => prev + 1);
            }, 1000);
        } catch (error) {
            Alert.alert('오류', '녹음을 시작할 수 없습니다.');
        }
    };

    const stopSingleRecording = async () => {
        if (!recording.current) return;

        try {
            if (durationInterval.current) {
                clearInterval(durationInterval.current);
                durationInterval.current = null;
            }

            setAudioMode('idle');
            setIsProcessing(true);

            await recording.current.stopAndUnloadAsync();
            const uri = recording.current.getURI();
            recording.current = null;

            if (uri) {
                const sttResult = await transcribeAudioFile(uri, sourceLang);
                await handleSttResult(sttResult);
            }
        } catch (error) {
            console.error('Stop recording error:', error);
            setAudioMode('idle');
            setIsProcessing(false);
        }
    };

    const handleClearHistory = () => {
        setHistory([]);
        setCurrentResult(null);
        setPartialText('');
        clearTextHistory();
        setRecognizedCount(0);
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    const isActive = audioMode !== 'idle';

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>🎤 오디오 번역</Text>
                <Text style={styles.headerSubtitle}>
                    {audioMode === 'realtime'
                        ? `실시간 듣는 중... (${recognizedCount}개 번역됨)`
                        : '마이크로 소리를 듣고 실시간 번역합니다'}
                </Text>
            </View>

            {/* Language Selector */}
            <LanguageSelector
                sourceLanguage={sourceLang}
                targetLanguage={targetLang}
                onSourceChange={setSourceLang}
                onTargetChange={setTargetLang}
            />

            {/* Recording UI */}
            <View style={styles.recordSection}>
                {/* Wave visualization */}
                {isActive && (
                    <View style={styles.waveContainer}>
                        {[...Array(9)].map((_, i) => (
                            <Animated.View
                                key={i}
                                style={[
                                    styles.waveBar,
                                    audioMode === 'realtime' && styles.waveBarLive,
                                    {
                                        transform: [
                                            {
                                                scaleY: waveAnim.interpolate({
                                                    inputRange: [0, 0.5, 1],
                                                    outputRange: [
                                                        0.2 + Math.random() * 0.3,
                                                        0.5 + Math.random() * 0.5,
                                                        0.2 + Math.random() * 0.3,
                                                    ],
                                                }),
                                            },
                                        ],
                                    },
                                ]}
                            />
                        ))}
                    </View>
                )}

                {/* Duration */}
                {isActive && (
                    <Text style={styles.duration}>{formatDuration(listenDuration)}</Text>
                )}

                {/* Partial text (실시간 중간 결과) */}
                {partialText ? (
                    <Text style={styles.partialText} numberOfLines={2}>
                        {partialText}
                    </Text>
                ) : null}

                {/* 실시간 감지 상태 */}
                {audioMode === 'realtime' && (
                    <View style={styles.liveStatus}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>LIVE</Text>
                        <Text style={styles.liveDetail}>
                            {isProcessing ? '번역 중...' : '음성 대기 중'}
                        </Text>
                    </View>
                )}

                {/* Main Record Button */}
                <View style={styles.buttonRow}>
                    {/* 실시간 듣기 버튼 */}
                    <Animated.View
                        style={[
                            styles.mainBtnOuter,
                            { transform: [{ scale: audioMode === 'realtime' ? pulseAnim : 1 }] },
                        ]}
                    >
                        <TouchableOpacity
                            style={[
                                styles.mainBtn,
                                audioMode === 'realtime' && styles.mainBtnActive,
                            ]}
                            onPress={toggleRealtimeListening}
                            activeOpacity={0.8}
                            disabled={audioMode === 'recording'}
                        >
                            {audioMode === 'realtime' ? (
                                <View style={styles.stopIcon} />
                            ) : (
                                <Text style={styles.micIcon}>🎤</Text>
                            )}
                        </TouchableOpacity>
                    </Animated.View>
                </View>

                <Text style={styles.recordHint}>
                    {audioMode === 'realtime'
                        ? '탭하여 정지'
                        : '탭하여 실시간 듣기 시작'}
                </Text>

                {/* 부가 기능 */}
                <View style={styles.subActions}>
                    <TouchableOpacity
                        style={styles.subBtn}
                        onPress={
                            audioMode === 'recording'
                                ? stopSingleRecording
                                : startSingleRecording
                        }
                        disabled={audioMode === 'realtime'}
                    >
                        <Text style={styles.subBtnIcon}>
                            {audioMode === 'recording' ? '⏹️' : '🎙️'}
                        </Text>
                        <Text style={styles.subBtnText}>
                            {audioMode === 'recording' ? '녹음 완료 & 번역' : '녹음 후 번역'}
                        </Text>
                    </TouchableOpacity>

                    {history.length > 0 && (
                        <TouchableOpacity style={styles.subBtn} onPress={handleClearHistory}>
                            <Text style={styles.subBtnIcon}>🗑️</Text>
                            <Text style={styles.subBtnText}>초기화</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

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
    recordSection: {
        alignItems: 'center',
        paddingVertical: Spacing.md,
    },
    waveContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 44,
        gap: 5,
        marginBottom: Spacing.sm,
    },
    waveBar: {
        width: 4,
        height: 44,
        borderRadius: 2,
        backgroundColor: Colors.accent,
    },
    waveBarLive: {
        backgroundColor: Colors.error,
    },
    duration: {
        fontSize: FontSize.xxl,
        color: Colors.accent,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        marginBottom: Spacing.xs,
    },
    partialText: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        fontStyle: 'italic',
        textAlign: 'center',
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.sm,
    },
    liveStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.md,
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
    buttonRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
    },
    mainBtnOuter: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: Colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
    },
    mainBtn: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 8,
    },
    mainBtnActive: {
        backgroundColor: Colors.error,
        shadowColor: Colors.error,
    },
    micIcon: {
        fontSize: 32,
    },
    stopIcon: {
        width: 22,
        height: 22,
        borderRadius: 4,
        backgroundColor: 'white',
    },
    recordHint: {
        marginTop: Spacing.sm,
        fontSize: FontSize.sm,
        color: Colors.textMuted,
    },
    subActions: {
        flexDirection: 'row',
        gap: Spacing.sm,
        marginTop: Spacing.md,
    },
    subBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        backgroundColor: Colors.bgCard,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.bgCardHover,
    },
    subBtnIcon: {
        fontSize: FontSize.md,
    },
    subBtnText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
    },
});
