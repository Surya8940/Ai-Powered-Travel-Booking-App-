import React, { useState, useCallback } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, StatusBar, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PRIMARY = "#E84C0D";
const BLUE    = "#006CE4";

const TRAVEL_STYLES: Record<string, string> = {
  adventure: "🧗 Adventure", relaxation: "🧘 Relaxation",
  culture: "🏛️ Culture",    food: "🍜 Food Tour",
  luxury: "💎 Luxury",       budget: "🎒 Budget",
};

export default function MyAccountScreen() {
  const [profile, setProfile] = useState<any>(null);

  const loadProfile = useCallback(async () => {
    const d = await AsyncStorage.getItem("user_profile");
    if (d) setProfile(JSON.parse(d));
  }, []);

  useFocusEffect(useCallback(() => { loadProfile(); }, [loadProfile]));

  const initials = profile?.name
    ? profile.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2)
    : "T";

  const InfoRow = ({
    icon, label, value,
  }: { icon: string; label: string; value: string }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon as any} size={18} color={PRIMARY} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || "—"}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="light-content" backgroundColor={BLUE} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Account</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Avatar + Name Card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{profile?.name || "Traveller"}</Text>
          {profile?.email && (
            <Text style={styles.userEmail}>{profile.email}</Text>
          )}
          {profile?.city && (
            <View style={styles.cityRow}>
              <Ionicons name="location-outline" size={13} color={PRIMARY} />
              <Text style={styles.cityText}>{profile.city}</Text>
            </View>
          )}
        </View>

        {/* Account Details */}
        <Text style={styles.sectionHeader}>Account Details</Text>
        <View style={styles.card}>
          <InfoRow icon="person-outline"       label="Full Name"     value={profile?.name} />
          <View style={styles.divider} />
          <InfoRow icon="mail-outline"          label="Email"        value={profile?.email} />
          <View style={styles.divider} />
          <InfoRow icon="call-outline"          label="Phone"        value={profile?.phone} />
          <View style={styles.divider} />
          <InfoRow icon="location-outline"      label="City"         value={profile?.city} />
        </View>

        {/* Travel Preferences */}
        {profile?.styles?.length > 0 && (
          <>
            <Text style={styles.sectionHeader}>Travel Preferences</Text>
            <View style={styles.card}>
              <View style={styles.stylesWrap}>
                {profile.styles.map((s: string) => (
                  <View key={s} style={styles.stylePill}>
                    <Text style={styles.stylePillText}>{TRAVEL_STYLES[s] || s}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        {/* Account Status */}
        <Text style={styles.sectionHeader}>Account Status</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#34C759" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Account Status</Text>
              <Text style={[styles.infoValue, { color: "#34C759", fontWeight: "700" }]}>
                ✓ Active
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="log-in-outline" size={18} color={BLUE} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Login Method</Text>
              <Text style={styles.infoValue}>Email / Google</Text>
            </View>
          </View>
        </View>

        {/* Edit Profile Button */}
        <TouchableOpacity
          style={styles.editBtn}
          activeOpacity={0.85}
          onPress={() =>
            Alert.alert("Edit Profile", "Profile editing coming soon!")
          }>
          <Ionicons name="create-outline" size={18} color="#fff" />
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: BLUE },
  header:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: BLUE },
  backBtn:    { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  headerTitle:{ color: "#fff", fontSize: 17, fontWeight: "800" },
  scroll:     { backgroundColor: "#F2F2F7" },

  avatarCard: { backgroundColor: BLUE, alignItems: "center", paddingVertical: 28, paddingBottom: 36 },
  avatarCircle:{ width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.5)", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  userName:   { color: "#fff", fontSize: 20, fontWeight: "800", marginBottom: 4 },
  userEmail:  { color: "rgba(255,255,255,0.75)", fontSize: 13, marginBottom: 6 },
  cityRow:    { flexDirection: "row", alignItems: "center", gap: 4 },
  cityText:   { color: "rgba(255,255,255,0.8)", fontSize: 12, fontWeight: "600" },

  sectionHeader: { fontSize: 11, fontWeight: "700", color: "#999", marginHorizontal: 16, marginTop: 20, marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 },
  card:       { backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 14, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },

  infoRow:    { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  infoIconWrap:{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#FFF3EE", alignItems: "center", justifyContent: "center", marginRight: 12 },
  infoLabel:  { fontSize: 11, color: "#999", fontWeight: "600", marginBottom: 2 },
  infoValue:  { fontSize: 14, color: "#1C1C1E", fontWeight: "600" },
  divider:    { height: 0.5, backgroundColor: "#F0F0F0", marginLeft: 62 },

  stylesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16 },
  stylePill:  { backgroundColor: "#FFF3EE", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "#FFD5C4" },
  stylePillText:{ color: PRIMARY, fontSize: 12, fontWeight: "700" },

  editBtn:    { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: PRIMARY, marginHorizontal: 16, marginTop: 20, borderRadius: 14, paddingVertical: 15 },
  editBtnText:{ color: "#fff", fontSize: 15, fontWeight: "800" },
});
