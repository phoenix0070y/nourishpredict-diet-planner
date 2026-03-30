import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useUserStore } from '@/store/userStore';
import api from '@/utils/api';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function Progress() {
  const { user } = useUserStore();
  const [progressData, setProgressData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProgressData();
  }, []);

  const loadProgressData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.get(`/progress/${user.id}?days=30`);
      setProgressData(response.data);
    } catch (error) {
      console.error('Failed to load progress:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  const weightData =
    progressData?.weight_progress?.map((item: any) => ({
      value: item.weight,
      label: new Date(item.date).getDate().toString(),
    })) || [];

  const calorieData =
    progressData?.calorie_progress?.map((item: any) => ({
      value: item.calories,
      label: new Date(item.date).getDate().toString(),
      frontColor: item.calories > (user?.daily_calorie_goal || 2000) ? '#FF5722' : '#4CAF50',
    })) || [];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Progress Tracking</Text>
        <Text style={styles.subtitle}>Track your journey over time</Text>
      </View>

      {/* Weight Progress Chart */}
      {weightData.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="analytics" size={24} color="#2196F3" />
            <Text style={styles.cardTitle}>Weight Progress</Text>
          </View>
          <View style={styles.chartContainer}>
            <LineChart
              data={weightData}
              width={width - 80}
              height={200}
              color="#2196F3"
              thickness={3}
              dataPointsColor="#2196F3"
              startFillColor="#2196F3"
              endFillColor="#2196F340"
              startOpacity={0.8}
              endOpacity={0.3}
              areaChart
              curved
              yAxisColor="#333"
              xAxisColor="#333"
              yAxisTextStyle={{ color: '#888' }}
              xAxisLabelTextStyle={{ color: '#888', fontSize: 10 }}
              hideRules
            />
          </View>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Starting</Text>
              <Text style={styles.statValue}>{weightData[0]?.value}kg</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Current</Text>
              <Text style={styles.statValue}>
                {weightData[weightData.length - 1]?.value}kg
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Change</Text>
              <Text
                style={[
                  styles.statValue,
                  {
                    color:
                      weightData[weightData.length - 1]?.value - weightData[0]?.value > 0
                        ? '#FF5722'
                        : '#4CAF50',
                  },
                ]}
              >
                {(weightData[weightData.length - 1]?.value - weightData[0]?.value).toFixed(1)}kg
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.noDataText}>No weight data yet</Text>
          <Text style={styles.noDataSubtext}>Start logging your weight to see progress</Text>
        </View>
      )}

      {/* Calorie Tracking Chart */}
      {calorieData.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="flame" size={24} color="#FF9800" />
            <Text style={styles.cardTitle}>Daily Calories</Text>
          </View>
          <View style={styles.chartContainer}>
            <BarChart
              data={calorieData}
              width={width - 80}
              height={200}
              barWidth={20}
              noOfSections={4}
              yAxisColor="#333"
              xAxisColor="#333"
              yAxisTextStyle={{ color: '#888' }}
              xAxisLabelTextStyle={{ color: '#888', fontSize: 10 }}
              hideRules
              showGradient
            />
          </View>
          <View style={styles.goalLine}>
            <View style={styles.goalIndicator} />
            <Text style={styles.goalText}>Daily Goal: {user?.daily_calorie_goal} kcal</Text>
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.noDataText}>No calorie data yet</Text>
          <Text style={styles.noDataSubtext}>Start logging meals to see your intake</Text>
        </View>
      )}

      {/* Macros Summary */}
      {progressData?.macro_progress && progressData.macro_progress.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="nutrition" size={24} color="#4CAF50" />
            <Text style={styles.cardTitle}>Average Macros (Last 7 Days)</Text>
          </View>
          <View style={styles.macrosContainer}>
            {(() => {
              const lastWeek = progressData.macro_progress.slice(-7);
              const avgProtein =
                lastWeek.reduce((sum: number, day: any) => sum + day.protein, 0) / lastWeek.length;
              const avgCarbs =
                lastWeek.reduce((sum: number, day: any) => sum + day.carbs, 0) / lastWeek.length;
              const avgFat =
                lastWeek.reduce((sum: number, day: any) => sum + day.fat, 0) / lastWeek.length;

              return (
                <>
                  <View style={styles.macroBar}>
                    <View style={styles.macroInfo}>
                      <View style={[styles.macroColor, { backgroundColor: '#FF6B6B' }]} />
                      <Text style={styles.macroLabel}>Protein</Text>
                    </View>
                    <View style={styles.macroProgress}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            width: `${Math.min((avgProtein / (user?.daily_protein_goal || 100)) * 100, 100)}%`,
                            backgroundColor: '#FF6B6B',
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroValue}>{Math.round(avgProtein)}g</Text>
                  </View>

                  <View style={styles.macroBar}>
                    <View style={styles.macroInfo}>
                      <View style={[styles.macroColor, { backgroundColor: '#4ECDC4' }]} />
                      <Text style={styles.macroLabel}>Carbs</Text>
                    </View>
                    <View style={styles.macroProgress}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            width: `${Math.min((avgCarbs / (user?.daily_carbs_goal || 200)) * 100, 100)}%`,
                            backgroundColor: '#4ECDC4',
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroValue}>{Math.round(avgCarbs)}g</Text>
                  </View>

                  <View style={styles.macroBar}>
                    <View style={styles.macroInfo}>
                      <View style={[styles.macroColor, { backgroundColor: '#FFD93D' }]} />
                      <Text style={styles.macroLabel}>Fat</Text>
                    </View>
                    <View style={styles.macroProgress}>
                      <View
                        style={[
                          styles.macroFill,
                          {
                            width: `${Math.min((avgFat / (user?.daily_fat_goal || 70)) * 100, 100)}%`,
                            backgroundColor: '#FFD93D',
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.macroValue}>{Math.round(avgFat)}g</Text>
                  </View>
                </>
              );
            })()}
          </View>
        </View>
      )}

      {/* Achievements */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="trophy" size={24} color="#FFD700" />
          <Text style={styles.cardTitle}>Achievements</Text>
        </View>
        <View style={styles.achievements}>
          <View style={styles.achievement}>
            <Ionicons name="checkmark-circle" size={32} color="#4CAF50" />
            <Text style={styles.achievementText}>First Week Complete!</Text>
          </View>
          <View style={[styles.achievement, styles.achievementLocked]}>
            <Ionicons name="lock-closed" size={32} color="#666" />
            <Text style={styles.achievementTextLocked}>30 Days Streak</Text>
          </View>
          <View style={[styles.achievement, styles.achievementLocked]}>
            <Ionicons name="lock-closed" size={32} color="#666" />
            <Text style={styles.achievementTextLocked}>Goal Weight Reached</Text>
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
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
  },
  card: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  goalLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  goalIndicator: {
    width: 20,
    height: 3,
    backgroundColor: '#4CAF50',
  },
  goalText: {
    fontSize: 14,
    color: '#888',
  },
  noDataText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  macrosContainer: {
    gap: 20,
  },
  macroBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  macroInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 80,
  },
  macroColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  macroLabel: {
    fontSize: 14,
    color: '#fff',
  },
  macroProgress: {
    flex: 1,
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: 4,
  },
  macroValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    width: 50,
    textAlign: 'right',
  },
  achievements: {
    gap: 12,
  },
  achievement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    backgroundColor: '#0a2a0a',
    borderRadius: 12,
  },
  achievementLocked: {
    backgroundColor: '#0a0a0a',
  },
  achievementText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  achievementTextLocked: {
    fontSize: 16,
    color: '#666',
  },
});
