import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';

export default function SettingsScreen() {
    const [autoDetect, setAutoDetect] = useState(true);
    const [darkMode, setDarkMode] = useState(true);
    const [haptics, setHaptics] = useState(true);
    const [showOriginal, setShowOriginal] = useState(true);

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>⚙️ 설정</Text>
            </View>

            {/* General Settings */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>일반</Text>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>언어 자동 감지</Text>
                        <Text style={styles.settingDesc}>원본 언어를 자동으로 감지합니다</Text>
                    </View>
                    <Switch
                        value={autoDetect}
                        onValueChange={setAutoDetect}
                        trackColor={{ false: Colors.bgCardHover, true: Colors.primary + '60' }}
                        thumbColor={autoDetect ? Colors.primary : Colors.textMuted}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>원문 표시</Text>
                        <Text style={styles.settingDesc}>번역 결과와 함께 원문을 표시합니다</Text>
                    </View>
                    <Switch
                        value={showOriginal}
                        onValueChange={setShowOriginal}
                        trackColor={{ false: Colors.bgCardHover, true: Colors.primary + '60' }}
                        thumbColor={showOriginal ? Colors.primary : Colors.textMuted}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>다크 모드</Text>
                        <Text style={styles.settingDesc}>어두운 테마를 사용합니다</Text>
                    </View>
                    <Switch
                        value={darkMode}
                        onValueChange={setDarkMode}
                        trackColor={{ false: Colors.bgCardHover, true: Colors.primary + '60' }}
                        thumbColor={darkMode ? Colors.primary : Colors.textMuted}
                    />
                </View>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>햅틱 피드백</Text>
                        <Text style={styles.settingDesc}>버튼 터치 시 진동 피드백</Text>
                    </View>
                    <Switch
                        value={haptics}
                        onValueChange={setHaptics}
                        trackColor={{ false: Colors.bgCardHover, true: Colors.primary + '60' }}
                        thumbColor={haptics ? Colors.primary : Colors.textMuted}
                    />
                </View>
            </View>

            {/* Translation API */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>번역 엔진</Text>

                <TouchableOpacity style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>번역 API</Text>
                        <Text style={styles.settingDesc}>현재: DeepL Free (월 50만자)</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>API 키 설정</Text>
                        <Text style={styles.settingDesc}>
                            Google Translate 또는 DeepL API 키 입력
                        </Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
            </View>

            {/* OCR & STT */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>인식 엔진</Text>

                <TouchableOpacity style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>OCR 엔진</Text>
                        <Text style={styles.settingDesc}>PaddleOCR (CJK 특화)</Text>
                    </View>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>Phase 2</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>음성 인식</Text>
                        <Text style={styles.settingDesc}>Whisper (on-device)</Text>
                    </View>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>Phase 3</Text>
                    </View>
                </TouchableOpacity>
            </View>

            {/* About */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>정보</Text>

                <View style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>앱 버전</Text>
                        <Text style={styles.settingDesc}>1.0.0 (Beta)</Text>
                    </View>
                </View>

                <TouchableOpacity style={styles.settingItem}>
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>향후 추가 예정</Text>
                        <Text style={styles.settingDesc}>
                            TTS (음성 출력), 단어장, 자막 내보내기
                        </Text>
                    </View>
                    <Text style={styles.chevron}>🔮</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.footer}>
                <Text style={styles.footerText}>실시간 번역기 v1.0.0</Text>
                <Text style={styles.footerText}>Made with 💜</Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.bgDark,
    },
    content: {
        paddingBottom: Spacing.xxl,
    },
    header: {
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.lg,
    },
    headerTitle: {
        fontSize: FontSize.xxl,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    section: {
        marginBottom: Spacing.lg,
    },
    sectionTitle: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        paddingHorizontal: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.bgCardHover,
    },
    settingInfo: {
        flex: 1,
        marginRight: Spacing.md,
    },
    settingLabel: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        fontWeight: '500',
    },
    settingDesc: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        marginTop: 2,
    },
    chevron: {
        fontSize: FontSize.xl,
        color: Colors.textMuted,
    },
    badge: {
        backgroundColor: Colors.primary + '30',
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.sm,
    },
    badgeText: {
        fontSize: FontSize.xs,
        color: Colors.primaryLight,
        fontWeight: '600',
    },
    footer: {
        alignItems: 'center',
        paddingVertical: Spacing.xl,
        gap: Spacing.xs,
    },
    footerText: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
    },
});
