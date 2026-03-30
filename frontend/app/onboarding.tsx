import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useUserStore } from '@/store/userStore';
import api from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';

export default function Onboarding() {
  const router = useRouter();
  const { setUser } = useUserStore();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    age: '',
    gender: 'male',
    height_cm: '',
    weight_kg: '',
    target_weight_kg: '',
    goal: 'maintain',
    activity_level: 'moderate',
    dietary_preferences: [] as string[],
    allergies: [] as string[],
  });

  const goals = [
    { value: 'weight_loss', label: 'Lose Weight', icon: 'trending-down' },
    { value: 'weight_gain', label: 'Gain Weight', icon: 'trending-up' },
    { value: 'maintain', label: 'Maintain', icon: 'remove' },
    { value: 'muscle_gain', label: 'Build Muscle', icon: 'barbell' },
  ];

  const activityLevels = [
    { value: 'sedentary', label: 'Sedentary' },
    { value: 'light', label: 'Light' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'active', label: 'Active' },
    { value: 'very_active', label: 'Very Active' },
  ];

  const dietaryOptions = ['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo'];

  const toggleDietaryPreference = (pref: string) => {
    setFormData(prev => ({
      ...prev,
      dietary_preferences: prev.dietary_preferences.includes(pref)
        ? prev.dietary_preferences.filter(p => p !== pref)
        : [...prev.dietary_preferences, pref],
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await api.post('/users', {
        name: formData.name,
        email: formData.email,
        age: parseInt(formData.age),
        gender: formData.gender,
        height_cm: parseFloat(formData.height_cm),
        weight_kg: parseFloat(formData.weight_kg),
        target_weight_kg: formData.target_weight_kg ? parseFloat(formData.target_weight_kg) : null,
        goal: formData.goal,
        activity_level: formData.activity_level,
        dietary_preferences: formData.dietary_preferences,
        allergies: formData.allergies,
      });

      setUser(response.data);
      router.replace('/(tabs)/home');
    } catch (error) {
      Alert.alert('Error', 'Failed to create profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Let's get to know you</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Full Name"
        placeholderTextColor="#666"
        value={formData.name}
        onChangeText={(text) => setFormData({ ...formData, name: text })}
      />
      
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#666"
        keyboardType="email-address"
        value={formData.email}
        onChangeText={(text) => setFormData({ ...formData, email: text })}
      />
      
      <TextInput
        style={styles.input}
        placeholder="Age"
        placeholderTextColor="#666"
        keyboardType="number-pad"
        value={formData.age}
        onChangeText={(text) => setFormData({ ...formData, age: text })}
      />
      
      <Text style={styles.label}>Gender</Text>
      <View style={styles.optionRow}>
        <TouchableOpacity
          style={[
            styles.optionButton,
            formData.gender === 'male' && styles.optionButtonActive,
          ]}
          onPress={() => setFormData({ ...formData, gender: 'male' })}
        >
          <Ionicons
            name="male"
            size={24}
            color={formData.gender === 'male' ? '#fff' : '#4CAF50'}
          />
          <Text
            style={[
              styles.optionText,
              formData.gender === 'male' && styles.optionTextActive,
            ]}
          >
            Male
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.optionButton,
            formData.gender === 'female' && styles.optionButtonActive,
          ]}
          onPress={() => setFormData({ ...formData, gender: 'female' })}
        >
          <Ionicons
            name="female"
            size={24}
            color={formData.gender === 'female' ? '#fff' : '#4CAF50'}
          />
          <Text
            style={[
              styles.optionText,
              formData.gender === 'female' && styles.optionTextActive,
            ]}
          >
            Female
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Your Measurements</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Height (cm)"
        placeholderTextColor="#666"
        keyboardType="decimal-pad"
        value={formData.height_cm}
        onChangeText={(text) => setFormData({ ...formData, height_cm: text })}
      />
      
      <TextInput
        style={styles.input}
        placeholder="Current Weight (kg)"
        placeholderTextColor="#666"
        keyboardType="decimal-pad"
        value={formData.weight_kg}
        onChangeText={(text) => setFormData({ ...formData, weight_kg: text })}
      />
      
      <TextInput
        style={styles.input}
        placeholder="Target Weight (kg) - Optional"
        placeholderTextColor="#666"
        keyboardType="decimal-pad"
        value={formData.target_weight_kg}
        onChangeText={(text) => setFormData({ ...formData, target_weight_kg: text })}
      />
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>What's your goal?</Text>
      
      <View style={styles.goalsGrid}>
        {goals.map((goal) => (
          <TouchableOpacity
            key={goal.value}
            style={[
              styles.goalCard,
              formData.goal === goal.value && styles.goalCardActive,
            ]}
            onPress={() => setFormData({ ...formData, goal: goal.value })}
          >
            <Ionicons
              name={goal.icon as any}
              size={32}
              color={formData.goal === goal.value ? '#fff' : '#4CAF50'}
            />
            <Text
              style={[
                styles.goalText,
                formData.goal === goal.value && styles.goalTextActive,
              ]}
            >
              {goal.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <Text style={styles.label}>Activity Level</Text>
      {activityLevels.map((level) => (
        <TouchableOpacity
          key={level.value}
          style={[
            styles.radioOption,
            formData.activity_level === level.value && styles.radioOptionActive,
          ]}
          onPress={() => setFormData({ ...formData, activity_level: level.value })}
        >
          <View style={styles.radio}>
            {formData.activity_level === level.value && <View style={styles.radioInner} />}
          </View>
          <Text
            style={[
              styles.radioText,
              formData.activity_level === level.value && styles.radioTextActive,
            ]}
          >
            {level.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Dietary Preferences</Text>
      <Text style={styles.subtitle}>Select all that apply</Text>
      
      <View style={styles.chipsContainer}>
        {dietaryOptions.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.chip,
              formData.dietary_preferences.includes(option) && styles.chipActive,
            ]}
            onPress={() => toggleDietaryPreference(option)}
          >
            <Text
              style={[
                styles.chipText,
                formData.dietary_preferences.includes(option) && styles.chipTextActive,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Any food allergies? (comma separated)"
        placeholderTextColor="#666"
        multiline
        numberOfLines={3}
        value={formData.allergies.join(', ')}
        onChangeText={(text) =>
          setFormData({
            ...formData,
            allergies: text.split(',').map(a => a.trim()).filter(a => a),
          })
        }
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setStep(step - 1)}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          <Text style={styles.headerText}>Step {step} of 4</Text>
        </View>
        
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(step / 4) * 100}%` }]} />
        </View>

        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}

        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => {
            if (step < 4) {
              setStep(step + 1);
            } else {
              handleSubmit();
            }
          }}
          disabled={loading}
        >
          <Text style={styles.continueButtonText}>
            {loading ? 'Creating Profile...' : step === 4 ? 'Complete' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 20,
  },
  backButton: {
    marginRight: 16,
  },
  headerText: {
    fontSize: 16,
    color: '#888',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#222',
    borderRadius: 2,
    marginBottom: 32,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
    marginTop: 8,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  optionButtonActive: {
    backgroundColor: '#4CAF50',
  },
  optionText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  optionTextActive: {
    color: '#fff',
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  goalCard: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  goalCardActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  goalText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  goalTextActive: {
    color: '#fff',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  radioOptionActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#1a2a1a',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
  },
  radioText: {
    fontSize: 16,
    color: '#888',
  },
  radioTextActive: {
    color: '#fff',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  chip: {
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  chipActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  chipText: {
    fontSize: 14,
    color: '#888',
  },
  chipTextActive: {
    color: '#fff',
  },
  continueButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
});
