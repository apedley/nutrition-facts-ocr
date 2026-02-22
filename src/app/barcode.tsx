import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import BarcodeScreen from "../screens/BarcodeScreen";

export default function Barcode() {
  return (

    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }}>
        <BarcodeScreen />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}