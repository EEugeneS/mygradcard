import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { InviteFriendsButton } from '@/components/invite-friends-button';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { changePasswordWithCurrent } from '@/services/auth';
import { uploadProfileImage } from '@/services/storage';
import { getUserProfile, updateUserProfile } from '@/services/user';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSchool, setEditSchool] = useState('');

  const [passwordExpanded, setPasswordExpanded] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        setName('');
        setEmail('');
        setSchool('');
        setPhotoUrl('');
        return;
      }

      try {
        setLoading(true);
        const profile = await getUserProfile(user.uid);
        const profileName = profile?.name?.trim() || user.email?.split('@')[0] || 'User';
        setName(profileName);
        setEmail(profile?.email || user.email || '');
        setSchool(profile?.school || '');
        setPhotoUrl(profile?.photoUrl || '');
        setEditName(profileName);
        setEditSchool(profile?.school || '');
      } catch (error) {
        Alert.alert('Load failed', error instanceof Error ? error.message : 'Unable to load profile.');
      } finally {
        setLoading(false);
      }
    };

    void loadProfile();
  }, [user]);

  const initials = useMemo(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      return 'U';
    }

    const parts = trimmed.split(' ').filter(Boolean);
    if (parts.length === 1) {
      return parts[0][0]?.toUpperCase() || 'U';
    }

    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }, [name]);

  const onToggleEdit = () => {
    if (saving) {
      return;
    }

    if (editVisible) {
      setEditVisible(false);
      setEditName(name);
      setEditSchool(school);
      return;
    }

    setEditName(name);
    setEditSchool(school);
    setEditVisible(true);
  };

  const onSaveProfile = async () => {
    if (!user) {
      return;
    }

    const nextName = editName.trim();
    const nextSchool = editSchool.trim();

    if (!nextName) {
      Alert.alert('Missing name', 'Please enter your full name.');
      return;
    }

    try {
      setSaving(true);
      const updated = await updateUserProfile({
        uid: user.uid,
        name: nextName,
        school: nextSchool,
      });

      setName(updated.name || nextName);
      setSchool(updated.school || nextSchool);
      setEditVisible(false);
    } catch (error) {
      Alert.alert('Save failed', error instanceof Error ? error.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const onPickProfilePhoto = async () => {
    if (!user || photoBusy) {
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo access to upload a profile image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
      aspect: [1, 1],
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return;
    }

    try {
      setPhotoBusy(true);
      const uploadedUrl = await uploadProfileImage({
        uid: user.uid,
        imageUri: result.assets[0].uri,
      });

      const updated = await updateUserProfile({
        uid: user.uid,
        name: name.trim() || 'User',
        school: school.trim(),
        photoUrl: uploadedUrl,
      });

      setPhotoUrl(updated.photoUrl || uploadedUrl);
    } catch (error) {
      Alert.alert('Upload failed', error instanceof Error ? error.message : 'Unable to update profile photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const resetPasswordInputs = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const onCancelPasswordEdit = () => {
    if (passwordBusy) {
      return;
    }
    setPasswordExpanded(false);
    resetPasswordInputs();
  };

  const onUpdatePassword = async () => {
    if (passwordBusy) {
      return;
    }

    if (!currentPassword.trim()) {
      Alert.alert('Missing current password', 'Please enter your current password.');
      return;
    }

    if (!newPassword.trim()) {
      Alert.alert('Missing new password', 'Please enter a new password.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Weak password', 'New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Password mismatch', 'Confirm password must match new password.');
      return;
    }

    try {
      setPasswordBusy(true);
      await changePasswordWithCurrent(currentPassword, newPassword);
      Alert.alert('Password updated', 'Your password has been updated successfully.');
      setPasswordExpanded(false);
      resetPasswordInputs();
    } catch (error) {
      Alert.alert('Update failed', error instanceof Error ? error.message : 'Unable to update password.');
    } finally {
      setPasswordBusy(false);
    }
  };

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedView style={styles.centerBox}>
            <ThemedText style={styles.pageTitle}>Profile</ThemedText>
            <ThemedText style={styles.subtitle}>
              Sign in first to view and update your profile.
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
        {loading ? (
          <ThemedView style={styles.centerBox}>
            <ActivityIndicator size="large" color="#4f46e5" />
            <ThemedText style={styles.subtitle}>Loading profile...</ThemedText>
          </ThemedView>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.headerRow}>
              <ThemedText style={styles.pageTitle}>Profile</ThemedText>
              <InviteFriendsButton uid={user.uid} />
            </View>

            <ThemedView style={styles.profileCard}>
              <View style={styles.avatarWrap}>
                {photoUrl ? (
                  <Image source={{ uri: photoUrl }} style={styles.avatarImage} contentFit="cover" />
                ) : (
                  <ThemedView style={styles.avatarFallback}>
                    <ThemedText style={styles.avatarText}>{initials}</ThemedText>
                  </ThemedView>
                )}

                <Pressable
                  style={styles.avatarCameraButton}
                  onPress={() => void onPickProfilePhoto()}
                  disabled={photoBusy}
                  accessibilityLabel="Upload profile photo">
                  {photoBusy ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <MaterialCommunityIcons name="camera-outline" size={18} color="#ffffff" />
                  )}
                </Pressable>
              </View>

              {!editVisible ? (
                <>
                  <ThemedText style={styles.profileName} numberOfLines={1}>
                    {name || 'User'}
                  </ThemedText>
                  <ThemedText style={styles.profileMeta} numberOfLines={1}>
                    {email}
                  </ThemedText>
                  <ThemedText style={styles.profileMeta} numberOfLines={1}>
                    {school || 'Add your school'}
                  </ThemedText>
                </>
              ) : null}

              {!editVisible ? (
                <Pressable style={styles.editProfileButton} onPress={onToggleEdit}>
                  <ThemedText style={styles.editProfileButtonText}>Edit Profile</ThemedText>
                </Pressable>
              ) : null}

              {editVisible ? (
                <View style={styles.inlineEditSection}>
                  <View style={styles.inlineFieldLabelRow}>
                    <MaterialCommunityIcons name="account-outline" size={16} color="#374151" />
                    <ThemedText style={styles.inlineFieldLabel}>Full Name</ThemedText>
                  </View>
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Austin Saunders"
                    placeholderTextColor="#9ca3af"
                    style={styles.inlineInput}
                  />

                  <View style={styles.inlineFieldLabelRow}>
                    <MaterialCommunityIcons name="school-outline" size={16} color="#374151" />
                    <ThemedText style={styles.inlineFieldLabel}>School</ThemedText>
                  </View>
                  <TextInput
                    value={editSchool}
                    onChangeText={setEditSchool}
                    placeholder="Pinecrest High School"
                    placeholderTextColor="#9ca3af"
                    style={styles.inlineInput}
                  />

                  <View style={styles.inlineFieldLabelRow}>
                    <MaterialCommunityIcons name="email-outline" size={16} color="#374151" />
                    <ThemedText style={styles.inlineFieldLabel}>Email</ThemedText>
                  </View>
                  <TextInput
                    value={email}
                    editable={false}
                    selectTextOnFocus={false}
                    style={[styles.inlineInput, styles.inlineInputDisabled]}
                  />

                  <View style={styles.inlineActionsRow}>
                    <Pressable style={styles.inlineCancelButton} onPress={onToggleEdit} disabled={saving}>
                      <ThemedText style={styles.inlineCancelButtonText}>Cancel</ThemedText>
                    </Pressable>
                    <Pressable style={styles.inlineSaveButton} onPress={() => void onSaveProfile()} disabled={saving}>
                      {saving ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <ThemedText style={styles.inlineSaveButtonText}>Save Changes</ThemedText>
                      )}
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </ThemedView>

            <ThemedView style={styles.securityCard}>
              <View style={styles.securityTitleRow}>
                <MaterialCommunityIcons name="lock-outline" size={20} color="#111827" />
                <ThemedText style={styles.securityTitle}>Security</ThemedText>
              </View>

              {!passwordExpanded ? (
                <Pressable style={styles.securityPrimaryButton} onPress={() => setPasswordExpanded(true)}>
                  <ThemedText style={styles.securityPrimaryButtonText}>Change Password</ThemedText>
                </Pressable>
              ) : (
                <View style={styles.passwordSection}>
                  <ThemedText style={styles.inlineFieldLabel}>Current Password</ThemedText>
                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="Current password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry
                    style={styles.inlineInput}
                  />

                  <ThemedText style={styles.inlineFieldLabel}>New Password</ThemedText>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry
                    style={styles.inlineInput}
                  />

                  <ThemedText style={styles.inlineFieldLabel}>Confirm New Password</ThemedText>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry
                    style={styles.inlineInput}
                  />

                  <View style={styles.inlineActionsRow}>
                    <Pressable style={styles.inlineCancelButton} onPress={onCancelPasswordEdit} disabled={passwordBusy}>
                      <ThemedText style={styles.inlineCancelButtonText}>Cancel</ThemedText>
                    </Pressable>
                    <Pressable style={styles.securityUpdateButton} onPress={() => void onUpdatePassword()} disabled={passwordBusy}>
                      {passwordBusy ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <ThemedText style={styles.securityUpdateButtonText}>Update Password</ThemedText>
                      )}
                    </Pressable>
                  </View>
                </View>
              )}
            </ThemedView>

            <Pressable
              style={styles.signOutButton}
              onPress={() => {
                void logout();
              }}>
              <View style={styles.signOutLabelRow}>
                <MaterialCommunityIcons name="logout-variant" size={20} color="#e11d48" />
                <ThemedText style={styles.signOutButtonText}>Sign Out</ThemedText>
              </View>
            </Pressable>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efedf7',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  scrollContent: {
    gap: Spacing.three,
    paddingBottom: 120,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  primaryButton: {
    borderRadius: 16,
    backgroundColor: '#4f46e5',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  profileCard: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e8ee',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 18,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#111827',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  avatarWrap: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#7c5cff',
    borderWidth: 4,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '800',
  },
  avatarCameraButton: {
    position: 'absolute',
    right: 4,
    bottom: 6,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#4f46e5',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    color: '#111827',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 2,
  },
  profileMeta: {
    color: '#5f6871',
    fontSize: 14,
    lineHeight: 16,
    textAlign: 'center',
  },
  editProfileButton: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: '#4f46e5',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  editProfileButtonText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  inlineEditSection: {
    marginTop: 10,
    width: '100%',
    gap: 8,
  },
  inlineFieldLabel: {
    color: '#374151',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  inlineFieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    color: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
    lineHeight: 22,
  },
  inlineInputDisabled: {
    color: '#6b7280',
    backgroundColor: '#f8fafc',
  },
  inlineActionsRow: {
    marginTop: 6,
    flexDirection: 'row',
    gap: 10,
  },
  inlineCancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cfd5df',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  inlineCancelButtonText: {
    color: '#374151',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  inlineSaveButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#09a545',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  inlineSaveButtonText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  securityCard: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e8ee',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
    shadowColor: '#111827',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  securityTitle: {
    color: '#111827',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  securityTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  securityPrimaryButton: {
    borderWidth: 1,
    borderColor: '#cfd5df',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  securityPrimaryButtonText: {
    color: '#374151',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  passwordSection: {
    gap: 8,
  },
  securityUpdateButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  securityUpdateButtonText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  signOutButton: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f2b1b1',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginBottom: 8,
  },
  signOutButtonText: {
    color: '#e11d48',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  signOutLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
