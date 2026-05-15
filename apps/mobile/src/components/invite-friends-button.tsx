import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Alert, Platform, Pressable, Share, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { buildInviteMessage, buildReferralCode, buildReferralLink } from '@/lib/referral';

type InviteFriendsButtonProps = {
  uid: string;
  label?: string;
};

function didCompleteShare(result: Awaited<ReturnType<typeof Share.share>> | undefined): boolean {
  return Platform.OS === 'web' || result?.action === Share.sharedAction;
}

export function InviteFriendsButton({ uid, label = 'Invite' }: InviteFriendsButtonProps) {
  const onInvite = async () => {
    const referralCode = buildReferralCode(uid);
    const referralLink = buildReferralLink(referralCode);
    const messageText = "I'm using My Grad Card to create my graduation card and collect support. You can create yours here:";
    const message = buildInviteMessage(referralLink);

    try {
      const result = await Share.share(
        Platform.OS === 'ios' || Platform.OS === 'web'
          ? {
              title: 'Create your graduation card',
              message: messageText,
              url: referralLink,
            }
          : { message },
      );

      if (!didCompleteShare(result)) {
        return;
      }
    } catch {
      await Clipboard.setStringAsync(message);
      Alert.alert('Invite copied', 'Your invite link and message were copied.');
    }
  };

  return (
    <Pressable style={styles.button} onPress={() => void onInvite()} accessibilityLabel="Invite friends">
      <MaterialCommunityIcons name="account-plus-outline" size={16} color="#4f46e5" />
      <ThemedText style={styles.buttonText}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d8d7ff',
    backgroundColor: '#f4f3ff',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  buttonText: {
    color: '#4f46e5',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '800',
  },
});
