import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { getUserProfile } from '@/services/user';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        setName('');
        setEmail('');
        return;
      }

      const profile = await getUserProfile(user.uid);
      setName(profile?.name?.trim() || user.email?.split('@')[0] || 'User');
      setEmail(profile?.email || user.email || '');
    };

    void loadProfile();
  }, [user]);

  const initials = useMemo(() => {
    if (!name.trim()) {
      return 'U';
    }
    const parts = name.trim().split(' ');
    if (parts.length === 1) {
      return parts[0][0]?.toUpperCase() || 'U';
    }
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }, [name]);

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedView style={styles.centerBox}>
            <ThemedText style={styles.title}>Profile</ThemedText>
            <ThemedText style={styles.subtitle}>
              Sign in from the Fundraising tab to view and edit your profile.
            </ThemedText>
            <Pressable style={styles.primaryButton} onPress={() => router.push('/')}>
              <ThemedText style={styles.primaryButtonText}>Go to Sign in</ThemedText>
            </Pressable>
          </ThemedView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText style={styles.title}>Profile</ThemedText>

        <ThemedView style={styles.profileCard}>
          <ThemedView style={styles.avatar}>
            <ThemedText style={styles.avatarText}>{initials}</ThemedText>
          </ThemedView>

          <ThemedText style={styles.name} numberOfLines={2}>
            {name}
          </ThemedText>
          <ThemedText style={styles.email} numberOfLines={2}>
            {email}
          </ThemedText>

          <Pressable style={styles.secondaryButton}>
            <ThemedText style={styles.secondaryButtonText}>Edit profile</ThemedText>
          </Pressable>
        </ThemedView>

        <Pressable
          style={styles.logoutButton}
          onPress={() => {
            void logout();
          }}>
          <ThemedText style={styles.logoutText}>Sign out</ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f2ef',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    color: '#191b1f',
  },
  subtitle: {
    color: '#666d75',
    fontSize: 16,
    lineHeight: 24,
    width: '100%',
    flexShrink: 1,
    textAlign: 'left',
  },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d8ddd6',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1199af',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '800',
  },
  name: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: '#171a1f',
    textAlign: 'center',
    width: '100%',
    flexShrink: 1,
  },
  email: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5f6871',
    textAlign: 'center',
    width: '100%',
    flexShrink: 1,
  },
  secondaryButton: {
    marginTop: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c8cec7',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: '#1c2329',
    fontWeight: '700',
    fontSize: 14,
  },
  logoutButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c8cec7',
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: {
    color: '#171a1f',
    fontWeight: '700',
    fontSize: 16,
  },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: '#1f6a42',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});