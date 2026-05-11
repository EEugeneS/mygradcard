import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const tabDefaultColor = '#9ca3af';
  const tabSelectedColor = '#7c3aed';

  return (
    <NativeTabs
      backgroundColor={colors.background}
      disableIndicator
      rippleColor="transparent"
      iconColor={{ default: tabDefaultColor, selected: tabSelectedColor }}
      labelStyle={{ default: { color: tabDefaultColor }, selected: { color: tabSelectedColor } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Campaign</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialCommunityIcons} name="view-grid-outline" />} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="activity">
        <NativeTabs.Trigger.Label>Activity</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialCommunityIcons} name="chart-bar" />} />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialCommunityIcons} name="account-outline" />} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
