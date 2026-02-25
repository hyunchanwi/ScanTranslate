import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, FontSize } from '../styles/theme';

export default function AudioScreen({ navigation }: any) {
    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.icon}>🎧</Text>
                <Text style={styles.title}>내부 소리 번역</Text>
                <Text style={styles.description}>
                    유튜브나 영상 자체의 소리를 직접 번역하는 기능은
                    안드로이드 시스템 내부 오디오 캡처(AudioPlaybackCapture)
                    네이티브 플러그인 개발 후 지원될 예정입니다.
                </Text>

                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>홈으로 돌아가기</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.bgDark,
        justifyContent: 'center',
        padding: Spacing.xl,
    },
    content: {
        alignItems: 'center',
        backgroundColor: Colors.bgCard,
        padding: Spacing.xl,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.bgCardHover,
    },
    icon: {
        fontSize: 64,
        marginBottom: Spacing.lg,
    },
    title: {
        fontSize: FontSize.xl,
        fontWeight: 'bold',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    description: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: Spacing.xxl,
    },
    backButton: {
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderRadius: 8,
    },
    backButtonText: {
        color: '#FFFFFF',
        fontSize: FontSize.md,
        fontWeight: '600',
    },
});
