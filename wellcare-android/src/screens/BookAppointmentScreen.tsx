import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Screen } from '../components/Screen';
import { useAuth } from '../context/AuthContext';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'BookAppointment'>;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function BookAppointmentScreen({ route, navigation }: Props) {
  const { doctor } = route.params;
  const { session } = useAuth();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const dateValid = useMemo(() => {
    if (!date) return true;
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return false;
    return doctor.available_days.includes(DAY_NAMES[d.getDay()]);
  }, [date, doctor.available_days]);

  const onSubmit = async () => {
    if (!session) return;
    setError('');
    setSuccess('');
    if (!date || !time) {
      setError('Please select a date and time slot.');
      return;
    }
    if (!dateValid) {
      setError(`Date must be on: ${doctor.available_days.join(', ')}`);
      return;
    }
    setLoading(true);
    try {
      const result = await api.bookAppointment(session.id, doctor.doctor_id, date, time);
      setSuccess(result.message);
      setTimeout(() => navigation.goBack(), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Book Appointment" subtitle={`${doctor.doctor_name} · ${doctor.specialization}`}>
      <Text style={styles.hint}>Available days: {doctor.available_days.join(', ')}</Text>
      <Input label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-06-20" autoCapitalize="none" />
      {!dateValid ? <Text style={styles.warn}>Selected date is not on an available day.</Text> : null}

      <Text style={styles.slotLabel}>Time Slot</Text>
      <View style={styles.slots}>
        {doctor.available_slots.map((slot) => (
          <Pressable
            key={slot}
            onPress={() => setTime(slot)}
            style={[styles.slot, time === slot && styles.slotActive]}
          >
            <Text style={[styles.slotText, time === slot && styles.slotTextActive]}>{slot}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {success ? <Text style={styles.success}>{success}</Text> : null}
      <Button label="Confirm Booking" onPress={onSubmit} loading={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, marginBottom: 12, lineHeight: 20 },
  slotLabel: { fontSize: 13, fontWeight: '700', color: colors.textMuted, marginBottom: 8 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  slot: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
  },
  slotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  slotTextActive: { color: '#fff' },
  error: { color: colors.danger, marginTop: 8, fontWeight: '600' },
  success: { color: colors.success, marginTop: 8, fontWeight: '600' },
  warn: { color: colors.warning, marginBottom: 8, fontWeight: '600' },
});
