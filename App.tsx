import React, { useState } from 'react';
import {
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  View,
  Text,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import SubtitleScreen from './src/screens/SubtitleScreen';
import AudioScreen from './src/screens/AudioScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { Colors, Spacing, FontSize, BorderRadius } from './src/styles/theme';

type Screen = 'home' | 'subtitle' | 'audio' | 'settings';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return <HomeScreen onNavigate={setCurrentScreen} />;
      case 'subtitle':
        return <SubtitleScreen />;
      case 'audio':
        return <AudioScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <HomeScreen onNavigate={setCurrentScreen} />;
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.bgDark} />

        {/* Screen Content */}
        <View style={styles.content}>
          {renderScreen()}
        </View>

        {/* Bottom Navigation (shown when not on home) */}
        {currentScreen !== 'home' && (
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={styles.navItem}
              onPress={() => setCurrentScreen('home')}
            >
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navLabel}>
                홈
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navItem, currentScreen === 'subtitle' && styles.navItemActive]}
              onPress={() => setCurrentScreen('subtitle')}
            >
              <Text style={styles.navIcon}>📸</Text>
              <Text style={[styles.navLabel, currentScreen === 'subtitle' && styles.navLabelActive]}>
                자막
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navItem, currentScreen === 'audio' && styles.navItemActive]}
              onPress={() => setCurrentScreen('audio')}
            >
              <Text style={styles.navIcon}>🎤</Text>
              <Text style={[styles.navLabel, currentScreen === 'audio' && styles.navLabelActive]}>
                오디오
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navItem, currentScreen === 'settings' && styles.navItemActive]}
              onPress={() => setCurrentScreen('settings')}
            >
              <Text style={styles.navIcon}>⚙️</Text>
              <Text style={[styles.navLabel, currentScreen === 'settings' && styles.navLabelActive]}>
                설정
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  content: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderTopWidth: 1,
    borderTopColor: Colors.bgCardHover,
    paddingBottom: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    gap: 2,
  },
  navItemActive: {
    transform: [{ scale: 1.05 }],
  },
  navIcon: {
    fontSize: 20,
  },
  navLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  navLabelActive: {
    color: Colors.primaryLight,
  },
});
