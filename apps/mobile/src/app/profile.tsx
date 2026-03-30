import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { uploadProfileImage } from '@/services/storage';
import { getUserProfile, updateUserProfile } from '@/services/user';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editImageUri, setEditImageUri] = useState<string | null>(null);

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
      setSchool(profile?.school || '');
      setPhotoUrl(profile?.photoUrl || '');
    };

    void loadProfile();
  }, [user]);

  const openEditModal = () => {
    const parts = name.trim().split(' ').filter(Boolean);
    setEditFirstName(parts[0] || '');
    setEditLastName(parts.slice(1).join(' '));
    setEditSchool(school);
    setEditImageUri(photoUrl || null);
    setEditVisible(true);
  };

  const closeEditModal = () => {
    if (saving) return;
    setEditVisible(false);
  };

  const onPickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo access to upload a profile image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setEditImageUri(result.assets[0].uri);
    }
  };

  const onSaveProfile = async () => {
    if (!user) return;

    const first = editFirstName.trim();
    const last = editLastName.trim();
    const fullName = `${first} ${last}`.trim();

    if (!first || !last) {
      Alert.alert('Missing name', 'Please fill in both first and last name.');
      return;
    }

    try {
      setSaving(true);

      let nextPhotoUrl = photoUrl;
      if (editImageUri && editImageUri !== photoUrl) {
        // Upload local image URI to Firebase Storage and save returned URL.
        nextPhotoUrl = await uploadProfileImage({ uid: user.uid, imageUri: editImageUri });
      }

      const updated = await updateUserProfile({
        uid: user.uid,
        name: fullName,
        school: editSchool.trim(),
        photoUrl: nextPhotoUrl,
      });

      setName(updated.name || fullName);
      setSchool(updated.school || editSchool.trim());
      setPhotoUrl(updated.photoUrl || nextPhotoUrl || '');
      setEditVisible(false);
    } catch (error) {
      Alert.alert('Save failed', error instanceof Error ? error.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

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
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <ThemedView style={styles.avatar}>
              <ThemedText style={styles.avatarText}>{initials}</ThemedText>
            </ThemedView>
          )}

          <ThemedText style={styles.name} numberOfLines={2}>
            {name}
          </ThemedText>
          <ThemedText style={styles.email} numberOfLines={2}>
            {email}
          </ThemedText>
          <ThemedText style={styles.school} numberOfLines={2}>
            {school || 'No school added yet'}
          </ThemedText>

          <Pressable style={styles.secondaryButton} onPress={openEditModal}>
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

        <Modal
          visible={editVisible}
          transparent
          animationType="slide"
          onRequestClose={closeEditModal}>
          <ThemedView style={styles.modalBackdrop}>
            <Pressable style={styles.modalBackdropTouch} onPress={closeEditModal} />

            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              keyboardVerticalOffset={16}
              style={styles.modalWrap}>
              <ThemedView style={styles.modalCard}>
                <ThemedView style={styles.modalHeader}>
                  <ThemedText style={styles.modalTitle}>Edit profile</ThemedText>
                  <Pressable onPress={closeEditModal}>
                    <ThemedText style={styles.closeText}>Close</ThemedText>
                  </Pressable>
                </ThemedView>

                <ScrollView
                  contentContainerStyle={styles.modalContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}>
                  <Pressable style={styles.photoPicker} onPress={onPickImage}>
                    {editImageUri ? (
                      <Image source={{ uri: editImageUri }} style={styles.photoPickerImage} contentFit="cover" />
                    ) : (
                      <ThemedText style={styles.photoPickerText}>Upload profile photo</ThemedText>
                    )}
                  </Pressable>

                  <TextInput
                    value={editFirstName}
                    onChangeText={setEditFirstName}
                    placeholder="First Name"
                    style={styles.input}
                  />
                  <TextInput
                    value={editLastName}
                    onChangeText={setEditLastName}
                    placeholder="Last Name"
                    style={styles.input}
                  />
                  <TextInput
                    value={editSchool}
                    onChangeText={setEditSchool}
                    placeholder="School"
                    style={styles.input}
                  />
                </ScrollView>

                <ThemedView style={styles.modalActions}>
                  <Pressable style={styles.cancelButton} onPress={closeEditModal} disabled={saving}>
                    <ThemedText style={styles.cancelButtonText}>Exit</ThemedText>
                  </Pressable>
                  <Pressable style={styles.saveButton} onPress={() => void onSaveProfile()} disabled={saving}>
                    {saving ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <ThemedText style={styles.saveButtonText}>Save changes</ThemedText>
                    )}
                  </Pressable>
                </ThemedView>
              </ThemedView>
            </KeyboardAvoidingView>
          </ThemedView>
        </Modal>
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
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: 42,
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
  school: {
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.28)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouch: {
    flex: 1,
  },
  modalWrap: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: 420,
    maxHeight: '88%',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  modalTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    color: '#171a1f',
  },
  closeText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5f6871',
    textDecorationLine: 'underline',
  },
  modalContent: {
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  photoPicker: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#c8cec7',
    borderStyle: 'dashed',
    borderRadius: 16,
    height: 120,
    backgroundColor: '#f8faf7',
  },
  photoPickerImage: {
    width: 118,
    height: 118,
    borderRadius: 59,
  },
  photoPickerText: {
    fontSize: 16,
    lineHeight: 22,
    color: '#1c2329',
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d8ddd6',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c8cec7',
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  cancelButtonText: {
    color: '#1c2329',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  saveButton: {
    flex: 1.2,
    borderRadius: 999,
    backgroundColor: '#1f6a42',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
});