import React, { useState, useCallback } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Alert, StatusBar, RefreshControl, Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { logOut } from "../../services/authService";
import { useTripsStore } from "../../store/tripsStore";

const PRIMARY = "#E84C0D";
const BLUE    = "#006CE4";

const TRAVEL_STYLES: Record<string, string> = {
  adventure: "🧗 Adventure", relaxation: "🧘 Relaxation",
  culture: "🏛️ Culture",    food: "🍜 Food Tour",
  luxury: "💎 Luxury",       budget: "🎒 Budget",
};

type MenuItem = {
  icon: string;
  label: string;
  badge?: string;
  badgeColor?: string;
  onPress: () => void;
};

function MenuSection({ items }: { items: MenuItem[] }) {
  return (
    <View style={styles.menuCard}>
      {items.map((item, i) => (
        <TouchableOpacity
          key={item.label}
          style={[styles.menuItem, i < items.length - 1 && styles.menuItemBorder]}
          onPress={item.onPress}
          activeOpacity={0.6}>
          <View style={styles.menuIconWrap}>
            <Ionicons name={item.icon as any} size={18} color={PRIMARY} />
          </View>
          <Text style={styles.menuLabel}>{item.label}</Text>
          {item.badge && (
            <View style={[styles.badge, { backgroundColor: item.badgeColor || PRIMARY }]}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={15} color="#C8C8C8" />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function ProfileScreen() {
  const [profile,    setProfile]    = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const bookingCategories = useTripsStore(s => s.bookingCategories);
  const aiTrips           = useTripsStore(s => s.aiTrips);
  const totalBookings     = bookingCategories.reduce((sum, c) => sum + c.bookings.length, 0);
  const totalDays         = aiTrips.reduce((sum, t) => sum + t.days, 0);

  const loadData = useCallback(async () => {
    const d = await AsyncStorage.getItem("user_profile");
    if (d) setProfile(JSON.parse(d));
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setTimeout(() => setRefreshing(false), 600);
  }, [loadData]);

  const handleLogout = () => {
    Alert.alert("Reset App?", "This will clear all data and restart onboarding.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset", style: "destructive", onPress: async () => {
          await AsyncStorage.clear();
          await logOut();
          router.replace("/login");
        }
      },
    ]);
  };

  const initials = profile?.name
    ? profile.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
    : "T";

  // ── Quick action buttons in the top blue card ──
  const quickItems = [
    {
      icon: "person-circle-outline",
      label: "My Account",
      action: () => router.push("/screens/my-account" as any), // ✅ Real account screen
    },
    {
      icon: "chatbubble-ellipses-outline",
      label: "Support",
      action: () => Linking.openURL("mailto:support@aitravelapp.com"),
    },
    {
      icon: "notifications-outline",
      label: "Notifications",
      action: () => router.push("/screens/notifications" as any), // ✅ Real toggle screen
    },
  ];

  const MY_TRIPS: MenuItem[] = [
    {
      icon: "bag-handle-outline",
      label: "View/Manage Trips",
      onPress: () => router.push("/(tabs)/my-trips"),
    },
    {
      icon: "heart-outline",
      label: "Wishlist",
      badge: "NEW",
      badgeColor: "#E84C0D",
      onPress: () => router.push({ pathname: "/screens/coming-soon" as any, params: { screen: "wishlist" } }),
    },
  ];

  const REWARDS: MenuItem[] = [
    {
      icon: "gift-outline",
      label: "Gift Cards",
      badge: "HOT",
      badgeColor: "#FF3B30",
      onPress: () => router.push({ pathname: "/screens/coming-soon" as any, params: { screen: "gift-cards" } }),
    },
    {
      icon: "people-outline",
      label: "Refer & Earn",
      onPress: () => Alert.alert(
        "Refer & Earn 🤝",
        "Share your referral code with friends and earn ₹500 travel credits for each successful referral!\n\nYour code: SURYA500",
        [
          { text: "Copy Code", onPress: () => Alert.alert("Copied!", "SURYA500 copied to clipboard") },
          { text: "Close", style: "cancel" },
        ]
      ),
    },
    {
      icon: "ribbon-outline",
      label: "Holidays Refer & Earn",
      onPress: () => Alert.alert("Holidays Refer & Earn 🏖️", "Refer friends for holiday packages and earn up to ₹2,000!\n\nComing soon!"),
    },
    {
      icon: "star-outline",
      label: "MMTBLACK",
      badge: "NEW",
      badgeColor: "#0066CC",
      onPress: () => Alert.alert(
        "MMTBLACK 🖤",
        "India's premium travel membership.\n\n✅ Free hotel upgrades\n✅ Priority check-in\n✅ Exclusive lounge access\n✅ 10% extra cashback\n\n₹999/year",
        [
          { text: "Subscribe Now", onPress: () => Alert.alert("Coming Soon!", "MMTBLACK subscription launching soon!") },
          { text: "Cancel", style: "cancel" },
        ]
      ),
    },
  ];

  const MORE: MenuItem[] = [
    {
      icon: "chatbubble-ellipses-outline",
      label: "Feedback",
      badge: "💬",
      badgeColor: "#E8F5E9",
      onPress: () => router.push("/(tabs)/FeedbackSection" as any),
    },
    {
      icon: "card-outline",
      label: "Payment Methods",
      onPress: () => router.push({ pathname: "/screens/coming-soon" as any, params: { screen: "payment-methods" } }),
    },
    {
      icon: "shield-checkmark-outline",
      label: "Privacy & Security",
      onPress: () => router.push({ pathname: "/screens/coming-soon" as any, params: { screen: "privacy-security" } }),
    },
    {
      icon: "help-circle-outline",
      label: "Help & Support",
      onPress: () => Alert.alert(
        "Help & Support 🙋",
        "Need help? Contact us:",
        [
          { text: "📧 Email Us", onPress: () => Linking.openURL("mailto:support@aitravelapp.com") },
          { text: "📞 Call Us", onPress: () => Linking.openURL("tel:+911800123456") },
          { text: "Close", style: "cancel" },
        ]
      ),
    },
    {
      icon: "information-circle-outline",
      label: "About App",
      onPress: () => router.push("/screens/about-app" as any),
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="light-content" backgroundColor={BLUE} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: "#F2F2F7" }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={[PRIMARY]}
            progressBackgroundColor="#fff"
          />
        }>

        {/* ── Top User Card ── */}
        <View style={styles.topCard}>
          <TouchableOpacity
            style={styles.userRow}
            activeOpacity={0.8}
            onPress={() => router.push("/screens/my-account" as any)} // ✅ Tap avatar → My Account
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{profile?.name || "Traveller"}</Text>
              <Text style={styles.userSub}>
                {profile?.city ? `📍 ${profile.city}` : "Tap to view account"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>

          {profile?.styles?.length > 0 && (
            <View style={styles.stylesRow}>
              {profile.styles.map((s: string) => (
                <View key={s} style={styles.stylePill}>
                  <Text style={styles.stylePillText}>{TRAVEL_STYLES[s] || s}</Text>
                </View>
              ))}
            </View>
          )}

          {/* ✅ Updated quickRow — uses quickItems array */}
          <View style={styles.quickRow}>
            {quickItems.map(q => (
              <TouchableOpacity key={q.label} style={styles.quickItem} activeOpacity={0.7} onPress={q.action}>
                <View style={styles.quickIconWrap}>
                  <Ionicons name={q.icon as any} size={22} color="#fff" />
                </View>
                <Text style={styles.quickLabel}>{q.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Stats ── */}
        <TouchableOpacity style={styles.statsCard} onPress={() => router.push("/(tabs)/my-trips")}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{aiTrips.length}</Text>
            <Text style={styles.statLabel}>AI Trips</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{totalDays}</Text>
            <Text style={styles.statLabel}>Days Planned</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{totalBookings}</Text>
            <Text style={styles.statLabel}>Bookings</Text>
          </View>
        </TouchableOpacity>

        {/* ── Birthday Banner ── */}
        <TouchableOpacity style={styles.birthdayBanner} onPress={() => Alert.alert("Add Date of Birth 🎂", "Add your birthday to unlock exclusive travel deals and birthday surprises!\n\nComing soon!")}>
          <View style={{ flex: 1 }}>
            <Text style={styles.birthdayTitle}>🎁 Your Birthday Surprise Is Waiting!</Text>
            <Text style={styles.birthdaySub}>Add your Date of Birth to unlock exclusive perks!</Text>
            <Text style={styles.birthdayLink}>Add Date of Birth</Text>
          </View>
          <Text style={{ fontSize: 42 }}>🎀</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHeader}>My Trips</Text>
        <MenuSection items={MY_TRIPS} />

        <Text style={styles.sectionHeader}>Rewards</Text>
        <MenuSection items={REWARDS} />

        <Text style={styles.sectionHeader}>More</Text>
        <MenuSection items={MORE} />

        {/* ── Reset ── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <View style={[styles.menuIconWrap, { backgroundColor: "#FFF0F0" }]}>
            <Ionicons name="log-out-outline" size={18} color="#E24B4A" />
          </View>
          <Text style={styles.logoutText}>Reset & Restart Onboarding</Text>
          <Ionicons name="chevron-forward" size={15} color="#C8C8C8" />
        </TouchableOpacity>

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE },
  topCard: { backgroundColor: BLUE, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
  userRow: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 14, padding: 14, gap: 12, marginBottom: 14 },
  avatarCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.45)" },
  avatarText:   { color: "#fff", fontSize: 18, fontWeight: "800" },
  userName:     { color: "#fff", fontSize: 17, fontWeight: "800" },
  userSub:      { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },
  stylesRow:    { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 },
  stylePill:    { backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  stylePillText:{ color: "#fff", fontSize: 11, fontWeight: "600" },
  quickRow:     { flexDirection: "row", justifyContent: "space-around", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 14, paddingVertical: 14 },
  quickItem:    { alignItems: "center", gap: 6 },
  quickIconWrap:{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  quickLabel:   { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "600" },
  statsCard:    { flexDirection: "row", backgroundColor: "#fff", marginHorizontal: 16, marginTop: -12, borderRadius: 14, paddingVertical: 16, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 10, elevation: 4 },
  statBox:      { flex: 1, alignItems: "center" },
  statNum:      { fontSize: 20, fontWeight: "800", color: PRIMARY },
  statLabel:    { fontSize: 11, color: "#888", marginTop: 3 },
  statDivider:  { width: 1, backgroundColor: "#F0F0F0" },
  birthdayBanner: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFF8E1", marginHorizontal: 16, marginTop: 16, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "#FFE082", gap: 10 },
  birthdayTitle:{ fontSize: 13, fontWeight: "700", color: "#1C1C1E", marginBottom: 4 },
  birthdaySub:  { fontSize: 12, color: "#666", marginBottom: 8, lineHeight: 17 },
  birthdayLink: { fontSize: 13, color: BLUE, fontWeight: "700" },
  sectionHeader:{ fontSize: 11, fontWeight: "700", color: "#999", marginHorizontal: 16, marginTop: 20, marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 },
  menuCard:     { backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 14, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  menuItem:     { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  menuItemBorder:{ borderBottomWidth: 0.5, borderBottomColor: "#F0F0F0" },
  menuIconWrap: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#FFF3EE", alignItems: "center", justifyContent: "center", marginRight: 12 },
  menuLabel:    { flex: 1, fontSize: 14, color: "#1C1C1E", fontWeight: "500" },
  badge:        { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginRight: 8 },
  badgeText:    { color: "#fff", fontSize: 9, fontWeight: "800" },
  logoutBtn:    { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginTop: 12, padding: 14, backgroundColor: "#fff", borderRadius: 14, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  logoutText:   { flex: 1, color: "#E24B4A", fontSize: 14, fontWeight: "600" },
});
