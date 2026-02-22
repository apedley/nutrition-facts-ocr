import * as FileSystem from 'expo-file-system/legacy';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  MediaTypeOptions,
  PermissionStatus,
  requestCameraPermissionsAsync,
  requestMediaLibraryPermissionsAsync
} from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
const API_KEY = 'GETYOUROWN';

interface NutritionResult {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: 'low' | 'medium' | 'high';
}

function HomeScreen() {
  const [result, setResult] = useState<string[]>([]);
  const [nutritionResult, setNutritionResult] = useState<NutritionResult | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string>();
  const [cameraPermission, setCameraPermission] = useState<PermissionStatus | null>(null);
  const [galleryPermission, setGalleryPermission] = useState<PermissionStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const getPermissions = async () => {
      const cameraPermissionResult = await requestCameraPermissionsAsync();
      setCameraPermission(cameraPermissionResult.status);

      const galleryPermissionResult = await requestMediaLibraryPermissionsAsync();
      setGalleryPermission(galleryPermissionResult.status);
    };

    getPermissions();
  }, []);
  // const processImage = async (path?: string) => {
  //   if (!path) return;

  //   setImageUri(path);
  //   setIsLoading(true);
  //   setResult([]);

  //   if (isSupported) {
  //     try {
  //       const extractedTexts = await extractTextFromImage(path);
  //       setResult(extractedTexts);
  //     } catch (error) {
  //       if (error instanceof Error) Alert.alert('Text Extraction Error', error.message);
  //     } finally {
  //       setIsLoading(false);
  //     }
  //   } else {
  //     setIsLoading(false);
  //     Alert.alert('Not Supported', 'Text extraction is not supported on this device');
  //   }
  // };

  async function sendImageToGemini(imageUri: string, prompt: string) {
    // Convert image to base64
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: 'image/jpeg', // or image/png
                    data: base64,
                  },
                },
                { text: "Analyze this nutrition label image and extract nutritional information." },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'object',
              properties: {
                foodName: { type: 'string' },
                calories: { type: 'number' },
                protein: { type: 'number', description: 'grams' },
                carbs: { type: 'number', description: 'grams' },
                fat: { type: 'number', description: 'grams' },
                confidence: {
                  type: 'string',
                  enum: ['low', 'medium', 'high'],
                },
              },
              required: ['foodName', 'calories', 'protein', 'carbs', 'fat', 'confidence'],
            },
          },

        }),
      }
    );

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }

  const pickAndAnalyze = async () => {
    const result = await launchImageLibraryAsync({
      mediaTypes: MediaTypeOptions.Images,
      quality: 0.7, // compress to keep payload smaller
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setIsLoading(true);
      setNutritionResult(null);
      try {
        const answer = await sendImageToGemini(result.assets[0].uri, 'Get the nutrition facts from this label.');
        console.log('Gemini response:', answer);
        const parsed = JSON.parse(answer);
        console.log('Parsed nutrition:', parsed);
        setNutritionResult(parsed);
      } catch (error) {
        if (error instanceof Error) Alert.alert('Gemini Error', error.message);
      } finally {
        setIsLoading(false);
      }
    }
  };
  // const handleImagePick = async () => {
  //   try {
  //     if (galleryPermission !== PermissionStatus.GRANTED) {
  //       Alert.alert(
  //         'Permission Required',
  //         'Please grant access to your photo library to use this feature',
  //       );
  //       const { status } = await requestMediaLibraryPermissionsAsync();
  //       setGalleryPermission(status);
  //       if (status !== PermissionStatus.GRANTED) return;
  //     }

  //     const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });

  //     if (!result.canceled) {
  //       const path = result.assets?.at(0)?.uri;
  //       await processImage(path);
  //     }
  //   } catch (error) {
  //     if (error instanceof Error) Alert.alert('Image Pick Error', error.message);
  //   }
  // };
  const handleCameraCapture = async () => {
    try {
      if (cameraPermission !== PermissionStatus.GRANTED) {
        Alert.alert(
          'Permission Required',
          'Please grant access to your camera to use this feature',
        );
        const { status } = await requestCameraPermissionsAsync();
        setCameraPermission(status);
        if (status !== PermissionStatus.GRANTED) return;
      }

      const result = await launchCameraAsync({ mediaTypes: ['images'] });

      if (!result.canceled) {
        const uri = result.assets[0].uri;
        setImageUri(uri);
        setIsLoading(true);
        setNutritionResult(null);
        try {
          const answer = await sendImageToGemini(uri, 'Get the nutrition facts from this label.');
          console.log('Gemini response:', answer);
          const parsed = JSON.parse(answer);
          console.log('Parsed nutrition:', parsed);
          setNutritionResult(parsed);
        } catch (error) {
          if (error instanceof Error) Alert.alert('Gemini Error', error.message);
        } finally {
          setIsLoading(false);
        }
      }
    } catch (error) {
      if (error instanceof Error) Alert.alert('Camera Error', error.message);
    }
  };
  const handleLogResults = () => {
    console.log('Extracted Texts:', result);
  };

  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', width: '100%' }}>
        <Pressable onPress={pickAndAnalyze} style={styles.button}>
          <Text style={styles.buttonText}>Pick image</Text>
        </Pressable>
        <Pressable onPress={handleCameraCapture} style={styles.button}>
          <Text style={styles.buttonText}>Capture image</Text>
        </Pressable>
        <Pressable onPress={handleLogResults} style={styles.button}>
          <Text style={styles.buttonText}>Log Results</Text>
        </Pressable>
      </View>
      {image && <Image source={{ uri: image }} style={styles.image} />}
      <View style={styles.previewContainer}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <Text style={styles.placeholderText}>No image selected</Text>
        )}
      </View>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Analyzing nutrition label...</Text>
          </View>
        ) : nutritionResult ? (
          <View style={styles.nutritionContainer}>
            <Text style={styles.foodName}>{nutritionResult.foodName}</Text>
            <View style={styles.confidenceBadge}>
              <Text style={styles.confidenceText}>Confidence: {nutritionResult.confidence}</Text>
            </View>
            <View style={styles.macroRow}>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{nutritionResult.calories}</Text>
                <Text style={styles.macroLabel}>Calories</Text>
              </View>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{nutritionResult.protein}g</Text>
                <Text style={styles.macroLabel}>Protein</Text>
              </View>
            </View>
            <View style={styles.macroRow}>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{nutritionResult.carbs}g</Text>
                <Text style={styles.macroLabel}>Carbs</Text>
              </View>
              <View style={styles.macroCard}>
                <Text style={styles.macroValue}>{nutritionResult.fat}g</Text>
                <Text style={styles.macroLabel}>Fat</Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.placeholderText}>Pick an image to analyze</Text>
        )}
      </ScrollView>
    </View>
  )
  // const pickImage = async () => {
  //   const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
  //   if (permissionResult.granted === false) {
  //     Alert.alert("Permission to access camera roll is required!");
  //     return;
  //   }
  //   let result = await ImagePicker.launchImageLibraryAsync({
  //     mediaTypes: 'images',
  //     allowsEditing: true,
  //     aspect: [4, 3],
  //     quality: 1,
  //   });
  //   console.log(result);

  //   if (!result.canceled) {
  //     setImage(result.assets[0].uri);
  //   }
  // }

  // return (
  //   <SafeAreaView style={styles.container}>
  //     <Text>Home Screen</Text>
  //     <Button title="Pick image" onPress={pickImage} />
  //     {image && <Image source={{ uri: image }} style={styles.image} />}
  //   </SafeAreaView>
  // );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  image: {
    width: 200,
    height: 200,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    marginTop: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  placeholderText: {
    color: '#888888',
    fontStyle: 'italic',
  },
  previewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  previewImage: {
    width: 100,
    height: 100,
    resizeMode: 'contain',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 8,
    color: '#666',
  },
  nutritionContainer: {
    gap: 12,
  },
  foodName: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confidenceBadge: {
    alignSelf: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '600',
  },
  macroRow: {
    flexDirection: 'row',
    gap: 12,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  macroLabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  }
});

export default HomeScreen;