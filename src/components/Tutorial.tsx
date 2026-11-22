import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Button from './Button';
import Text from './Text';
import { TUTORIALS, TutorialId, TutorialStep } from '../constants/tutorials';
import { isTutorialSeen, markTutorialSeen } from '../utils/tutorial';
import { colors, radius, spacing } from '../theme';

type Props = { id: TutorialId; steps?: TutorialStep[] };

export default function Tutorial({ id, steps }: Props) {
  const list: TutorialStep[] = steps ?? TUTORIALS[id];
  const [visible, setVisible] = useState(false);
  const [i, setI] = useState(0);

  useEffect(() => {
    let alive = true;
    isTutorialSeen(id).then((seen) => alive && !seen && setVisible(true));
    return () => {
      alive = false;
    };
  }, [id]);

  const close = () => {
    markTutorialSeen(id);
    setVisible(false);
    setI(0);
  };
  const last = i >= list.length - 1;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <View style={styles.dots}>
            {list.map((_, n) => (
              <View key={n} style={[styles.dot, n === i && styles.dotOn]} />
            ))}
          </View>
          <Text variant="caption" tone="muted">
            {i + 1} de {list.length}
          </Text>
          <Text variant="title" style={styles.title}>
            {list[i].title}
          </Text>
          <Text variant="body" style={styles.text}>
            {list[i].text}
          </Text>
          <Button title={last ? 'Entendi' : 'Próximo'} size="xl" onPress={last ? close : () => setI(i + 1)} />
          {!last && <Button title="Pular" variant="ghost" onPress={close} style={styles.skip} />}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.lg },
  box: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  dots: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { width: 22, backgroundColor: colors.primary },
  title: { marginTop: spacing.xs, marginBottom: spacing.sm },
  text: { marginBottom: spacing.lg },
  skip: { marginTop: spacing.sm, borderColor: 'transparent' },
});
