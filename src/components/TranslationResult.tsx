import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    ScrollView,
    TouchableOpacity,
} from 'react-native';
import * as Speech from 'expo-speech';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';
import { TranslationResult } from '../services/translateService';

interface TranslationResultViewProps {
    result: TranslationResult | null;
    isProcessing: boolean;
    history: TranslationResult[];
}

export default function TranslationResultView({
    result,
    isProcessing,
    history,
}: TranslationResultViewProps) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (result) {
            fadeAnim.setValue(0);
            Animated.spring(fadeAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7,
            }).start();
        }
    }, [result?.translatedText]);

    useEffect(() => {
        if (isProcessing) {
            const pulse = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 0.5,
                        duration: 600,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 600,
                        useNativeDriver: true,
                    }),
                ])
            );
            pulse.start();
            return () => pulse.stop();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isProcessing]);

    const speak = (text: string, language: string) => {
        Speech.stop();
        Speech.speak(text, { language });
    };

    return (
        <View style={styles.container}>
            {/* Processing Indicator */}
            {isProcessing && (
                <Animated.View style={[styles.processingBar, { opacity: pulseAnim }]}>
                    <View style={styles.processingDot} />
                    <Text style={styles.processingText}>번역 중...</Text>
                </Animated.View>
            )}

            {/* Current Translation */}
            {result && (
                <Animated.View
                    style={[
                        styles.resultCard,
                        {
                            opacity: fadeAnim,
                            transform: [
                                {
                                    translateY: fadeAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [20, 0],
                                    }),
                                },
                            ],
                        },
                    ]}
                >
                    <View style={styles.originalSection}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={styles.sectionLabel}>원문</Text>
                            <TouchableOpacity onPress={() => speak(result.originalText, result.sourceLang)}>
                                <Text style={styles.speakIcon}>🔊</Text>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.originalText}>{result.originalText}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.translatedSection}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={styles.sectionLabel}>번역</Text>
                            <TouchableOpacity onPress={() => speak(result.translatedText, result.targetLang)}>
                                <Text style={styles.speakIcon}>🔊</Text>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.translatedText}>{result.translatedText}</Text>
                    </View>
                </Animated.View>
            )}

            {/* Empty State */}
            {!result && !isProcessing && (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyIcon}>🌐</Text>
                    <Text style={styles.emptyText}>
                        자막 또는 오디오를 감지하면{'\n'}번역 결과가 여기에 표시됩니다
                    </Text>
                </View>
            )}

            {/* History */}
            {history.length > 0 && (
                <View style={styles.historySection}>
                    <Text style={styles.historyTitle}>최근 번역</Text>
                    <ScrollView style={styles.historyScroll} showsVerticalScrollIndicator={false}>
                        {history.slice(0, 10).map((item, index) => (
                            <View key={index} style={styles.historyItem}>
                                <Text style={styles.historyOriginal} numberOfLines={1}>
                                    {item.originalText}
                                </Text>
                                <Text style={styles.historyTranslated} numberOfLines={1}>
                                    → {item.translatedText}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: Spacing.md,
    },
    processingBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    processingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.accent,
        marginRight: Spacing.sm,
    },
    processingText: {
        fontSize: FontSize.sm,
        color: Colors.accent,
        fontWeight: '500',
    },
    resultCard: {
        backgroundColor: Colors.bgCard,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.primary + '40',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
    },
    originalSection: {
        marginBottom: Spacing.md,
    },
    translatedSection: {
        marginTop: Spacing.md,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.xs,
    },
    sectionLabel: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },
    speakIcon: {
        fontSize: FontSize.md,
        opacity: 0.8,
    },
    originalText: {
        fontSize: FontSize.lg,
        color: Colors.textSecondary,
        lineHeight: 24,
    },
    translatedText: {
        fontSize: FontSize.xl,
        color: Colors.textPrimary,
        fontWeight: '600',
        lineHeight: 30,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.primaryLight + '20',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: Spacing.xxl,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: Spacing.md,
    },
    emptyText: {
        fontSize: FontSize.md,
        color: Colors.textMuted,
        textAlign: 'center',
        lineHeight: 22,
    },
    historySection: {
        marginTop: Spacing.lg,
        flex: 1,
    },
    historyTitle: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: Spacing.sm,
    },
    historyScroll: {
        flex: 1,
    },
    historyItem: {
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.bgCardHover,
    },
    historyOriginal: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
    },
    historyTranslated: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        marginTop: 2,
    },
});
