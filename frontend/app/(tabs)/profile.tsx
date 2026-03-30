import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useUserStore } from '@/store/userStore';
import { Ionicons } from '@expo/vector-icons';

export default function Profile() {
  const router = useRouter();
  const { user, clearUser } = useUserStore();

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No user profile found</Text>
      </View>
    );
  }

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          clearUser();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={48} color="#fff" />
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
      </View>

      {/* Profile Stats */}
      <View style={styles.statsCard}>
        <View style={styles.statRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user.age}</Text>
            <Text style={styles.statLabel}>Years</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user.height_cm}</Text>
            <Text style={styles.statLabel}>cm</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user.weight_kg}</Text>
            <Text style={styles.statLabel}>kg</Text>
          </View>
        </View>
      </View>

      {/* Goals Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>My Goals</Text>
        <View style={styles.goalRow}>
          <Ionicons name="flag" size={20} color="#4CAF50" />
          <View style={styles.goalInfo}>
            <Text style={styles.goalLabel}>Primary Goal</Text>
            <Text style={styles.goalValue}>
              {user.goal.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={styles.goalRow}>
          <Ionicons name="fitness" size={20} color="#2196F3" />
          <View style={styles.goalInfo}>
            <Text style={styles.goalLabel}>Activity Level</Text>
            <Text style={styles.goalValue}>
              {user.activity_level.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
        {user.target_weight_kg && (
          <View style={styles.goalRow}>
            <Ionicons name="trending-down" size={20} color="#FF9800" />
            <View style={styles.goalInfo}>
              <Text style={styles.goalLabel}>Target Weight</Text>
              <Text style={styles.goalValue}>{user.target_weight_kg} kg</Text>
            </View>
          </View>
        )}
      </View>

      {/* Daily Targets */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Daily Targets</Text>
        <View style={styles.targetItem}>
          <Ionicons name="flame" size={20} color="#FF6B6B" />
          <Text style={styles.targetLabel}>Calories</Text>
          <Text style={styles.targetValue}>{user.daily_calorie_goal} kcal</Text>
        </View>
        <View style={styles.targetItem}>
          <Ionicons name="barbell" size={20} color="#4ECDC4" />
          <Text style={styles.targetLabel}>Protein</Text>
          <Text style={styles.targetValue}>{user.daily_protein_goal}g</Text>
        </View>
        <View style={styles.targetItem}>
          <Ionicons name="leaf" size={20} color="#95E1D3" />
          <Text style={styles.targetLabel}>Carbs</Text>
          <Text style={styles.targetValue}>{user.daily_carbs_goal}g</Text>
        </View>
        <View style={styles.targetItem}>
          <Ionicons name="water" size={20} color="#FFD93D" />
          <Text style={styles.targetLabel}>Fat</Text>
          <Text style={styles.targetValue}>{user.daily_fat_goal}g</Text>
        </View>
      </View>

      {/* Dietary Preferences */}
      {user.dietary_preferences && user.dietary_preferences.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dietary Preferences</Text>
          <View style={styles.tagsContainer}>
            {user.dietary_preferences.map((pref, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{pref}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Allergies */}
      {user.allergies && user.allergies.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Allergies</Text>
          <View style={styles.tagsContainer}>
            {user.allergies.map((allergy, index) => (
              <View key={index} style={[styles.tag, styles.allergyTag]}>
                <Text style={styles.allergyText}>{allergy}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Settings */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Settings</Text>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="notifications-outline" size={24} color="#fff" />
          <Text style={styles.menuText}>Notifications</Text>
          <Ionicons name="chevron-forward" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="language-outline" size={24} color="#fff" />
          <Text style={styles.menuText}>Language</Text>
          <Ionicons name="chevron-forward" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="help-circle-outline" size={24} color="#fff" />
          <Text style={styles.menuText}>Help & Support</Text>
          <Ionicons name="chevron-forward" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="shield-checkmark-outline" size={24} color="#fff" />
          <Text style={styles.menuText}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={24} color="#FF5722" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>NourishPredict v1.0</Text>
        <Text style={styles.footerSubtext}>AI-Powered Diet Planner</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: '#888',
  },
  statsCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#888',
  },
  card: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  goalInfo: {
    flex: 1,
  },
  goalLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  goalValue: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  targetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  targetLabel: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  targetValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#4CAF5020',
    borderWidth: 1,
    borderColor: '#4CAF50',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  tagText: {
    fontSize: 14,
    color: '#4CAF50',
  },
  allergyTag: {
    backgroundColor: '#FF572220',
    borderColor: '#FF5722',
  },
  allergyText: {
    fontSize: 14,
    color: '#FF5722',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 18,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FF5722',
  },
  logoutText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF5722',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#444',
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
});
