import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Easing,
    Dimensions,
    StatusBar,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';

const { width } = Dimensions.get('window');

interface HomeScreenProps {
    onNavigate: (screen: 'subtitle' | 'audio' | 'settings') => void;
}

export default function HomeScreen({ onNavigate }: HomeScreenProps) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                tension: 50,
                friction: 8,
                useNativeDriver: true,
            }),
        ]).start();

        // Glow animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, {
                    toValue: 1,
                    duration: 2000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(glowAnim, {
                    toValue: 0,
                    duration: 2000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Background glow effect */}
            <Animated.View
                style={[
                    styles.bgGlow,
                    {
                        opacity: glowAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.15, 0.35],
                        }),
                    },
                ]}
            />

            <Animated.View
                style={[
                    styles.content,
                    {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }],
                    },
                ]}
            >
                {/* Hero */}
                <View style={styles.hero}>
                    <Text style={styles.heroIcon}>🌐</Text>
                    <Text style={styles.heroTitle}>실시간 번역기</Text>
                    <Text style={styles.heroSubtitle}>
                        영화, 드라마, 애니의 자막과 오디오를{'\n'}실시간으로 번역합니다
                    </Text>
                </View>

                {/* Mode Cards */}
                <View style={styles.cards}>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => onNavigate('subtitle')}
                        activeOpacity={0.85}
                    >
                        <View style={[styles.cardGlow, { backgroundColor: Colors.primary }]} />
                        <Text style={styles.cardIcon}>📸</Text>
                        <Text style={styles.cardTitle}>자막 모드</Text>
                        <Text style={styles.cardDesc}>
                            화면을 촬영하거나 스크린샷으로{'\n'}자막을 인식하고 번역합니다
                        </Text>
                        <View style={styles.cardArrow}>
                            <Text style={styles.cardArrowText}>시작 →</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => onNavigate('audio')}
                        activeOpacity={0.85}
                    >
                        <View style={[styles.cardGlow, { backgroundColor: Colors.accent }]} />
                        <Text style={styles.cardIcon}>🎧</Text>
                        <Text style={styles.cardTitle}>오디오 모드 (준비 중)</Text>
                        <Text style={styles.cardDesc}>
                            스마트폰 내부 영상 소리를 번역합니다.{'\n'}
                            (오디오 캡처 플러그인 개발 후 지원)
                        </Text>
                        <View style={styles.cardArrow}>
                            <Text style={styles.cardArrowText}>안내 보기 →</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Settings Link */}
                <TouchableOpacity
                    style={styles.settingsBtn}
                    onPress={() => onNavigate('settings')}
                >
                    <Text style={styles.settingsBtnText}>⚙️ 설정</Text>
                </TouchableOpacity>

                {/* Info */}
                <View style={styles.infoSection}>
                    <Text style={styles.infoText}>
                        Powered by DeepL • PaddleOCR • Whisper
                    </Text>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.bgDark,
    },
    bgGlow: {
        position: 'absolute',
        top: -100,
        left: width / 2 - 150,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: Colors.primary,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: Spacing.lg,
    },
    hero: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    heroIcon: {
        fontSize: 56,
        marginBottom: Spacing.md,
    },
    heroTitle: {
        fontSize: FontSize.hero,
        fontWeight: '800',
        color: Colors.textPrimary,
        letterSpacing: -1,
    },
    heroSubtitle: {
        fontSize: FontSize.md,
        color: Colors.textMuted,
        textAlign: 'center',
        marginTop: Spacing.sm,
        lineHeight: 22,
    },
    cards: {
        gap: Spacing.md,
        marginBottom: Spacing.lg,
    },
    card: {
        backgroundColor: Colors.bgCard,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.primaryLight + '15',
        overflow: 'hidden',
    },
    cardGlow: {
        position: 'absolute',
        top: -20,
        right: -20,
        width: 80,
        height: 80,
        borderRadius: 40,
        opacity: 0.1,
    },
    cardIcon: {
        fontSize: 36,
        marginBottom: Spacing.sm,
    },
    cardTitle: {
        fontSize: FontSize.xl,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    cardDesc: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        lineHeight: 20,
    },
    cardArrow: {
        marginTop: Spacing.md,
        alignSelf: 'flex-end',
    },
    cardArrowText: {
        fontSize: FontSize.sm,
        color: Colors.primaryLight,
        fontWeight: '600',
    },
    settingsBtn: {
        alignSelf: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.bgCard,
        borderWidth: 1,
        borderColor: Colors.bgCardHover,
    },
    settingsBtnText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
    infoSection: {
        alignItems: 'center',
        marginTop: Spacing.xl,
    },
    infoText: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        letterSpacing: 0.5,
    },
});
