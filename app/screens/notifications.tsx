import React, { useState, useCallback } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, StatusBar, Switch, Alert, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PRIMARY = "#E84C0D";
const BLUE    = "#006CE4";

const STORAGE_KEY = "notification_settings";

type NotifSetting = {
  id: string;
  icon: string;
  label: string;
  description: string;
  enabled: boolean;
  color: string;
};

const DEFAULT_SETTINGS: NotifSetting[] = [
  { id: "trip_updates",   icon: "airplane-outline",         label: "Trip Updates",         description: "Flight delays, gate changes & alerts",         enabled: true,  color: BLUE },
  { id: "deals",          icon: "pricetag-outline",          label: "Deals & Offers",       description: "Exclusive discounts and flash sales",           enabled: true,  color: "#FF9500" },
  { id: "booking",        icon: "calendar-outline",          label: "Booking Reminders",    description: "Check-in reminders & booking confirmations",    enabled: true,  color: "#34C759" },
  { id: "ai_suggestions", icon: "sparkles-outline",         label: "AI Suggestions",       description: "Personalised trip ideas from your AI",          enabled: false, color: PRIMARY },
  { id: "price_alerts",   icon: "trending-down-outline",    label: "Price Drop Alerts",    description: "Get notified when prices drop on saved trips",  enabled: true,  color: "#AF52DE" },
  { id: "wishlist",       icon: "heart-outline",             label: "Wishlist Alerts",      description: "Updates on your saved destinations",            enabled: false, color: "#FF2D55" },
  { id: "rewards",        icon: "gift-outline",              label: "Rewards & Cashback",   description: "Earn notifications & reward milestones",        enabled: true,  color: "#FFCC00" },
  { id: "app_updates",    icon: "refresh-circle-outline",   label: "App Updates",          description: "New features and improvements",                 enabled: false, color: "#636366" },
];

