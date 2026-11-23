import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AvatarCircle from './AvatarCircle';
import ListRow from './ListRow';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { RootStackParamList } from '../navigation/types';
import { logout } from '../services/auth';
import { initialsOf, loadAvatar, pickAvatar, resetAvatar, useAvatar } from '../utils/avatar';
import { resetTutorials } from '../utils/tutorial';
import { toast } from '../utils/toast';
import { colors, radius, spacing } from '../theme';

type Props = { visible: boolean; onClose: () => void };

export default function ProfileSheet({ visible, onClose }: Props) {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const a = useAvatar(user?.uid);
  const [busy, setBusy] = useState(false);

  const go = (to: 'Profile' | 'Reminders' | 'Backup') => {
    onClose();
    nav.navigate(to);
  };

  const photo = async () => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const r = await pickAvatar(user.uid);
      if (r === 'denied') toast.error('Permita o acesso às fotos nas configurações do aparelho');
      else if (r === 'ok') toast.success('Foto atualizada');
    } catch {
      toast.error('Não foi possível trocar a foto');
    } finally {
      setBusy(false);
    }
  };

  const out = () =>
    Alert.alert('Sair da conta', 'Seus dados continuam salvos na nuvem.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          onClose();
          resetAvatar();
          await logout().catch(() => toast.error('Não foi possível sair'));
        },
      },
    ]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} onShow={() => {
        if (user) loadAvatar(user.uid, true);
      }}>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: spacing.md + insets.bottom }]}>
        <Pressable onPress={photo} style={styles.head}>
          <AvatarCircle size={64} uri={a.uri} v={a.v} initials={initialsOf(a.name, user?.email ?? '?')} />
          <View style={styles.flex}>
            <Text variant="subtitle" numberOfLines={1}>
              {a.name || 'Seu perfil'}
            </Text>
            <Text variant="label" tone="primary">
              {busy ? 'Salvando...' : 'Trocar foto'}
            </Text>
          </View>
        </Pressable>
        <ListRow icon="person-outline" title="Dados pessoais" detail="Nome, objetivo, altura e descanso" onPress={() => go('Profile')} />
        <ListRow icon="notifications-outline" title="Lembretes" detail="Check-in, calorias, água, passos e sono" onPress={() => go('Reminders')} />
        <ListRow icon="cloud-download-outline" title="Dados e backup" detail="Exportar e restaurar" onPress={() => go('Backup')} />
        <ListRow
          icon="help-circle-outline"
          title="Rever tutoriais"
          chevron={false}
          onPress={async () => {
            await resetTutorials();
            toast.success('Os tutoriais vão aparecer de novo ao abrir cada área');
          }}
        />
        <ListRow icon="log-out-outline" title="Sair" chevron={false} onPress={out} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 72, marginBottom: spacing.sm },
  flex: { flex: 1 },
});
