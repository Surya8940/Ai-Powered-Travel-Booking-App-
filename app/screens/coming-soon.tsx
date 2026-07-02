import React, { useEffect, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

const { width } = Dimensions.get("window");
const PRIMARY = "#E84C0D";

const SCREENS: Record<string, {
  emoji: string; title: string; desc: string;
  features: string[]; color: string; badge: string;
}> = {
  wishlist: {
    emoji: "❤️", color: "#E84C0D", badge: "NEW",
    title: "Wishlist",
    desc: "Save your dream destinations and hotels for later. Never miss a deal!",
    features: [
      "💾 Save favourite hotels & flights",
      "📉 Track price drops in real-time",
      "🔗 Share wishlists with friends",
      "🔔 Set travel date alerts",
    ],
  },
  "gift-cards": {
    emoji: "🎁", color: "#FF3B30", badge: "HOT",
    title: "Gift Cards",
    desc: "Give the perfect gift — the freedom to travel anywhere!",
    features: [
      "💳 Buy in ₹500, ₹1000, ₹2000 denominations",
      "⚡ Instant digital delivery",
      "🌍 Valid for flights, hotels & more",
      "📅 12-month validity",
    ],
  },
  "refer-earn": {
    emoji: "🤝", color: "#2E7D32", badge: "EARN",
    title: "Refer & Earn",
    desc: "Share with friends and earn travel credits every time!",
    features: [
      "💰 Earn ₹500 per successful referral",
      "♾️ No limit on referrals",
      "⚡ Instant credit to your wallet",
      "📊 Track all your referrals",
    ],
  },
  "payment-methods": {
    emoji: "💳", color: "#3F51B5", badge: "SOON",
    title: "Payment Methods",
    desc: "Manage all your payment options in one secure place.",
    features: [
      "📱 Save UPI IDs",
      "💳 Add credit/debit cards",
      "🏦 Net banking support",
      "👛 Wallet integration",
    ],
  },
  "privacy-security": {
    emoji: "🔒", color: "#1B5E20", badge: "SAFE",
    title: "Privacy & Security",
    desc: "Your data is always protected with enterprise-grade security.",
    features: [
      "🔐 Two-factor authentication",
      "👆 Biometric login",
      "🛡️ 256-bit encryption",
      "👁️ Data privacy controls",
    ],
  },
  notifications: {
    emoji: "🔔", color: "#FF9800", badge: "SOON",
    title: "Notifications",
    desc: "Stay updated with real-time travel alerts and offers.",
    features: [
      "✅ Booking confirmations",
      "📉 Price drop alerts",
      "⏰ Trip reminders",
      "🎁 Exclusive offer notifications",
    ],
  },
  "my-account": {
    emoji: "👤", color: "#006CE4", badge: "SOON",
    title: "My Account",
    desc: "Manage your profile, preferences and travel history.",
    features: [
      "✏️ Edit profile details",
      "🌍 Travel preferences",
      "🔑 Change password",
      "🗂️ Account activity log",
    ],
  },
};

export default function ComingSoonScreen() {
  const { screen } = useLocalSearchParams<{ screen: string }>();
  const info = SCREENS[screen ?? "wishlist"] ?? SCREENS.wishlist;

  const bounceAnim = useRef(new Animated.Value(0.5)).current;
  const fadeAnim   = useRef(new Animated.Value(0)).current;
  const slideAnim  = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.spring(bounceAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: info.color }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#fff"/>
        </TouchableOpacity>
        <Text style={s.headerTitle}>{info.title}</Text>
        <View style={{ width: 40 }}/>
      </View>

      {/* Hero */}
      <View style={[s.hero, { backgroundColor: info.color }]}>
        <Animated.View style={[s.emojiWrap, { transform: [{ scale: bounceAnim }] }]}>
          <Text style={s.emoji}>{info.emoji}</Text>
        </Animated.View>
        <View style={[s.badge, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
          <Text style={s.badgeTxt}>{info.badge}</Text>
        </View>
      </View>

      <Animated.View style={[s.body, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={s.title}>{info.title}</Text>
        <Text style={s.desc}>{info.desc}</Text>

        {/* Features */}
        <View style={s.featuresBox}>
          <Text style={[s.featuresTitle, { color: info.color }]}>✨ What's coming:</Text>
          {info.features.map((f, i) => (
            <View key={i} style={s.featureRow}>
              <Text style={s.featureTxt}>{f}</Text>
            </View>
          ))}
        </View>

        {/* Coming soon banner */}
        <View style={[s.comingSoonBanner, { borderColor: info.color + "40", backgroundColor: info.color + "10" }]}>
          <Text style={[s.comingSoonTxt, { color: info.color }]}>
            🚀 Launching very soon! Stay tuned.
          </Text>
        </View>

        <TouchableOpacity style={[s.backBtnBottom, { backgroundColor: info.color }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={16} color="#fff"/>
          <Text style={s.backBtnTxt}>Go Back</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:            { flex: 1, backgroundColor: "#F2F2F7" },
  header:          { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  backBtn:         { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  headerTitle:     { color: "#fff", fontSize: 17, fontWeight: "800" },

  hero:            { alignItems: "center", paddingVertical: 32, paddingBottom: 48, gap: 12 },
  emojiWrap:       { width: 100, height: 100, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
  emoji:           { fontSize: 52 },
  badge:           { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20 },
  badgeTxt:        { color: "#fff", fontSize: 13, fontWeight: "900", letterSpacing: 1.5 },

  body:            { flex: 1, paddingHorizontal: 20, paddingTop: 20, marginTop: -20, backgroundColor: "#F2F2F7", borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  title:           { fontSize: 24, fontWeight: "900", color: "#1C1C1E", marginBottom: 8 },
  desc:            { fontSize: 14, color: "#8E8E93", lineHeight: 22, marginBottom: 20 },

  featuresBox:     { backgroundColor: "#fff", borderRadius: 18, padding: 18, marginBottom: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  featuresTitle:   { fontSize: 13, fontWeight: "800", marginBottom: 12 },
  featureRow:      { marginBottom: 10 },
  featureTxt:      { fontSize: 14, color: "#333", fontWeight: "500" },

  comingSoonBanner:{ borderRadius: 14, borderWidth: 1.5, padding: 14, alignItems: "center", marginBottom: 20 },
  comingSoonTxt:   { fontSize: 14, fontWeight: "700" },

  backBtnBottom:   { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, paddingVertical: 14 },
  backBtnTxt:      { color: "#fff", fontSize: 15, fontWeight: "800" },
});