export default function NotificationsScreen() {
  const [settings, setSettings] = useState<NotifSetting[]>(DEFAULT_SETTINGS);
  const [masterEnabled, setMasterEnabled] = useState(true);

  const loadSettings = useCallback(async () => {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) {
      const { master, items } = JSON.parse(saved);
      setMasterEnabled(master ?? true);
      setSettings(items ?? DEFAULT_SETTINGS);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadSettings(); }, [loadSettings]));

  const saveSettings = async (master: boolean, items: NotifSetting[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ master, items }));
  };

  const toggleMaster = (val: boolean) => {
    setMasterEnabled(val);
    const updated = settings.map(s => ({ ...s, enabled: val ? s.enabled : false }));
    setSettings(updated);
    saveSettings(val, updated);
    if (!val) {
      Alert.alert("Notifications Off", "All notifications have been disabled.");
    }
  };

  const toggleItem = (id: string, val: boolean) => {
    const updated = settings.map(s => s.id === id ? { ...s, enabled: val } : s);
    setSettings(updated);
    saveSettings(masterEnabled, updated);
  };

  const enabledCount = settings.filter(s => s.enabled).length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="light-content" backgroundColor={BLUE} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Master Toggle Card */}
        <View style={styles.masterCard}>
          <View style={styles.masterLeft}>
            <View style={[styles.masterIconWrap, { backgroundColor: masterEnabled ? "#E8F4FF" : "#F0F0F0" }]}>
              <Ionicons
                name={masterEnabled ? "notifications" : "notifications-off"}
                size={24}
                color={masterEnabled ? BLUE : "#999"}
              />
            </View>
            <View>
              <Text style={styles.masterTitle}>All Notifications</Text>
              <Text style={styles.masterSub}>
                {masterEnabled ? `${enabledCount} of ${settings.length} enabled` : "All disabled"}
              </Text>
            </View>
          </View>
          <Switch
            value={masterEnabled}
            onValueChange={toggleMaster}
            trackColor={{ false: "#D1D1D6", true: "#34C759" }}
            thumbColor={"#fff"}
            ios_backgroundColor="#D1D1D6"
          />
        </View>

        {/* Individual Settings */}
        <Text style={styles.sectionHeader}>Notification Types</Text>
        <View style={styles.card}>
          {settings.map((item, i) => (
            <View key={item.id}>
              <View style={[styles.notifRow, !masterEnabled && styles.notifRowDimmed]}>
                <View style={[styles.notifIconWrap, { backgroundColor: item.color + "18" }]}>
                  <Ionicons name={item.icon as any} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={[styles.notifLabel, !masterEnabled && styles.textDimmed]}>
                    {item.label}
                  </Text>
                  <Text style={styles.notifDesc}>{item.description}</Text>
                </View>
                <Switch
                  value={masterEnabled ? item.enabled : false}
                  onValueChange={(val) => {
                    if (!masterEnabled) {
                      Alert.alert("Enable Notifications", "Turn on All Notifications first.");
                      return;
                    }
                    toggleItem(item.id, val);
                  }}
                  trackColor={{ false: "#D1D1D6", true: item.color + "AA" }}
                  thumbColor={"#fff"}
                  ios_backgroundColor="#D1D1D6"
                  disabled={!masterEnabled}
                />
              </View>
              {i < settings.length - 1 && <View style={styles.divider} />}
            </View>
          ))}
        </View>

        {/* Tip */}
        <View style={styles.tipBox}>
          <Ionicons name="information-circle-outline" size={16} color={BLUE} />
          <Text style={styles.tipText}>
            Notification preferences are saved on this device. System-level permissions can be managed in your phone Settings.
          </Text>
        </View>

        {/* Open Phone Settings */}
        <TouchableOpacity
          style={styles.settingsBtn}
          activeOpacity={0.85}
          onPress={() =>
            Alert.alert(
              "Open Phone Settings",
              `Go to Settings → Apps → YourApp → Notifications to manage system-level permissions.`
            )
          }>
          <Ionicons name="settings-outline" size={16} color={BLUE} />
          <Text style={styles.settingsBtnText}>Open Phone Settings</Text>
          <Ionicons name="open-outline" size={14} color={BLUE} />
        </TouchableOpacity>

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: BLUE },
  header:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: BLUE },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#fff", fontSize: 17, fontWeight: "800" },
  scroll:  { backgroundColor: "#F2F2F7" },

  masterCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#fff", margin: 16, borderRadius: 16, padding: 16, shadowColor: "#000", shadowOpacity: 0.07, shadowRadius: 10, elevation: 4 },
  masterLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  masterIconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  masterTitle: { fontSize: 16, fontWeight: "800", color: "#1C1C1E" },
  masterSub:   { fontSize: 12, color: "#999", marginTop: 2 },

  sectionHeader: { fontSize: 11, fontWeight: "700", color: "#999", marginHorizontal: 16, marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 },
  card:    { backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 14, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },

  notifRow:      { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  notifRowDimmed:{ opacity: 0.45 },
  notifIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 12 },
  notifLabel:    { fontSize: 14, color: "#1C1C1E", fontWeight: "600" },
  textDimmed:    { color: "#999" },
  notifDesc:     { fontSize: 12, color: "#999", marginTop: 2, lineHeight: 16 },
  divider:       { height: 0.5, backgroundColor: "#F0F0F0", marginLeft: 64 },

  tipBox:    { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#EFF6FF", marginHorizontal: 16, marginTop: 16, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#BFDBFE" },
  tipText:   { flex: 1, fontSize: 12, color: "#1D4ED8", lineHeight: 17 },

  settingsBtn:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#fff", marginHorizontal: 16, marginTop: 10, borderRadius: 12, paddingVertical: 14, borderWidth: 1, borderColor: "#BFDBFE" },
  settingsBtnText: { color: BLUE, fontSize: 14, fontWeight: "700" },
});
