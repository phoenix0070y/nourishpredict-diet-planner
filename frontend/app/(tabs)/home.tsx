import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useUserStore } from '@/store/userStore';
import api from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

const { width } = Dimensions.get('window');

export default function Home() {
  const { user } = useUserStore();
  const [dailyLog, setDailyLog] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0); // 1 glass = 250ml

  useEffect(() => {
    loadDailyLog();
  }, []);

  const loadDailyLog = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const response = await api.get(`/daily-logs/${user.id}/${today}`);
      setDailyLog(response.data);
      setWaterGlasses(Math.floor(response.data.water_intake_ml / 250));
    } catch (error) {
      console.error('Failed to load daily log:', error);
    } finally {
      setLoading(false);
    }
  };

  const addWater = async () => {
    if (!user) return;
    const newGlasses = waterGlasses + 1;
    setWaterGlasses(newGlasses);
    try {
      await api.put('/water-intake', {
        user_id: user.id,
        date: format(new Date(), 'yyyy-MM-dd'),
        amount_ml: newGlasses * 250,
      });
    } catch (error) {
      console.error('Failed to update water intake:', error);
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No user profile found</Text>
      </View>
    );
  }

  const calories = dailyLog?.total_nutrition?.calories || 0;
  const protein = dailyLog?.total_nutrition?.protein || 0;
  const carbs = dailyLog?.total_nutrition?.carbs || 0;
  const fat = dailyLog?.total_nutrition?.fat || 0;

  const calorieProgress = user.daily_calorie_goal ? (calories / user.daily_calorie_goal) * 100 : 0;
  const proteinProgress = user.daily_protein_goal ? (protein / user.daily_protein_goal) * 100 : 0;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadDailyLog} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user.name}!</Text>
          <Text style={styles.date}>{format(new Date(), 'EEEE, MMMM d')}</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="nutrition" size={32} color="#4CAF50" />
        </View>
      </View>

      {/* Daily Goal Card */}
      <View style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Today's Calories</Text>
          <Text style={styles.goalTarget}>
            {Math.round(calories)} / {user.daily_calorie_goal} kcal
          </Text>
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${Math.min(calorieProgress, 100)}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {Math.round(user.daily_calorie_goal! - calories)} kcal remaining
        </Text>
      </View>

      {/* Macros Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Macronutrients</Text>
        <View style={styles.macrosGrid}>
          <View style={styles.macroItem}>
            <View style={[styles.macroIcon, { backgroundColor: '#FF6B6B20' }]}>
              <Ionicons name="flame" size={24} color="#FF6B6B" />
            </View>
            <Text style={styles.macroLabel}>Protein</Text>
            <Text style={styles.macroValue}>{Math.round(protein)}g</Text>
            <Text style={styles.macroGoal}>/{user.daily_protein_goal}g</Text>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroIcon, { backgroundColor: '#4ECDC420' }]}>
              <Ionicons name="leaf" size={24} color="#4ECDC4" />
            </View>
            <Text style={styles.macroLabel}>Carbs</Text>
            <Text style={styles.macroValue}>{Math.round(carbs)}g</Text>
            <Text style={styles.macroGoal}>/{user.daily_carbs_goal}g</Text>
          </View>
          <View style={styles.macroItem}>
            <View style={[styles.macroIcon, { backgroundColor: '#FFD93D20' }]}>
              <Ionicons name="water" size={24} color="#FFD93D" />
            </View>
            <Text style={styles.macroLabel}>Fat</Text>
            <Text style={styles.macroValue}>{Math.round(fat)}g</Text>
            <Text style={styles.macroGoal}>/{user.daily_fat_goal}g</Text>
          </View>
        </View>
      </View>

      {/* Water Intake Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Water Intake</Text>
            <Text style={styles.waterAmount}>{waterGlasses * 250}ml / 2000ml</Text>
          </View>
          <TouchableOpacity style={styles.addWaterButton} onPress={addWater}>
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.waterGlasses}>
          {[...Array(8)].map((_, i) => (
            <Ionicons
              key={i}
              name="water"
              size={28}
              color={i < waterGlasses ? '#2196F3' : '#333'}
              style={styles.waterGlass}
            />
          ))}
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="camera" size={28} color="#4CAF50" />
            <Text style={styles.actionText}>Scan Food</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="sparkles" size={28} color="#FF9800" />
            <Text style={styles.actionText}>AI Coach</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="restaurant" size={28} color="#E91E63" />
            <Text style={styles.actionText}>Log Meal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="fitness" size={28} color="#9C27B0" />
            <Text style={styles.actionText}>Exercise</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Goal Card */}
      <View style={styles.card}>
        <View style={styles.goalBadge}>
          <Ionicons name="trophy" size={24} color="#FFD700" />
          <View style={styles.goalInfo}>
            <Text style={styles.goalBadgeTitle}>Your Goal</Text>
            <Text style={styles.goalBadgeText}>
              {user.goal.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  date: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalTitle: {
    fontSize: 16,
    color: '#888',
  },
  goalTarget: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#222',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#4CAF50',
  },
  card: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  waterAmount: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  addWaterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterGlasses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  waterGlass: {
    marginRight: 4,
  },
  macrosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  macroLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  macroGoal: {
    fontSize: 12,
    color: '#666',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    width: (width - 64) / 2,
    aspectRatio: 1.5,
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  goalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  goalInfo: {
    flex: 1,
  },
  goalBadgeTitle: {
    fontSize: 14,
    color: '#888',
  },
  goalBadgeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
});
