import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useUserStore } from '@/store/userStore';
import api from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';

export default function Scan() {
  const { user } = useUserStore();
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Camera and photo library access are needed to scan food items.'
      );
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(result.assets[0].uri);
      analyzeFood(result.assets[0].base64);
    }
  };

  const pickImage = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setImage(result.assets[0].uri);
      analyzeFood(result.assets[0].base64);
    }
  };

  const analyzeFood = async (base64Image: string) => {
    if (!user) return;
    
    setLoading(true);
    setResults(null);
    
    try {
      const response = await api.post('/ai/recognize-food', {
        image_base64: base64Image,
        user_id: user.id,
      });
      
      setResults(response.data);
    } catch (error) {
      console.error('Food recognition error:', error);
      Alert.alert('Error', 'Failed to analyze food. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetScan = () => {
    setImage(null);
    setResults(null);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Scan Food</Text>
        <Text style={styles.subtitle}>Take a photo or upload to identify and track nutrition</Text>
      </View>

      {!image ? (
        <View style={styles.uploadContainer}>
          <View style={styles.uploadBox}>
            <Ionicons name="camera-outline" size={64} color="#4CAF50" />
            <Text style={styles.uploadText}>Take or upload a food photo</Text>
            <Text style={styles.uploadSubtext}>AI will identify and calculate nutrition</Text>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.primaryButton} onPress={takePhoto}>
              <Ionicons name="camera" size={24} color="#fff" />
              <Text style={styles.buttonText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryButton} onPress={pickImage}>
              <Ionicons name="images" size={24} color="#4CAF50" />
              <Text style={styles.secondaryButtonText}>Choose from Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.resultContainer}>
          <View style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.foodImage} />
            <TouchableOpacity style={styles.resetButton} onPress={resetScan}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#4CAF50" />
              <Text style={styles.loadingText}>Analyzing food with AI...</Text>
            </View>
          ) : results ? (
            <View style={styles.resultsContainer}>
              <Text style={styles.resultsTitle}>Recognition Results</Text>
              
              {results.overall_description && (
                <View style={styles.descriptionCard}>
                  <Text style={styles.descriptionText}>{results.overall_description}</Text>
                </View>
              )}

              {results.foods && results.foods.length > 0 ? (
                results.foods.map((food: any, index: number) => (
                  <View key={index} style={styles.foodCard}>
                    <View style={styles.foodHeader}>
                      <Text style={styles.foodName}>{food.name}</Text>
                      {food.confidence && (
                        <View
                          style={[
                            styles.confidenceBadge,
                            {
                              backgroundColor:
                                food.confidence === 'high'
                                  ? '#4CAF5020'
                                  : food.confidence === 'medium'
                                  ? '#FF980020'
                                  : '#FF572220',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.confidenceText,
                              {
                                color:
                                  food.confidence === 'high'
                                    ? '#4CAF50'
                                    : food.confidence === 'medium'
                                    ? '#FF9800'
                                    : '#FF5722',
                              },
                            ]}
                          >
                            {food.confidence}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.servingSize}>Serving: {food.serving_size}</Text>

                    {food.nutrition && (
                      <View style={styles.nutritionGrid}>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {Math.round(food.nutrition.calories)}
                          </Text>
                          <Text style={styles.nutritionLabel}>kcal</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {Math.round(food.nutrition.protein)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>Protein</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {Math.round(food.nutrition.carbs)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>Carbs</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {Math.round(food.nutrition.fat)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>Fat</Text>
                        </View>
                      </View>
                    )}

                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => {
                        Alert.alert('Success', 'Food logged to your diary!');
                        resetScan();
                      }}
                    >
                      <Text style={styles.addButtonText}>Add to Diary</Text>
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View style={styles.noResults}>
                  <Ionicons name="alert-circle-outline" size={48} color="#666" />
                  <Text style={styles.noResultsText}>No food items detected</Text>
                  <Text style={styles.noResultsSubtext}>Try taking a clearer photo</Text>
                </View>
              )}

              <TouchableOpacity style={styles.scanAgainButton} onPress={resetScan}>
                <Ionicons name="camera" size={20} color="#4CAF50" />
                <Text style={styles.scanAgainText}>Scan Another</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      )}

      <View style={styles.tipCard}>
        <Ionicons name="bulb-outline" size={24} color="#FFD700" />
        <View style={styles.tipContent}>
          <Text style={styles.tipTitle}>Tips for best results</Text>
          <Text style={styles.tipText}>• Good lighting helps identification</Text>
          <Text style={styles.tipText}>• Capture food from above</Text>
          <Text style={styles.tipText}>• Include the entire dish in frame</Text>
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
  uploadContainer: {
    paddingHorizontal: 20,
  },
  uploadBox: {
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginBottom: 24,
  },
  uploadText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
  },
  uploadSubtext: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
  },
  buttonContainer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  secondaryButton: {
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  secondaryButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  resultContainer: {
    paddingHorizontal: 20,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 24,
  },
  foodImage: {
    width: '100%',
    height: 300,
    borderRadius: 16,
  },
  resetButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#888',
    marginTop: 16,
  },
  resultsContainer: {
    marginBottom: 24,
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  descriptionCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 15,
    color: '#ccc',
    lineHeight: 22,
  },
  foodCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  foodName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  confidenceBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  servingSize: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  nutritionLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  noResults: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noResultsText: {
    fontSize: 18,
    color: '#888',
    marginTop: 16,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  scanAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  scanAgainText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  tipCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    margin: 20,
    flexDirection: 'row',
    gap: 16,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
});
