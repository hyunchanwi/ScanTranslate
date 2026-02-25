import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../styles/theme';

interface ModeSelectorProps {
    mode: 'subtitle' | 'audio';
    onModeChange: (mode: 'subtitle' | 'audio') => void;
}

export default function ModeSelector({ mode, onModeChange }: ModeSelectorProps) {
    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={[styles.tab, mode === 'subtitle' && styles.activeTab]}
                onPress={() => onModeChange('subtitle')}
            >
                <Text style={styles.tabIcon}>📸</Text>
                <Text style={[styles.tabText, mode === 'subtitle' && styles.activeTabText]}>
                    자막 모드
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.tab, mode === 'audio' && styles.activeTab]}
                onPress={() => onModeChange('audio')}
            >
                <Text style={styles.tabIcon}>🎤</Text>
                <Text style={[styles.tabText, mode === 'audio' && styles.activeTabText]}>
                    오디오 모드
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        marginHorizontal: Spacing.md,
        marginVertical: Spacing.sm,
        backgroundColor: Colors.bgCard,
        borderRadius: BorderRadius.lg,
        padding: Spacing.xs,
        gap: Spacing.xs,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.md,
        gap: Spacing.sm,
    },
    activeTab: {
        backgroundColor: Colors.primary,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 3,
    },
    tabIcon: {
        fontSize: FontSize.lg,
    },
    tabText: {
        fontSize: FontSize.md,
        color: Colors.textMuted,
        fontWeight: '600',
    },
    activeTabText: {
        color: Colors.textPrimary,
    },
});
