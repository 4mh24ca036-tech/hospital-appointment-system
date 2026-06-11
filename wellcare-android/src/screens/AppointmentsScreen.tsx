import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api/client';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { useAuth } from '../context/AuthContext';
import type { Appointment } from '../types';
import { colors } from '../theme';

export function AppointmentsScreen() {
  const { session } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    setError('');
    try {
      const data = await api.getAppointments(session.id);
      const sorted = [...data].sort(
        (a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime(),
      );
      setAppointments(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments.');
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const cancel = async (id: string) => {
    if (!session) return;
    setCancellingId(id);
    try {
      await api.cancelAppointment(session.id, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <Screen scroll={false}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      </Screen>
    );
  }

  return (
    <Screen title="My Appointments" subtitle="View and manage your bookings." scroll={false} style={styles.listScreen}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        style={styles.list}
        data={appointments}
        keyExtractor={(item) => item.appointment_id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.doctor}>{item.doctor_name || 'Doctor'}</Text>
            <Text style={styles.spec}>{item.specialization}</Text>
            <Text style={styles.meta}>{item.appointment_date} at {item.appointment_time}</Text>
            <View style={[styles.badge, item.status === 'Upcoming' ? styles.upcoming : item.status === 'Cancelled' ? styles.cancelled : styles.completed]}>
              <Text style={styles.badgeText}>{item.status}</Text>
            </View>
            {item.status === 'Upcoming' ? (
              <Button
                label="Cancel Appointment"
                variant="danger"
                loading={cancellingId === item.appointment_id}
                onPress={() => cancel(item.appointment_id)}
              />
            ) : null}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No appointments yet. Book one from the Doctors tab.</Text>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listScreen: { flex: 1, paddingBottom: 0 },
  list: { flex: 1 },
  error: { color: colors.danger, marginBottom: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  doctor: { fontSize: 17, fontWeight: '800', color: colors.text },
  spec: { color: colors.primary, fontWeight: '600', marginTop: 2 },
  meta: { color: colors.textMuted, marginTop: 8 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 10 },
  upcoming: { backgroundColor: '#dbeafe' },
  completed: { backgroundColor: '#dcfce7' },
  cancelled: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 12, fontWeight: '800', color: colors.text },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40, lineHeight: 22 },
});
