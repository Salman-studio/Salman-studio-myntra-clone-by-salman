// app/tracking.tsx
import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";

export default function TrackingScreen() {
  const { orderId } = useLocalSearchParams();
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Track Order #{orderId}</Text>
      {/* Add tracking UI here */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
});