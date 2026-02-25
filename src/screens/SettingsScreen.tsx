import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
    Alert,
    Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';

export default function SettingsScreen() {
    const [autoDetect, setAutoDetect] = useState(true);
    const [darkMode, setDarkMode] = useState(true);
    const [haptics, setHaptics] = useState(true);
    const [showOriginal, setShowOriginal] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);

    const handleDownloadApk = async () => {
        // 사용자 깃허브 레포지토리의 최신 릴리즈 APK 경로
        const APK_URL = 'https://github.com/hyunchanwi/ScanTranslate/releases/latest/download/translate.apk';
        const fileUri = `${FileSystem.documentDirectory}update.apk`;

        try {
            Alert.alert(
                '업데이트 다운로드',
                '최신 버전의 APK 파일을 다운로드하시겠습니까?\n(깃허브 업로드 전이라면 다운로드가 실패할 수 있습니다.)',
                [
                    { text: '취소', style: 'cancel' },
                    {
                        text: '다운로드',
                        onPress: async () => {
                            setIsDownloading(true);
                            setDownloadProgress(0);

                            const downloadResumable = FileSystem.createDownloadResumable(
                                APK_URL,
                                fileUri,
                                {},
                                (progressInfo) => {
                                    const progress = progressInfo.totalBytesWritten / progressInfo.totalBytesExpectedToWrite;
                                    setDownloadProgress(progress);
                                }
                            );

                            const result = await downloadResumable.downloadAsync();
                            if (result?.uri && Platform.OS === 'android') {
                                // 다운로드 완료, 안드로이드 패키지 인스톨러 실행
                                // Android N 이상 대응: FileSystem 모듈이 제공하는 content:// URI 사용
                                const contentUri = await FileSystem.getContentUriAsync(result.uri);

                                await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
                                    data: contentUri,
                                    flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
                                    type: 'application/vnd.android.package-archive',
                                });
                            }
                            setIsDownloading(false);
                        }
                    }
                ]
            );
        } catch (error) {
            console.error(error);
            setIsDownloading(false);
            Alert.alert('오류', '업데이트 파일을 다운로드하거나 실행하는 중 문제가 발생했습니다.');
        }
    };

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

                <TouchableOpacity
                    style={styles.settingItem}
                    onPress={handleDownloadApk}
                    disabled={isDownloading}
                >
                    <View style={styles.settingInfo}>
                        <Text style={styles.settingLabel}>
                            새 업데이트 다운로드
                            {isDownloading && ` (${Math.round(downloadProgress * 100)}%)`}
                        </Text>
                        <Text style={styles.settingDesc}>
                            {isDownloading
                                ? '최신 APK 버전을 다운로드하고 있습니다...'
                                : '깃허브에서 최신 앱을 직접 덮어씌웁니다'}
                        </Text>
                    </View>
                    <Text style={styles.chevron}>
                        {isDownloading ? '⏳' : '📥'}
                    </Text>
                </TouchableOpacity>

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
