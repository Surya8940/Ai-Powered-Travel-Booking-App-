import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { onAuthChange } from "../services/authService";

export default function RootLayout() {
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    // ✅ Timeout fallback — if Firebase hangs, go to login after 5s
    const timeout = setTimeout(() => {
      setLoading(false);
      setAuthed(false);
    }, 5000);

    const unsub = onAuthChange((user) => {
      clearTimeout(timeout);
      setAuthed(!!user);
      setLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    if (authed) {
      router.replace("/(tabs)");
    } else {
      router.replace("/login");
    }
  }, [loading, authed]);

  return (
    <>
      <StatusBar style="light" backgroundColor="#E84C0D" />
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#E84C0D" }}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="screens/itinerary-detail" />
          <Stack.Screen name="screens/flight-results" />
          <Stack.Screen name="screens/train-results" />
          <Stack.Screen name="screens/bus-results" />
          <Stack.Screen name="screens/cab-booking" />
          <Stack.Screen name="screens/hotel-results" />
          <Stack.Screen name="screens/about-app" />
          <Stack.Screen name="screens/coming-soon" />
          <Stack.Screen name="screens/booking-confirm" />
          <Stack.Screen name="screens/packing-list" />
        </Stack>
      )}
    </>
  );
}
