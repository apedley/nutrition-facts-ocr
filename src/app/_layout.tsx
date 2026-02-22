import { Icon, Label, NativeTabs } from 'expo-router/unstable-native-tabs';
export default function RootLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Label>Home</Label>
        <Icon sf="house.fill" drawable="custom_android_drawable" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="barcode">
        <Label>Barcode</Label>
        <Icon sf="barcode.viewfinder" drawable="custom_android_drawable" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
