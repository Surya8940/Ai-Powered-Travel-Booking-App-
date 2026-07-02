import React, { useEffect, useRef } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Animated, Linking, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

const { width } = Dimensions.get("window");
const PRIMARY = "#E84C0D";

const FEATURES = [
  { icon: "🤖", label: "AI Trip Planner",        desc: "Smart itinerary generation" },
  { icon: "✈️", label: "Flight Booking",          desc: "Best fares, instant confirm" },
  { icon: "🚂", label: "Train Booking",           desc: "All routes across India" },
  { icon: "🚌", label: "Bus Booking",             desc: "AC & Non-AC sleeper buses" },
  { icon: "🚗", label: "Cab Booking",             desc: "Auto, mini, sedan & SUV" },
  { icon: "🏨", label: "Hotel Booking",           desc: "Budget to luxury stays" },
  { icon: "🔥", label: "Firebase Sync",           desc: "Real-time cloud backup" },
  { icon: "🗺️", label: "Google Maps",             desc: "Navigate every activity" },
];

const STATS = [
  { num: "10+",  label: "Booking Types" },
  { num: "100+", label: "Destinations" },
  { num: "5.0",  label: "App Rating ⭐" },
  { num: "256",  label: "Bit Encrypted 🔒" },
];

export default function AboutAppScreen() {
  const fadeAnim   = useRef(new Animated.Value(0)).current;
  const slideAnim  = useRef(new Animated.Value(40)).current;
  const scaleAnim  = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6,   useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#fff"/>
        </TouchableOpacity>
        <Text style={s.headerTitle}>About App</Text>
        <View style={{ width: 40 }}/>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* ── Hero section ── */}
        <View style={s.hero}>
          <Animated.View style={[s.logoWrap, { transform: [{ scale: scaleAnim }] }]}>
            <Text style={s.logoEmoji}>✈️</Text>
          </Animated.View>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            <Text style={s.appName}>AI Travel App</Text>
            <Text style={s.appTagline}>Your Smart Travel Companion</Text>
            <View style={s.versionBadge}>
              <Text style={s.versionText}>Version 1.0.0</Text>
            </View>
          </Animated.View>
        </View>

        {/* ── Stats row ── */}
        <View style={s.statsRow}>
          {STATS.map((st, i) => (
            <View key={i} style={s.statCard}>
              <Text style={s.statNum}>{st.num}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Features ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>🚀 Features</Text>
          <View style={s.featuresGrid}>
            {FEATURES.map((f, i) => (
              <View key={i} style={s.featureCard}>
                <Text style={s.featureIcon}>{f.icon}</Text>
                <Text style={s.featureLabel}>{f.label}</Text>
                <Text style={s.featureDesc}>{f.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Tech stack ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>⚡ Built With</Text>
          <View style={s.techRow}>
            {["React Native","Expo Router","Zustand","Firebase","TypeScript","AsyncStorage"].map((t, i) => (
              <View key={i} style={s.techChip}>
                <Text style={s.techChipTxt}>{t}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Contact ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>📬 Contact Us</Text>
          <TouchableOpacity style={s.contactBtn}
            onPress={() => Linking.openURL("mailto:suryatech8940@gmail.com")}>
            <Ionicons name="mail-outline" size={18} color={PRIMARY}/>
            <Text style={s.contactBtnTxt}>suryatech8940@gmail.com</Text>
          </TouchableOpacity>
        </View>

        {/* ── Footer ── */}
        <View style={s.footer}>
          <Text style={s.footerEmoji}>❤️</Text>
          <Text style={s.footerText}>Made with love by Surya</Text>
          <Text style={s.footerCopy}>© 2026 AI Travel App · All rights reserved</Text>
          <Text style={s.footerCopy}>🔒 Secured · 🌍 Pan India · ⭐ 5.0 Rated</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: "#F2F2F7" },
  header:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: PRIMARY, paddingHorizontal: 16, paddingVertical: 14 },
  backBtn:      { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  headerTitle:  { color: "#fff", fontSize: 17, fontWeight: "800" },

  hero:         { alignItems: "center", backgroundColor: PRIMARY, paddingTop: 10, paddingBottom: 36 },
  logoWrap:     { width: 90, height: 90, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 16, borderWidth: 2, borderColor: "rgba(255,255,255,0.3)" },
  logoEmoji:    { fontSize: 44 },
  appName:      { color: "#fff", fontSize: 26, fontWeight: "900", textAlign: "center" },
  appTagline:   { color: "rgba(255,255,255,0.8)", fontSize: 14, textAlign: "center", marginTop: 4, marginBottom: 12 },
  versionBadge: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, alignSelf: "center" },
  versionText:  { color: "#fff", fontSize: 13, fontWeight: "700" },

  statsRow:     { flexDirection: "row", marginHorizontal: 16, marginTop: -18, gap: 10 },
  statCard:     { flex: 1, backgroundColor: "#fff", borderRadius: 14, padding: 12, alignItems: "center", shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  statNum:      { fontSize: 18, fontWeight: "900", color: PRIMARY },
  statLabel:    { fontSize: 9, color: "#888", fontWeight: "600", textAlign: "center", marginTop: 2 },

  section:      { marginHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#1C1C1E", marginBottom: 12 },

  featuresGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  featureCard:  { width: (width - 52) / 2, backgroundColor: "#fff", borderRadius: 14, padding: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  featureIcon:  { fontSize: 26, marginBottom: 8 },
  featureLabel: { fontSize: 13, fontWeight: "700", color: "#1C1C1E", marginBottom: 3 },
  featureDesc:  { fontSize: 11, color: "#888", lineHeight: 15 },

  techRow:      { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  techChip:     { backgroundColor: PRIMARY + "15", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: PRIMARY + "30" },
  techChipTxt:  { fontSize: 12, fontWeight: "700", color: PRIMARY },

  contactBtn:   { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "#E5E5EA", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  contactBtnTxt:{ fontSize: 14, color: PRIMARY, fontWeight: "600" },

  footer:       { alignItems: "center", paddingVertical: 28, gap: 6 },
  footerEmoji:  { fontSize: 32 },
  footerText:   { fontSize: 15, fontWeight: "700", color: "#1C1C1E" },
  footerCopy:   { fontSize: 11, color: "#8E8E93", textAlign: "center" },
});