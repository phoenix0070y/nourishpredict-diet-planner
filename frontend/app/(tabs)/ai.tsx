import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useUserStore } from '@/store/userStore';
import api from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';

export default function AICoach() {
  const { user } = useUserStore();
  const [activeTab, setActiveTab] = useState<'recommendations' | 'plan'>('recommendations');
  const [mealType, setMealType] = useState('breakfast');
  const [recommendations, setRecommendations] = useState<any>(null);
  const [dietPlan, setDietPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [planDays, setPlanDays] = useState('7');

  const getMealRecommendations = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.post('/ai/meal-recommendations', {
        user_id: user.id,
        meal_type: mealType,
      });
      setRecommendations(response.data);
    } catch (error) {
      console.error('Failed to get recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateDietPlan = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.post('/ai/generate-diet-plan', {
        user_id: user.id,
        duration_days: parseInt(planDays),
      });
      setDietPlan(response.data);
    } catch (error) {
      console.error('Failed to generate diet plan:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="sparkles" size={40} color="#FF9800" />
        <Text style={styles.title}>AI Coach</Text>
        <Text style={styles.subtitle}>Get personalized meal recommendations</Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'recommendations' && styles.activeTab]}
          onPress={() => setActiveTab('recommendations')}
        >
          <Text style={[styles.tabText, activeTab === 'recommendations' && styles.activeTabText]}>
            Meal Ideas
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'plan' && styles.activeTab]}
          onPress={() => setActiveTab('plan')}
        >
          <Text style={[styles.tabText, activeTab === 'plan' && styles.activeTabText]}>
            Diet Plan
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'recommendations' ? (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Select Meal Type</Text>
              <View style={styles.mealTypes}>
                {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.mealTypeButton, mealType === type && styles.mealTypeActive]}
                    onPress={() => setMealType(type)}
                  >
                    <Text
                      style={[styles.mealTypeText, mealType === type && styles.mealTypeTextActive]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={styles.generateButton}
                onPress={getMealRecommendations}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={20} color="#fff" />
                    <Text style={styles.generateButtonText}>Get AI Recommendations</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {recommendations?.recommendations?.map((rec: any, index: number) => (
              <View key={index} style={styles.recCard}>
                <View style={styles.recHeader}>
                  <Text style={styles.recTitle}>{rec.meal_name}</Text>
                  <View style={styles.badge}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                  </View>
                </View>
                <Text style={styles.recDescription}>{rec.description}</Text>
                
                {rec.nutrition && (
                  <View style={styles.nutritionRow}>
                    <View style={styles.nutItem}>
                      <Text style={styles.nutValue}>{Math.round(rec.nutrition.calories)}</Text>
                      <Text style={styles.nutLabel}>kcal</Text>
                    </View>
                    <View style={styles.nutItem}>
                      <Text style={styles.nutValue}>{Math.round(rec.nutrition.protein)}g</Text>
                      <Text style={styles.nutLabel}>protein</Text>
                    </View>
                    <View style={styles.nutItem}>
                      <Text style={styles.nutValue}>{Math.round(rec.nutrition.carbs)}g</Text>
                      <Text style={styles.nutLabel}>carbs</Text>
                    </View>
                    <View style={styles.nutItem}>
                      <Text style={styles.nutValue}>{Math.round(rec.nutrition.fat)}g</Text>
                      <Text style={styles.nutLabel}>fat</Text>
                    </View>
                  </View>
                )}

                {rec.why_recommended && (
                  <View style={styles.whyBox}>
                    <Ionicons name="information-circle" size={16} color="#4CAF50" />
                    <Text style={styles.whyText}>{rec.why_recommended}</Text>
                  </View>
                )}

                {rec.ingredients && rec.ingredients.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Ingredients:</Text>
                    {rec.ingredients.map((ing: string, i: number) => (
                      <Text key={i} style={styles.listItem}>• {ing}</Text>
                    ))}
                  </View>
                )}

                {rec.instructions && rec.instructions.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Instructions:</Text>
                    {rec.instructions.map((inst: string, i: number) => (
                      <Text key={i} style={styles.listItem}>
                        {i + 1}. {inst}
                      </Text>
                    ))}
                  </View>
                )}

                {rec.prep_time_minutes && (
                  <View style={styles.timeRow}>
                    <Ionicons name="time-outline" size={16} color="#888" />
                    <Text style={styles.timeText}>Prep: {rec.prep_time_minutes} min</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Generate Personalized Diet Plan</Text>
              <Text style={styles.inputLabel}>Duration (days)</Text>
              <TextInput
                style={styles.input}
                value={planDays}
                onChangeText={setPlanDays}
                keyboardType="number-pad"
                placeholder="7"
                placeholderTextColor="#666"
              />
              <TouchableOpacity
                style={styles.generateButton}
                onPress={generateDietPlan}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="calendar" size={20} color="#fff" />
                    <Text style={styles.generateButtonText}>Generate Plan</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {dietPlan && (
              <View style={styles.planContainer}>
                <Text style={styles.planTitle}>{dietPlan.plan_name}</Text>
                <Text style={styles.planDescription}>{dietPlan.description}</Text>

                {dietPlan.days?.map((day: any, index: number) => (
                  <View key={index} style={styles.dayCard}>
                    <Text style={styles.dayTitle}>Day {day.day}</Text>
                    
                    {['breakfast', 'lunch', 'dinner'].map((meal) => {
                      const mealData = day[meal];
                      if (!mealData) return null;
                      return (
                        <View key={meal} style={styles.mealSection}>
                          <Text style={styles.mealLabel}>
                            {meal.charAt(0).toUpperCase() + meal.slice(1)}
                          </Text>
                          <Text style={styles.mealName}>{mealData.meal_name}</Text>
                          {mealData.nutrition && (
                            <Text style={styles.mealNutrition}>
                              {Math.round(mealData.nutrition.calories)} kcal | 
                              {Math.round(mealData.nutrition.protein)}g protein
                            </Text>
                          )}
                        </View>
                      );
                    })}

                    {day.daily_total && (
                      <View style={styles.dailyTotal}>
                        <Text style={styles.totalLabel}>Daily Total:</Text>
                        <Text style={styles.totalText}>
                          {Math.round(day.daily_total.calories)} kcal | 
                          {Math.round(day.daily_total.protein)}g protein |
                          {Math.round(day.daily_total.carbs)}g carbs |
                          {Math.round(day.daily_total.fat)}g fat
                        </Text>
                      </View>
                    )}
                  </View>
                ))}

                {dietPlan.tips && dietPlan.tips.length > 0 && (
                  <View style={styles.tipsCard}>
                    <Text style={styles.tipsTitle}>Tips for Success</Text>
                    {dietPlan.tips.map((tip: string, i: number) => (
                      <Text key={i} style={styles.tipItem}>• {tip}</Text>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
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
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#FF9800',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#888',
  },
  activeTabText: {
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  mealTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  mealTypeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
  },
  mealTypeActive: {
    backgroundColor: '#FF9800',
    borderColor: '#FF9800',
  },
  mealTypeText: {
    fontSize: 14,
    color: '#888',
  },
  mealTypeTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
  },
  generateButton: {
    backgroundColor: '#FF9800',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  recCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFD70020',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recDescription: {
    fontSize: 15,
    color: '#ccc',
    marginBottom: 16,
    lineHeight: 22,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#333',
    marginBottom: 16,
  },
  nutItem: {
    alignItems: 'center',
  },
  nutValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  nutLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  whyBox: {
    flexDirection: 'row',
    backgroundColor: '#0a2a0a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  whyText: {
    fontSize: 13,
    color: '#4CAF50',
    flex: 1,
    lineHeight: 20,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  listItem: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 6,
    lineHeight: 20,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 13,
    color: '#888',
  },
  planContainer: {
    marginBottom: 20,
  },
  planTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  planDescription: {
    fontSize: 16,
    color: '#ccc',
    marginBottom: 20,
    lineHeight: 24,
  },
  dayCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  dayTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 16,
  },
  mealSection: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  mealLabel: {
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  mealName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  mealNutrition: {
    fontSize: 13,
    color: '#888',
  },
  dailyTotal: {
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  totalText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  tipsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  tipItem: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 8,
    lineHeight: 20,
  },
});
