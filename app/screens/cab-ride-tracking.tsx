import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Animated,
  Dimensions, Easing, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

const { width, height } = Dimensions.get("window");
const CAB_COLOR = "#2E7D32";

// ── Fake driver data ──────────────────────────────────────────────────────────
const DRIVERS = [
  { name:"Rajan Kumar",    rating:4.8, trips:1240, vehicle:"KA 05 AB 1234", avatar:"🧑‍✈️", phone:"+91 98765 43210" },
  { name:"Suresh Babu",   rating:4.9, trips:2100, vehicle:"KA 01 MN 5678", avatar:"👨‍💼", phone:"+91 87654 32109" },
  { name:"Mohan Das",     rating:4.7, trips:876,  vehicle:"KA 03 XY 9012", avatar:"🧔",   phone:"+91 76543 21098" },
  { name:"Priya Sharma",  rating:4.9, trips:1543, vehicle:"KA 09 PQ 3456", avatar:"👩‍✈️", phone:"+91 65432 10987" },
];

type Phase = "searching" | "accepted" | "arriving" | "arrived";

// ── Pulsing dot ───────────────────────────────────────────────────────────────
function PulseDot({ color, size = 12 }: { color: string; size?: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: color, opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
    }} />
  );
}

// ── Searching animation (spinning ring) ───────────────────────────────────────
function SearchingAnimation({ color }: { color: string }) {
  const spin = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true })
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.12, duration: 700, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <Animated.View style={{ transform: [{ scale }], alignItems: "center", justifyContent: "center" }}>
      {/* Outer ring */}
      <Animated.View style={{
        width: 110, height: 110, borderRadius: 55,
        borderWidth: 3, borderColor: color + "30",
        borderTopColor: color, transform: [{ rotate }],
        position: "absolute",
      }} />
      {/* Middle ring */}
      <View style={{
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: color + "15",
        alignItems: "center", justifyContent: "center",
      }}>
        <Text style={{ fontSize: 36 }}>🚗</Text>
      </View>
    </Animated.View>
  );
}

