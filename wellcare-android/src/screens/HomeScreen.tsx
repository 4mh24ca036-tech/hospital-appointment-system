import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { api } from '../api/client';
import { Screen } from '../components/Screen';
import { useAuth } from '../context/AuthContext';
import type { MainTabParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const { session } = useAuth();
  const [doctorCount, setDoctorCount] = useState(0);
  const [serverOk, setServerOk] = useState<boolean | null>(null);

  useEffect(() => {
    api.health().then(() => setServerOk(true)).catch(() => setServerOk(false));
    api.getDoctors().then((docs) => setDoctorCount(docs.length)).catch(() => setDoctorCount(0));
  }, []);

  return (
    <Screen title={`Hello, ${session?.nameOrUsername?.split(' ')[0] || 'Patient'}`} subtitle="Your WellCare patient portal on Android.">
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Server Status</Text>
        <Text style={[styles.status, serverOk ? styles.ok : styles.bad]}>
          {serverOk === null ? 'Checking...' : serverOk ? 'Connected to backend & MySQL' : 'Backend unreachable'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Actions</Text>
        <Text style={styles.cardBody}>{doctorCount} doctors available</Text>
        <Text style={styles.link} onPress={() => navigation.navigate('Doctors')}>
          Browse doctors →
        </Text>
        <Text style={[styles.link, { marginTop: 8 }]} onPress={() => navigation.navigate('Appointments')}>
          My appointments →
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Demo Login</Text>
        <Text style={styles.cardBody}>john@example.com / password123</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 8 },
  cardBody: { color: colors.textMuted, lineHeight: 20 },
  status: { fontWeight: '700' },
  ok: { color: colors.success },
  bad: { color: colors.danger },
  link: { color: colors.primary, fontWeight: '700', marginTop: 4 },
});
