import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Slot } from 'expo-router';
import React from 'react';
import { Platform, useColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user } = useAuth();
  const [showTabs, setShowTabs] = useState(false);
  const previewRestore =
    Platform.OS === 'web' &&
    process.env.NODE_ENV !== 'production' &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('previewRestore');

  useEffect(() => {
    if (!user) {
      setShowTabs(false);
      return;
    }

    const profileRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(
      profileRef,
      (snapshot) => {
        const data = snapshot.data() as { onboardingCompleted?: boolean } | undefined;
        setShowTabs(!!data?.onboardingCompleted);
      },
      () => {
        setShowTabs(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [user?.uid, user]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      {showTabs && !previewRestore ? <AppTabs /> : <Slot />}
    </ThemeProvider>
  );
}
