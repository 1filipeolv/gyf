import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Text from './Text';
import { colors } from '../theme';

type Props = { size?: number; uri?: string; v?: number; initials: string };

export default function AvatarCircle({ size = 40, uri, v = 0, initials }: Props) {
  const box = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.box, box]}>
      {uri ? (
        <Image key={v} source={{ uri }} cachePolicy="none" style={box} contentFit="cover" />
      ) : (
        <Text variant={size > 48 ? 'title' : 'label'} style={{ color: colors.onPrimary }}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