// ── ETA countdown ─────────────────────────────────────────────────────────────
function ETABar({ etaMins, phase }: { etaMins: number; phase: Phase }) {
  const [remaining, setRemaining] = useState(etaMins * 60);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase !== "arriving" && phase !== "accepted") return;
    Animated.timing(progress, {
      toValue: 1, duration: etaMins * 60 * 1000,
      easing: Easing.linear, useNativeDriver: false,
    }).start();
    const interval = setInterval(() => {
      setRemaining(r => {
        if (r <= 0) { clearInterval(interval); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const barWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  return (
    <View style={et.wrap}>
      <View style={et.timeRow}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <PulseDot color={CAB_COLOR} size={8} />
          <Text style={et.label}>
            {phase === "arrived" ? "Driver has arrived!" : "Driver arrives in"}
          </Text>
        </View>
        {phase !== "arrived" && (
          <Text style={[et.time, { color: CAB_COLOR }]}>
            {mins}:{secs.toString().padStart(2, "0")}
          </Text>
        )}
      </View>
      <View style={et.bar}>
        <Animated.View style={[et.fill, { width: barWidth, backgroundColor: CAB_COLOR }]} />
      </View>
    </View>
  );
}

// ── Step indicator ────────────────────────────────────────────────────────────
function StepDots({ phase }: { phase: Phase }) {
  const steps: Phase[] = ["searching", "accepted", "arriving", "arrived"];
  const labels = ["Searching", "Accepted", "On the way", "Arrived"];
  const idx = steps.indexOf(phase);

  return (
    <View style={sd.row}>
      {steps.map((s, i) => {
        const done   = i < idx;
        const active = i === idx;
        return (
          <React.Fragment key={s}>
            <View style={{ alignItems: "center", gap: 4 }}>
              <View style={[sd.dot,
                done   && { backgroundColor: CAB_COLOR },
                active && { backgroundColor: CAB_COLOR, borderWidth: 2, borderColor: CAB_COLOR + "44" },
                !done && !active && { backgroundColor: "#E0E0E0" },
              ]}>
                {done && <Ionicons name="checkmark" size={10} color="#fff" />}
                {active && <PulseDot color="#fff" size={6} />}
              </View>
              <Text style={[sd.lbl, (done || active) && { color: CAB_COLOR, fontWeight: "700" }]}>
                {labels[i]}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[sd.line, i < idx && { backgroundColor: CAB_COLOR }]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function CabTrackingScreen() {
  const p = useLocalSearchParams<{
    from?: string; to?: string; date?: string;
    cabLabel?: string; cabEmoji?: string; fare?: string; km?: string;
  }>();

  const from     = p.from     ?? "Pickup";
  const to       = p.to       ?? "Drop";
  const fare     = p.fare     ?? "149";
  const km       = p.km       ?? "4";
  const cabLabel = p.cabLabel ?? "Mini Car";
  const cabEmoji = p.cabEmoji ?? "🚗";

  const [phase,  setPhase]  = useState<Phase>("searching");
  const [driver, setDriver] = useState(DRIVERS[0]);
  const [eta,    setEta]    = useState(3);

  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  // ── Phase auto-progression ─────────────────────────────────────────────────
  useEffect(() => {
    // Pick random driver
    setDriver(DRIVERS[Math.floor(Math.random() * DRIVERS.length)]);

    // searching → accepted (2.5s)
    const t1 = setTimeout(() => {
      setPhase("accepted");
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim,  { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();
    }, 2500);

    // accepted → arriving (1.5s after accepted)
    const t2 = setTimeout(() => setPhase("arriving"), 4000);

    // arriving → arrived (eta mins later — demo: 8s)
    const t3 = setTimeout(() => setPhase("arrived"), 12000);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  const phaseTitle: Record<Phase, string> = {
    searching: "Finding your driver…",
    accepted:  "Driver accepted! 🎉",
    arriving:  "Driver is on the way",
    arrived:   "Driver has arrived! 🙌",
  };

  const phaseSub: Record<Phase, string> = {
    searching: "Connecting you with nearby drivers",
    accepted:  `${driver.name} is heading to your pickup`,
    arriving:  `ETA ~${eta} min · ${km} km away`,
    arrived:   "Please head to your pickup point",
  };

  return (
    <SafeAreaView style={sc.safe} edges={["top"]}>

      {/* ── Header ── */}
      <View style={sc.header}>
        <TouchableOpacity style={sc.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#1C1C1E" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={sc.title}>Your Ride</Text>
          <Text style={sc.sub}>{cabEmoji} {cabLabel}</Text>
        </View>
        {phase !== "searching" && (
          <View style={[sc.phaseBadge, { backgroundColor: CAB_COLOR }]}>
            <Text style={sc.phaseBadgeTxt}>
              {phase === "arrived" ? "Arrived" : "Live"}
            </Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>

        {/* ── Map placeholder (green tinted with cab icon) ── */}
        <View style={sc.mapBox}>
          <View style={sc.mapInner}>
            {/* Route line */}
            <View style={sc.routeLine} />
            {/* Pickup dot */}
            <View style={[sc.mapDot, { backgroundColor: CAB_COLOR, top: "30%", left: "20%" }]}>
              <Text style={{ fontSize: 10 }}>🟢</Text>
            </View>
            {/* Drop dot */}
            <View style={[sc.mapDot, { backgroundColor: "#E84C0D", bottom: "25%", right: "20%" }]}>
              <Text style={{ fontSize: 10 }}>🔴</Text>
            </View>
            {/* Moving cab */}
            <Animated.View style={[sc.cabIcon, {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }]}>
              <Text style={{ fontSize: 28 }}>{cabEmoji}</Text>
            </Animated.View>
          </View>
          {/* Map labels */}
          <View style={sc.mapOverlay}>
            <View style={sc.mapLabel}>
              <Ionicons name="location-outline" size={11} color={CAB_COLOR} />
              <Text style={sc.mapLabelTxt} numberOfLines={1}>{from}</Text>
            </View>
            <Ionicons name="arrow-forward" size={12} color="#999" />
            <View style={sc.mapLabel}>
              <Ionicons name="location" size={11} color="#E84C0D" />
              <Text style={sc.mapLabelTxt} numberOfLines={1}>{to}</Text>
            </View>
          </View>
        </View>

        {/* ── Step dots ── */}
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <StepDots phase={phase} />
        </View>

        {/* ── Main status card ── */}
        <View style={sc.statusCard}>
          {phase === "searching" ? (
            <View style={{ alignItems: "center", paddingVertical: 24, gap: 16 }}>
              <SearchingAnimation color={CAB_COLOR} />
              <View style={{ alignItems: "center", gap: 6 }}>
                <Text style={sc.statusTitle}>{phaseTitle.searching}</Text>
                <Text style={sc.statusSub}>{phaseSub.searching}</Text>
              </View>
              {/* Searching dots */}
              <View style={{ flexDirection: "row", gap: 6 }}>
                {[0, 1, 2].map(i => (
                  <PulseDot key={i} color={CAB_COLOR} size={7} />
                ))}
              </View>
            </View>
          ) : (
            <Animated.View style={{ opacity: fadeAnim }}>
              {/* Phase title */}
              <View style={sc.statusRow}>
                <View style={[sc.statusIcon,
                  phase === "arrived" ? { backgroundColor: CAB_COLOR } : { backgroundColor: CAB_COLOR + "15" }]}>
                  <Ionicons
                    name={phase === "arrived" ? "checkmark-circle" : "car"}
                    size={22}
                    color={phase === "arrived" ? "#fff" : CAB_COLOR}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={sc.statusTitle}>{phaseTitle[phase]}</Text>
                  <Text style={sc.statusSub}>{phaseSub[phase]}</Text>
                </View>
              </View>

              {/* ETA bar */}
              {(phase === "accepted" || phase === "arriving") && (
                <ETABar etaMins={eta} phase={phase} />
              )}

              {/* Driver card */}
              <View style={sc.driverCard}>
                <View style={sc.driverAvatar}>
                  <Text style={{ fontSize: 32 }}>{driver.avatar}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={sc.driverName}>{driver.name}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <Ionicons name="star" size={12} color="#FFB300" />
                    <Text style={sc.driverRating}>{driver.rating} · {driver.trips} trips</Text>
                  </View>
                  <Text style={sc.driverVehicle}>{driver.vehicle}</Text>
                </View>
                {/* Call button */}
                <TouchableOpacity style={[sc.callBtn, { backgroundColor: CAB_COLOR }]}>
                  <Ionicons name="call" size={16} color="#fff" />
                </TouchableOpacity>
                {/* Chat button */}
                <TouchableOpacity style={sc.chatBtn}>
                  <Ionicons name="chatbubble-outline" size={16} color={CAB_COLOR} />
                </TouchableOpacity>
              </View>

              {/* OTP — shown when arrived */}
              {phase === "arrived" && (
                <View style={[sc.otpBox, { borderColor: CAB_COLOR + "40" }]}>
                  <Text style={sc.otpLabel}>Share OTP with driver</Text>
                  <Text style={[sc.otpCode, { color: CAB_COLOR }]}>
                    {Math.floor(1000 + Math.random() * 9000)}
                  </Text>
                </View>
              )}
            </Animated.View>
          )}
        </View>

        {/* ── Trip info card ── */}
        <View style={sc.tripCard}>
          <Text style={sc.tripCardTitle}>Trip Details</Text>
          <View style={sc.tripRow}>
            <View style={[sc.tripDot, { backgroundColor: CAB_COLOR }]} />
            <Text style={sc.tripTxt} numberOfLines={1}>{from}</Text>
          </View>
          <View style={sc.tripDash} />
          <View style={sc.tripRow}>
            <View style={[sc.tripDot, { backgroundColor: "#E84C0D" }]} />
            <Text style={sc.tripTxt} numberOfLines={1}>{to}</Text>
          </View>
          <View style={sc.tripDivider} />
          <View style={sc.tripMetaRow}>
            <View style={sc.tripMeta}>
              <Ionicons name="navigate-outline" size={13} color={CAB_COLOR} />
              <Text style={sc.tripMetaTxt}>{km} km</Text>
            </View>
            <View style={sc.tripMeta}>
              <Ionicons name="time-outline" size={13} color={CAB_COLOR} />
              <Text style={sc.tripMetaTxt}>{eta} min ETA</Text>
            </View>
            <View style={sc.tripMeta}>
              <Ionicons name="cash-outline" size={13} color={CAB_COLOR} />
              <Text style={sc.tripMetaTxt}>₹{fare} est.</Text>
            </View>
          </View>
        </View>

        {/* ── Safety features ── */}
        <View style={sc.safetyRow}>
          {[
            { icon: "shield-checkmark-outline", label: "Share Trip" },
            { icon: "warning-outline",          label: "SOS"        },
            { icon: "star-outline",             label: "Rate Later" },
          ].map((f, i) => (
            <TouchableOpacity key={i} style={sc.safetyBtn}>
              <Ionicons name={f.icon as any} size={20} color={CAB_COLOR} />
              <Text style={sc.safetyLabel}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Cancel (only in searching/accepted) ── */}
        {(phase === "searching" || phase === "accepted") && (
          <TouchableOpacity style={sc.cancelBtn} onPress={() => router.back()}>
            <Text style={sc.cancelTxt}>Cancel Ride</Text>
          </TouchableOpacity>
        )}

        {/* ── Done button (only when arrived) ── */}
        {phase === "arrived" && (
          <TouchableOpacity
            style={[sc.doneBtn, { backgroundColor: CAB_COLOR }]}
            onPress={() => router.push("/(tabs)" as any)}>
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <Text style={sc.doneTxt}>Done · Rate your ride</Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const sc = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: "#F4F4F2" },
  header:       { flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
                  backgroundColor: "#fff", borderBottomWidth: 0.5, borderBottomColor: "#EEE" },
  backBtn:      { width: 36, height: 36, borderRadius: 12, backgroundColor: "#F5F5F5",
                  alignItems: "center", justifyContent: "center" },
  title:        { fontSize: 16, fontWeight: "800", color: "#1C1C1E" },
  sub:          { fontSize: 12, color: "#999", marginTop: 1 },
  phaseBadge:   { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  phaseBadgeTxt:{ color: "#fff", fontSize: 11, fontWeight: "800" },

  // Map
  mapBox:       { backgroundColor: CAB_COLOR + "10", margin: 12, borderRadius: 16,
                  height: 160, overflow: "hidden", position: "relative" },
  mapInner:     { flex: 1, alignItems: "center", justifyContent: "center" },
  routeLine:    { position: "absolute", width: "55%", height: 3, backgroundColor: CAB_COLOR + "40",
                  borderRadius: 2, transform: [{ rotate: "20deg" }] },
  mapDot:       { position: "absolute", width: 22, height: 22, borderRadius: 11,
                  alignItems: "center", justifyContent: "center",
                  shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 },
  cabIcon:      { position: "absolute" },
  mapOverlay:   { position: "absolute", bottom: 0, left: 0, right: 0,
                  flexDirection: "row", alignItems: "center", gap: 6,
                  backgroundColor: "rgba(255,255,255,0.92)", padding: 10,
                  borderTopWidth: 1, borderTopColor: "#EEE" },
  mapLabel:     { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  mapLabelTxt:  { fontSize: 11, fontWeight: "600", color: "#333", flex: 1 },

  // Status card
  statusCard:   { backgroundColor: "#fff", marginHorizontal: 12, marginTop: 12, borderRadius: 16,
                  padding: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  statusRow:    { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  statusIcon:   { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  statusTitle:  { fontSize: 16, fontWeight: "800", color: "#1C1C1E" },
  statusSub:    { fontSize: 12, color: "#888", marginTop: 2 },

  // Driver
  driverCard:   { flexDirection: "row", alignItems: "center", gap: 12,
                  backgroundColor: "#F8F8F8", borderRadius: 14, padding: 12, marginTop: 4 },
  driverAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: CAB_COLOR + "15",
                  alignItems: "center", justifyContent: "center" },
  driverName:   { fontSize: 15, fontWeight: "800", color: "#1C1C1E" },
  driverRating: { fontSize: 12, color: "#888", fontWeight: "600" },
  driverVehicle:{ fontSize: 11, color: CAB_COLOR, fontWeight: "700", marginTop: 2 },
  callBtn:      { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  chatBtn:      { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5,
                  borderColor: CAB_COLOR + "40", alignItems: "center", justifyContent: "center",
                  backgroundColor: CAB_COLOR + "08" },

  // OTP
  otpBox:       { alignItems: "center", marginTop: 14, padding: 14, borderRadius: 14, borderWidth: 1.5,
                  backgroundColor: CAB_COLOR + "05" },
  otpLabel:     { fontSize: 11, color: "#888", fontWeight: "700", marginBottom: 6, letterSpacing: 1 },
  otpCode:      { fontSize: 36, fontWeight: "900", letterSpacing: 8 },

  // Trip card
  tripCard:     { backgroundColor: "#fff", marginHorizontal: 12, marginTop: 12, borderRadius: 16,
                  padding: 16, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  tripCardTitle:{ fontSize: 12, fontWeight: "800", color: "#AAA", letterSpacing: 1, marginBottom: 12 },
  tripRow:      { flexDirection: "row", alignItems: "center", gap: 10 },
  tripDot:      { width: 10, height: 10, borderRadius: 5 },
  tripDash:     { width: 1.5, height: 18, backgroundColor: "#DDD", marginLeft: 4, marginVertical: 3 },
  tripTxt:      { fontSize: 14, fontWeight: "700", color: "#1C1C1E", flex: 1 },
  tripDivider:  { height: 1, backgroundColor: "#F0F0F0", marginVertical: 12 },
  tripMetaRow:  { flexDirection: "row", justifyContent: "space-around" },
  tripMeta:     { flexDirection: "row", alignItems: "center", gap: 5 },
  tripMetaTxt:  { fontSize: 13, fontWeight: "700", color: "#555" },

  // Safety
  safetyRow:    { flexDirection: "row", justifyContent: "space-around",
                  backgroundColor: "#fff", marginHorizontal: 12, marginTop: 12,
                  borderRadius: 16, padding: 16,
                  shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 4, elevation: 1 },
  safetyBtn:    { alignItems: "center", gap: 6 },
  safetyLabel:  { fontSize: 11, fontWeight: "700", color: "#555" },

  // Buttons
  cancelBtn:    { marginHorizontal: 12, marginTop: 12, paddingVertical: 14, borderRadius: 14,
                  borderWidth: 1.5, borderColor: "#EEE", backgroundColor: "#fff", alignItems: "center" },
  cancelTxt:    { fontSize: 14, fontWeight: "700", color: "#E84C0D" },
  doneBtn:      { flexDirection: "row", alignItems: "center", justifyContent: "center",
                  gap: 8, marginHorizontal: 12, marginTop: 12, paddingVertical: 15,
                  borderRadius: 16 },
  doneTxt:      { color: "#fff", fontWeight: "900", fontSize: 15 },
});

const et = StyleSheet.create({
  wrap:    { marginTop: 12, backgroundColor: "#F1F8F1", borderRadius: 12, padding: 12 },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  label:   { fontSize: 12, fontWeight: "700", color: "#555" },
  time:    { fontSize: 20, fontWeight: "900" },
  bar:     { height: 5, backgroundColor: "#E0E0E0", borderRadius: 3, overflow: "hidden" },
  fill:    { height: 5, borderRadius: 3 },
});

const sd = StyleSheet.create({
  row:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          backgroundColor: "#fff", borderRadius: 16, padding: 16,
          shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  dot:  { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  lbl:  { fontSize: 9, fontWeight: "600", color: "#AAA", textAlign: "center", maxWidth: 56 },
  line: { flex: 1, height: 2, backgroundColor: "#E0E0E0", marginHorizontal: 4, marginBottom: 14 },
});
