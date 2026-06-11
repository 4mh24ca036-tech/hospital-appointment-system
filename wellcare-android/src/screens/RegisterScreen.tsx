import React, { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Screen } from '../components/Screen';
import { ServerConnection } from '../components/ServerConnection';
import { useAuth } from '../context/AuthContext';
import type { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), phone.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Create Account" subtitle="Register as a new patient. Your details are saved to MySQL.">
      <ServerConnection />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Input label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Jane Smith" />
      <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="jane@example.com" />
      <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="555-0100" />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
      <Button label="Create Account" onPress={onSubmit} loading={loading} />
      <Pressable onPress={() => navigation.navigate('Login')} style={styles.back}>
        <Text style={styles.link}>Already have an account? Sign in</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: 12, fontWeight: '600' },
  back: { marginTop: 20, alignItems: 'center' },
  link: { color: colors.primary, fontWeight: '700' },
});
