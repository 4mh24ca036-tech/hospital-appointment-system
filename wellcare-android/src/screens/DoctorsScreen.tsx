import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { Screen } from '../components/Screen';
import type { Doctor } from '../types';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme';

export function DoctorsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getDoctors()
      .then(setDoctors)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load doctors.'))
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) {
    return (
      <Screen scroll={false}>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      </Screen>
    );
  }

  return (
    <Screen title="Doctors" subtitle="Select a doctor to book an appointment." scroll={false} style={styles.listScreen}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        style={styles.list}
        data={doctors}
        keyExtractor={(item) => item.doctor_id}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate('BookAppointment', { doctor: item })}
          >
            {item.photo_url ? (
              <Image source={{ uri: item.photo_url }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoPlaceholder]} />
            )}
            <View style={styles.info}>
              <Text style={styles.name}>{item.doctor_name}</Text>
              <Text style={styles.spec}>{item.specialization}</Text>
              <Text style={styles.days}>{item.available_days.join(' · ')}</Text>
              <Text style={styles.book}>Book appointment →</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No doctors found.</Text>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listScreen: { flex: 1, paddingBottom: 0 },
  list: { flex: 1 },
  error: { color: colors.danger, marginBottom: 12, fontWeight: '600' },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  photo: { width: 96, height: 120 },
  photoPlaceholder: { backgroundColor: '#dbeafe' },
  info: { flex: 1, padding: 12 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  spec: { color: colors.primary, fontWeight: '700', marginTop: 2 },
  days: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  book: { color: colors.primary, fontWeight: '700', marginTop: 8, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});
