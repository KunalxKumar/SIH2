import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './src/context/AppContext';
import { Header } from './src/components/Header';
import { BottomNav } from './src/components/BottomNav';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { RiskScreen } from './src/screens/RiskScreen';
import { AdvisorScreen } from './src/screens/AdvisorScreen';
import { AgricultureScreen } from './src/screens/AgricultureScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors } from './src/theme/colors';

function MainNavigator() {
  const { isReady, isAuthenticated } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [navParams, setNavParams] = useState({});

  const handleNavigate = (tab, params = {}) => {
    setActiveTab(tab);
    setNavParams(params || {});
  };

  if (!isReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.accentCyan} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <OnboardingScreen />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Native App Header */}
      <Header />

      {/* Screen Content with Parameter Routing */}
      <View style={styles.screenContainer}>
        {activeTab === 'overview' && <OverviewScreen onNavigate={handleNavigate} />}
        {activeTab === 'risk' && (
          <RiskScreen onNavigate={handleNavigate} focusTarget={navParams?.target} />
        )}
        {activeTab === 'advisor' && (
          <AdvisorScreen onNavigate={handleNavigate} initialQuery={navParams?.query} />
        )}
        {activeTab === 'agriculture' && <AgricultureScreen onNavigate={handleNavigate} />}
        {activeTab === 'settings' && <SettingsScreen />}
      </View>

      {/* Native 60fps Bottom Navigation */}
      <BottomNav activeTab={activeTab} onTabChange={(tab) => handleNavigate(tab)} />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={colors.bg} />
      <AppProvider>
        <MainNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  splash: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
