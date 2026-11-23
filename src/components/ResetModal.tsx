import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Button from './Button';
import Text from './Text';
import { useAuth } from '../contexts/AuthContext';
import { exportBackupZip } from '../services/backup';
import { wipeUserData } from '../services/reset';
import { canConfirmReset, CONFIRM_WORD } from '../utils/onboarding';
import { toast } from '../utils/toast';
import { colors, radius, spacing } from '../theme';

type Props = { visible: boolean; onClose: () => void; onDone: () => void };

export default function ResetModal({ visible, onClose, onDone }: Props) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'backup' | 'wipe' | null>(null);
  const [backedUp, setBackedUp] = useState(false);

  const close = () => {
    if (busy) return;
    setText('');
    onClose();
  };

  const backup = async () => {
    if (!user || busy) return;
    setBusy('backup');
    try {
      await exportBackupZip(user.uid);
      setBackedUp(true);
    } catch (e) {
      toast.error((e as Error).message || 'Não foi possível criar o backup');
    } finally {
      setBusy(null);
    }
  };

  const wipe = async () => {
    if (!user || busy || !canConfirmReset(text)) return;
    setBusy('wipe');
    try {
      await wipeUserData(user.uid, user.email ?? '');
      setText('');
      setBackedUp(false);
      onDone();
    } catch {
      toast.error('Não foi possível apagar tudo. Tente de novo.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.overlay}>
        <ScrollView style={styles.sheet} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text variant="title" tone="danger">
            Apagar tudo e recomeçar?
          </Text>
          <Text variant="body" style={styles.gap}>
            Isto apaga para sempre: treinos, planos, pesos, medidas, fotos, calorias, passos e sono, análises, atividades, foto de perfil, lembretes e preferências. A sua conta e o e-mail continuam. Depois você refaz o passo a passo do início.
          </Text>
          <Button title={backedUp ? 'Backup criado. Fazer outro' : 'Fazer backup agora'} variant="secondary" onPress={backup} loading={busy === 'backup'} disabled={!!busy} />
          <Text variant="caption" tone="muted" style={styles.gap}>
            O backup é opcional, mas depois de apagar não há como desfazer.
          </Text>
          <Text variant="label" style={styles.gap}>
            Para confirmar, digite {CONFIRM_WORD}
          </Text>
          <TextInput value={text} onChangeText={setText} autoCapitalize="characters" autoCorrect={false} placeholder={CONFIRM_WORD} placeholderTextColor={colors.muted} style={styles.input} accessibilityLabel="Confirmação" />
          <Button title="Apagar tudo" variant="danger" onPress={wipe} disabled={!canConfirmReset(text) || !!busy} loading={busy === 'wipe'} style={styles.gap} />
          <Button title="Cancelar" variant="ghost" onPress={close} disabled={!!busy} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', backgroundColor: colors.card, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  gap: { marginVertical: spacing.sm },
  input: { minHeight: 56, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, color: colors.text, fontSize: 18, paddingHorizontal: spacing.md },
});
