import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    FlatList,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';
import { LANGUAGES } from '../services/translateService';

interface LanguageSelectorProps {
    sourceLanguage: string;
    targetLanguage: string;
    onSourceChange: (lang: string) => void;
    onTargetChange: (lang: string) => void;
}

export default function LanguageSelector({
    sourceLanguage,
    targetLanguage,
    onSourceChange,
    onTargetChange,
}: LanguageSelectorProps) {
    const [modalType, setModalType] = React.useState<'source' | 'target' | null>(null);

    const getLanguageName = (code: string) => {
        const lang = LANGUAGES.find((l) => l.code === code);
        return lang ? `${lang.flag} ${lang.name}` : code;
    };

    const handleSwapLanguages = () => {
        const temp = sourceLanguage;
        onSourceChange(targetLanguage);
        onTargetChange(temp);
    };

    return (
        <View style={styles.container}>
            {/* Source Language */}
            <TouchableOpacity
                style={styles.langButton}
                onPress={() => setModalType('source')}
            >
                <Text style={styles.langLabel}>원본</Text>
                <Text style={styles.langValue}>{getLanguageName(sourceLanguage)}</Text>
            </TouchableOpacity>

            {/* Swap Button */}
            <TouchableOpacity style={styles.swapButton} onPress={handleSwapLanguages}>
                <Text style={styles.swapIcon}>⇄</Text>
            </TouchableOpacity>

            {/* Target Language */}
            <TouchableOpacity
                style={styles.langButton}
                onPress={() => setModalType('target')}
            >
                <Text style={styles.langLabel}>번역</Text>
                <Text style={styles.langValue}>{getLanguageName(targetLanguage)}</Text>
            </TouchableOpacity>

            {/* Language Selection Modal */}
            <Modal
                visible={modalType !== null}
                transparent
                animationType="slide"
                onRequestClose={() => setModalType(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>
                            {modalType === 'source' ? '원본 언어 선택' : '번역 언어 선택'}
                        </Text>
                        <FlatList
                            data={LANGUAGES}
                            keyExtractor={(item) => item.code}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[
                                        styles.langItem,
                                        (modalType === 'source'
                                            ? sourceLanguage
                                            : targetLanguage) === item.code && styles.langItemActive,
                                    ]}
                                    onPress={() => {
                                        if (modalType === 'source') {
                                            onSourceChange(item.code);
                                        } else {
                                            onTargetChange(item.code);
                                        }
                                        setModalType(null);
                                    }}
                                >
                                    <Text style={styles.langItemFlag}>{item.flag}</Text>
                                    <Text style={styles.langItemName}>{item.name}</Text>
                                </TouchableOpacity>
                            )}
                        />
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => setModalType(null)}
                        >
                            <Text style={styles.closeButtonText}>닫기</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        gap: Spacing.sm,
    },
    langButton: {
        flex: 1,
        backgroundColor: Colors.bgCard,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.primaryLight + '30',
    },
    langLabel: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginBottom: Spacing.xs,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    langValue: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        fontWeight: '600',
    },
    swapButton: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    swapIcon: {
        fontSize: FontSize.xl,
        color: Colors.textPrimary,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.bgCard,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        padding: Spacing.lg,
        maxHeight: '60%',
    },
    modalTitle: {
        fontSize: FontSize.xl,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: Spacing.lg,
        textAlign: 'center',
    },
    langItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.md,
        borderRadius: BorderRadius.sm,
        marginBottom: Spacing.xs,
    },
    langItemActive: {
        backgroundColor: Colors.primary + '30',
    },
    langItemFlag: {
        fontSize: FontSize.xxl,
        marginRight: Spacing.md,
    },
    langItemName: {
        fontSize: FontSize.lg,
        color: Colors.textPrimary,
    },
    closeButton: {
        marginTop: Spacing.md,
        padding: Spacing.md,
        backgroundColor: Colors.bgCardHover,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
});
