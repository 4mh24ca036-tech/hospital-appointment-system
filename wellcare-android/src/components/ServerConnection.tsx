import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { Input } from './Input';
import { useSettings } from '../context/SettingsContext';
import { colors } from '../theme';

export function ServerConnection() {
  const { apiUrl, setApiUrl, testConnection } = useSettings();
  const [draft, setDraft] = useState(apiUrl);

  useEffect(() => {
    setDraft(apiUrl);
  }, [apiUrl]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    setError('');
    setStatus('');
    setSaving(true);
    try {
      await setApiUrl(draft);
      setStatus('Server address saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const onTest = async () => {
    setError('');
    setStatus('');
    setTesting(true);
    try {
      await setApiUrl(draft);
      const msg = await testConnection();
      setStatus(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Server Connection (required on phone)</Text>
      <Text style={styles.hint}>
        1. On PC run: npm run dev{'\n'}
        2. On PC run: ipconfig → copy IPv4 on the hotspot adapter{'\n'}
        3. Phone hotspot → laptop connected also works (same network){'\n'}
        4. Enter: http://YOUR_PC_IP:3000 (e.g. http://192.168.43.15:3000)
      </Text>
      <Input
        label="PC Server URL"
        value={draft}
        onChangeText={setDraft}
        autoCapitalize="none"
        placeholder="http://192.168.1.5:3000"
        keyboardType="url"
      />
      <View style={styles.row}>
        <View style={styles.btn}>
          <Button label="Save" variant="secondary" onPress={onSave} loading={saving} />
        </View>
        <View style={styles.btn}>
          <Button label="Test Connection" onPress={onTest} loading={testing} />
        </View>
      </View>
      {status ? <Text style={styles.ok}>{status}</Text> : null}
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#eff6ff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  title: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 6 },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 18, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1 },
  ok: { color: colors.success, fontWeight: '600', marginTop: 8, fontSize: 13 },
  err: { color: colors.danger, fontWeight: '600', marginTop: 8, fontSize: 13 },
});
