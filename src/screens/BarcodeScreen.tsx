import { useIsFocused } from "@react-navigation/native";
import { useCallback, useRef } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Camera, Code, useCameraDevice, useCodeScanner } from "react-native-vision-camera";
import { useAppState } from "../hooks/useAppState";

export default function BarcodeScreen() {
  const device = useCameraDevice('back')
  const isFocused = useIsFocused()
  const appState = useAppState();
  const isActive = device != null && isFocused && appState === 'active';

  const isAlertVisible = useRef(false);
  const onCodeScanned = useCallback((codes: Code[]) => {
    const value = codes[0]?.value
    if (value == null || isAlertVisible.current) return
    isAlertVisible.current = true;
    Alert.alert("Barcode Detected", value, [
      { text: "OK", onPress: () => { isAlertVisible.current = false; } },
    ]);
  }, []);
  const codeScanner = useCodeScanner({
    codeTypes: ['ean-13'],
    onCodeScanned: onCodeScanned,
  });

  return (
    <View style={{ flex: 1 }}>
      <Text>Barcode Screen</Text>
      {device != null && (
        <Camera 
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          codeScanner={codeScanner}
          enableZoomGesture={true} />
      )}
    </View>
  );
}