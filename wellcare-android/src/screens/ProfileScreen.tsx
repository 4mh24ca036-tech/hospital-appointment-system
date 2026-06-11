import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { ServerConnection } from '../components/ServerConnection';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

export function ProfileScreen() {
  const { session, logout } = useAuth();

  return (
    <Screen title="Profile" subtitle="Your account and connection settings.">
      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{session?.nameOrUsername}</Text>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{session?.email || '—'}</Text>
        <Text style={styles.label}>Patient ID</Text>
        <Text style={styles.valueMono}>{session?.id}</Text>
      </View>

      <ServerConnection />

      <Button label="Sign Out" variant="danger" onPress={logout} />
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
  label: { fontSize: 12, fontWeight: '700', color: colors.textMuted, marginTop: 8 },
  value: { fontSize: 16, fontWeight: '700', color: colors.text },
  valueMono: { fontSize: 13, fontWeight: '600', color: colors.text, fontFamily: 'monospace' },
  hint: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginTop: 8 },
});
