import React, { useState, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput,
  Animated, Dimensions, ScrollView, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "../constants/colors";

const { width } = Dimensions.get("window");

const TRAVEL_STYLES = [
  { id: "adventure", label: "Adventure", emoji: "🧗", desc: "Trekking, sports, thrill" },
  { id: "relaxation", label: "Relaxation", emoji: "🧘", desc: "Beaches, spa, slow travel" },
  { id: "culture", label: "Culture", emoji: "🏛️", desc: "Heritage, art, history" },
  { id: "food", label: "Food Tour", emoji: "🍜", desc: "Street food, local cuisine" },
  { id: "luxury", label: "Luxury", emoji: "💎", desc: "5-star, fine dining, resorts" },
  { id: "budget", label: "Budget", emoji: "🎒", desc: "Backpacking, hostels, local" },
];

const HOME_CITIES = [
  "Bengaluru", "Mumbai", "Delhi", "Chennai", "Hyderabad",
  "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Other",
];

const SLIDES = [
  {
    id: "welcome",
    title: "Welcome to\nAI Travel",
    subtitle: "Your smart travel companion.\nPlan trips in seconds with AI.",
    emoji: "✈️",
    bg: "#E84C0D",
  },
  {
    id: "name",
    title: "What's your\nname?",
    subtitle: "So we can personalise\nyour experience.",
    emoji: "👋",
    bg: "#1C1C1E",
  },
  {
    id: "city",
    title: "Where are\nyou based?",
    subtitle: "We'll show you the best\ndeals from your city.",
    emoji: "🏙️",
    bg: "#185FA5",
  },
  {
    id: "style",
    title: "How do you\nlike to travel?",
    subtitle: "Pick your vibe — we'll\ntailor everything for you.",
    emoji: "🗺️",
    bg: "#0F6E56",
  },
  {
    id: "ready",
    title: "You're all\nset!",
    subtitle: "Let's plan your first\namazing trip together.",
    emoji: "🎉",
    bg: "#E84C0D",
  },
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [name, setName] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const nameInputRef = useRef<TextInput>(null);

  const animateToNext = (next: number) => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 180, useNativeDriver: true }),
    ]).start(() => {
      setCurrentSlide(next);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 260, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start();
    });
  };

  const handleNext = () => {
    const next = currentSlide + 1;
    if (next < SLIDES.length) animateToNext(next);
  };

  const handleBack = () => {
    if (currentSlide > 0) animateToNext(currentSlide - 1);
  };

  const handleFinish = async () => {
    await AsyncStorage.setItem("user_profile", JSON.stringify({
      name: name.trim() || "Traveller",
      city: selectedCity || "Bengaluru",
      styles: selectedStyles,
      onboarded: true,
      joinedAt: new Date().toISOString(),
    }));
    await AsyncStorage.setItem("onboarded", "true");
    router.replace("/(tabs)");
  };

  const toggleStyle = (id: string) => {
    setSelectedStyles(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const canProceed = () => {
    if (currentSlide === 1) return name.trim().length > 0;
    if (currentSlide === 2) return selectedCity.length > 0;
    if (currentSlide === 3) return selectedStyles.length > 0;
    return true;
  };

  const slide = SLIDES[currentSlide];
  const isLast = currentSlide === SLIDES.length - 1;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: slide.bg }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>

        {/* Top nav */}
        <View style={styles.topNav}>
          {currentSlide > 0 && currentSlide < SLIDES.length - 1 ? (
            <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={20} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          ) : <View style={{ width: 36 }} />}

          {/* Dots */}
          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <View key={i} style={[styles.dot, i === currentSlide && styles.dotActive]} />
            ))}
          </View>

          {currentSlide < SLIDES.length - 1 && currentSlide > 0 ? (
            <TouchableOpacity onPress={handleFinish} style={styles.skipBtn}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : <View style={{ width: 36 }} />}
        </View>

        {/* Slide content */}
        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>

          {/* Welcome slide */}
          {slide.id === "welcome" && (
            <View style={styles.centerContent}>
              <View style={styles.bigEmojiWrap}>
                <Text style={styles.bigEmoji}>{slide.emoji}</Text>
              </View>
              <Text style={styles.bigTitle}>{slide.title}</Text>
              <Text style={styles.bigSubtitle}>{slide.subtitle}</Text>
              <View style={styles.featureList}>
                {["AI-powered trip planning","Real-time weather insights","Smart packing lists","Save & manage all trips"].map((f, i) => (
                  <View key={i} style={styles.featureItem}>
                    <View style={styles.featureCheck}><Ionicons name="checkmark" size={12} color="#fff" /></View>
                    <Text style={styles.featureText}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Name slide */}
          {slide.id === "name" && (
            <View style={styles.centerContent}>
              <Text style={styles.bigEmoji}>{slide.emoji}</Text>
              <Text style={styles.bigTitle}>{slide.title}</Text>
              <Text style={styles.bigSubtitle}>{slide.subtitle}</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  ref={nameInputRef}
                  style={styles.nameInput}
                  placeholder="Enter your name..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  value={name}
                  onChangeText={setName}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={canProceed() ? handleNext : undefined}
                />
                {name.length > 0 && (
                  <View style={styles.inputCheck}>
                    <Ionicons name="checkmark-circle" size={22} color="#4ECDC4" />
                  </View>
                )}
              </View>
              {name.trim().length > 0 && (
                <Text style={styles.nameGreeting}>
                  Nice to meet you, {name.trim()}! 🎉
                </Text>
              )}
            </View>
          )}

          {/* City slide */}
          {slide.id === "city" && (
            <View style={styles.scrollContent}>
              <Text style={styles.bigEmoji}>{slide.emoji}</Text>
              <Text style={styles.bigTitle}>{slide.title}</Text>
              <Text style={styles.bigSubtitle}>{slide.subtitle}</Text>
              <View style={styles.cityGrid}>
                {HOME_CITIES.map(city => (
                  <TouchableOpacity
                    key={city}
                    style={[styles.cityChip, selectedCity === city && styles.cityChipActive]}
                    onPress={() => setSelectedCity(city)}
                  >
                    <Text style={[styles.cityChipText, selectedCity === city && styles.cityChipTextActive]}>
                      {city}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Travel style slide */}
          {slide.id === "style" && (
            <View style={styles.scrollContent}>
              <Text style={styles.bigEmoji}>{slide.emoji}</Text>
              <Text style={styles.bigTitle}>{slide.title}</Text>
              <Text style={[styles.bigSubtitle, { marginBottom: 4 }]}>{slide.subtitle}</Text>
              <Text style={styles.multiHint}>Pick one or more</Text>
              <View style={styles.styleGrid}>
                {TRAVEL_STYLES.map(s => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.styleCard, selectedStyles.includes(s.id) && styles.styleCardActive]}
                    onPress={() => toggleStyle(s.id)}
                  >
                    <Text style={styles.styleEmoji}>{s.emoji}</Text>
                    <Text style={[styles.styleLabel, selectedStyles.includes(s.id) && styles.styleLabelActive]}>
                      {s.label}
                    </Text>
                    <Text style={[styles.styleDesc, selectedStyles.includes(s.id) && styles.styleDescActive]}>
                      {s.desc}
                    </Text>
                    {selectedStyles.includes(s.id) && (
                      <View style={styles.styleCheckmark}>
                        <Ionicons name="checkmark" size={10} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Ready slide */}
          {slide.id === "ready" && (
            <View style={styles.centerContent}>
              <View style={styles.bigEmojiWrap}>
                <Text style={styles.bigEmoji}>{slide.emoji}</Text>
              </View>
              <Text style={styles.bigTitle}>{slide.title}</Text>
              <Text style={styles.bigSubtitle}>{slide.subtitle}</Text>

              {/* Profile summary card */}
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryIcon}>👤</Text>
                  <View>
                    <Text style={styles.summaryLabel}>Name</Text>
                    <Text style={styles.summaryValue}>{name.trim() || "Traveller"}</Text>
                  </View>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryIcon}>🏙️</Text>
                  <View>
                    <Text style={styles.summaryLabel}>Home city</Text>
                    <Text style={styles.summaryValue}>{selectedCity || "Not set"}</Text>
                  </View>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryIcon}>🗺️</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.summaryLabel}>Travel style</Text>
                    <Text style={styles.summaryValue}>
                      {selectedStyles.length > 0
                        ? TRAVEL_STYLES.filter(s => selectedStyles.includes(s.id)).map(s => s.label).join(", ")
                        : "Not set"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

        </Animated.View>

        {/* Bottom CTA */}
        <View style={styles.bottomArea}>
          <TouchableOpacity
            style={[styles.nextBtn, !canProceed() && { opacity: 0.45 }]}
            onPress={isLast ? handleFinish : handleNext}
            disabled={!canProceed()}
            activeOpacity={0.85}
          >
            <Text style={styles.nextBtnText}>
              {currentSlide === 0 ? "Get Started →" :
               isLast ? "Let's Go! 🚀" :
               currentSlide === 3 && selectedStyles.length > 0 ? `Continue with ${selectedStyles.length} style${selectedStyles.length > 1 ? "s" : ""} →` :
               "Continue →"}
            </Text>
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topNav: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center",
  },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.3)" },
  dotActive: { width: 20, backgroundColor: "#fff" },
  skipBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  skipText: { color: "rgba(255,255,255,0.6)", fontSize: 14 },

  content: { flex: 1 },
  centerContent: { flex: 1, paddingHorizontal: 28, paddingTop: 20, alignItems: "center", justifyContent: "center" },
  scrollContent: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },

  bigEmojiWrap: {
    width: 90, height: 90, borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 28,
  },
  bigEmoji: { fontSize: 44, textAlign: "center", marginBottom: 20 },
  bigTitle: {
    fontSize: 36, fontWeight: "800", color: "#fff",
    textAlign: "center", lineHeight: 42, marginBottom: 14,
  },
  bigSubtitle: {
    fontSize: 16, color: "rgba(255,255,255,0.7)",
    textAlign: "center", lineHeight: 24, marginBottom: 32,
  },

  // Feature list (welcome)
  featureList: { gap: 12, width: "100%", marginTop: 8 },
  featureItem: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureCheck: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center",
  },
  featureText: { color: "rgba(255,255,255,0.85)", fontSize: 15, fontWeight: "500" },

  // Name input
  inputWrap: { width: "100%", position: "relative", marginBottom: 16 },
  nameInput: {
    backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 16,
    paddingHorizontal: 20, paddingVertical: 16,
    fontSize: 20, color: "#fff", fontWeight: "600",
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.25)",
  },
  inputCheck: { position: "absolute", right: 16, top: 16 },
  nameGreeting: { color: "rgba(255,255,255,0.8)", fontSize: 15, fontWeight: "500", textAlign: "center" },

  // City grid
  cityGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  cityChip: {
    paddingHorizontal: 18, paddingVertical: 10,
    borderRadius: 24, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  cityChipActive: { backgroundColor: "#fff", borderColor: "#fff" },
  cityChipText: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: "600" },
  cityChipTextActive: { color: "#185FA5" },

  // Multi hint
  multiHint: { color: "rgba(255,255,255,0.5)", fontSize: 13, marginBottom: 16 },

  // Style grid
  styleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  styleCard: {
    width: (width - 58) / 2, borderRadius: 16, padding: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.2)",
    position: "relative",
  },
  styleCardActive: { backgroundColor: "rgba(255,255,255,0.25)", borderColor: "#fff" },
  styleEmoji: { fontSize: 24, marginBottom: 6 },
  styleLabel: { color: "rgba(255,255,255,0.9)", fontSize: 14, fontWeight: "700", marginBottom: 3 },
  styleLabelActive: { color: "#fff" },
  styleDesc: { color: "rgba(255,255,255,0.5)", fontSize: 11 },
  styleDescActive: { color: "rgba(255,255,255,0.75)" },
  styleCheckmark: {
    position: "absolute", top: 8, right: 8,
    width: 18, height: 18, borderRadius: 9, backgroundColor: "#4ECDC4",
    alignItems: "center", justifyContent: "center",
  },

  // Summary card
  summaryCard: {
    backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 20,
    padding: 20, width: "100%", marginTop: 8,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  summaryIcon: { fontSize: 24 },
  summaryLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12, marginBottom: 2 },
  summaryValue: { color: "#fff", fontSize: 15, fontWeight: "700" },
  summaryDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.12)", marginVertical: 14 },

  // Bottom CTA
  bottomArea: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 12 },
  nextBtn: {
    backgroundColor: "#fff", borderRadius: 24,
    paddingVertical: 16, alignItems: "center",
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 12, elevation: 6,
  },
  nextBtnText: { fontSize: 16, fontWeight: "800", color: "#1C1C1E" },
});
