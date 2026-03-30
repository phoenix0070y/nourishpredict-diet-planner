import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useUserStore } from '@/store/userStore';
import { Ionicons } from '@expo/vector-icons';

export default function Index() {
  const router = useRouter();
  const { user } = useUserStore();

  useEffect(() => {
    // Simulate checking for existing user
    const timeout = setTimeout(() => {
      if (user) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/onboarding');
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, [user]);

  return (
    <View style={styles.container}>
      <Ionicons name="nutrition" size={80} color="#4CAF50" />
      <Text style={styles.title}>NourishPredict</Text>
      <Text style={styles.subtitle}>AI-Powered Diet Planner</Text>
      <ActivityIndicator size="large" color="#4CAF50" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  loader: {
    marginTop: 40,
  },
});
