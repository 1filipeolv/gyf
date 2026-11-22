import React, { useCallback, useState } from 'react';
import { toast } from '../utils/toast';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Button from '../components/Button';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import Text from '../components/Text';
import { useAuth } from '../contexts/AuthContext';
import { listPlans, setActivePlan } from '../services/plans';
import { Plan } from '../types';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, tints } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Plans'>;

export default function PlansScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    listPlans(user.uid)
      .then(setPlans)
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [user]);

  useFocusEffect(load);

  const toggle = async (p: Plan) => {
    if (!user) return;
    try {
      await setActivePlan(user.uid, plans, p.active ? null : p.id);
      load();
    } catch {
      toast.error('Não foi possível atualizar o plano.');
    }
  };

  return (
    <View style={styles.wrap}>
      <Button title="Novo plano" icon="add" onPress={() => navigation.navigate('PlanEdit', {})} />
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {loaded && plans.length === 0 && (
          <EmptyState
            icon="clipboard-outline"
            title="Nenhum plano ainda"
            hint="Um plano é a sua sequência de dias de treino. O app mostra qual é o de hoje e quanto falta da semana."
          />
        )}
        {plans.map((p) => (
          <Card key={p.id} variant={p.active ? 'highlight' : 'default'} onPress={() => navigation.navigate('PlanEdit', { plan: p })}>
            <View style={styles.head}>
              <View style={styles.flex}>
                <Text variant="subtitle">{p.name}</Text>
                <Text variant="caption" tone="muted">
                  {p.routineIds.length} dia(s) por semana
                </Text>
              </View>
              <View style={[styles.badge, p.active && styles.badgeOn]}>
                <Text variant="caption" tone={p.active ? 'primary' : 'muted'}>
                  {p.active ? 'Ativo' : 'Arquivado'}
                </Text>
              </View>
            </View>
            <Button
              title={p.active ? 'Arquivar' : 'Ativar'}
              variant={p.active ? 'ghost' : 'secondary'}
              onPress={() => toggle(p)}
              style={styles.btn}
            />
          </Card>
        ))}
        <View style={styles.end} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: spacing.md },
  list: { marginTop: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  badge: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.compact, paddingVertical: 4 },
  badgeOn: { borderColor: colors.primary, backgroundColor: tints.primary },
  btn: { marginTop: spacing.md },
  end: { height: spacing.xl },
});
