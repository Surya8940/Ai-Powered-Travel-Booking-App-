import React, { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useTripsStore } from "../../store/tripsStore";

const DARK     = "#1C1C1E";
const ID_TYPES = ["Aadhaar", "PAN", "Passport", "Voter ID", "Driving License"];

type Person = {
  firstName: string;
  lastName:  string;
  gender:    "Male" | "Female" | "Other";
  age:       string;
};

// ─── Single Person Card ───────────────────────────────────────────────────────
function PersonCard({ index, total, color, data, onChange, label, seatLabel }: {
  index: number; total: number; color: string;
  data: Person; onChange: (f: keyof Person, v: string) => void;
  label: string; seatLabel?: string;
}) {
  return (
    <View style={s.card}>
      <View style={[s.cardHead, { backgroundColor: color + "15" }]}>
        <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between" }}>
          <View style={[s.badge, { backgroundColor: color }]}>
            <Ionicons name="person" size={12} color="#fff" />
            <Text style={s.badgeTxt}>{label} {index + 1}{total > 1 ? ` of ${total}` : ""}</Text>
          </View>
          {seatLabel ? (
            <View style={[s.seatChip, { backgroundColor: color }]}>
              <Ionicons name="grid-outline" size={11} color="#fff" />
              <Text style={s.seatChipTxt}>Seat {seatLabel}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={s.cardBody}>
        <View style={s.nameRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.lbl}>FIRST NAME *</Text>
            <View style={s.inputBox}>
              <Ionicons name="person-outline" size={13} color="#ccc" style={s.ico} />
              <TextInput style={s.inp} placeholder="First name" placeholderTextColor="#ccc"
                value={data.firstName} onChangeText={v => onChange("firstName", v)} />
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.lbl}>LAST NAME *</Text>
            <View style={s.inputBox}>
              <Ionicons name="person-outline" size={13} color="#ccc" style={s.ico} />
              <TextInput style={s.inp} placeholder="Last name" placeholderTextColor="#ccc"
                value={data.lastName} onChangeText={v => onChange("lastName", v)} />
            </View>
          </View>
        </View>
        <Text style={[s.lbl, { marginBottom: 8 }]}>GENDER *</Text>
        <View style={s.genderRow}>
          {(["Male", "Female", "Other"] as const).map(g => (
            <TouchableOpacity key={g}
              style={[s.genderBtn, data.gender === g && { backgroundColor: color, borderColor: color }]}
              onPress={() => onChange("gender", g)}>
              <Text style={[s.genderTxt, data.gender === g && { color: "#fff" }]}>
                {g === "Male" ? "♂  Male" : g === "Female" ? "♀  Female" : "⊙  Other"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[s.lbl, { marginTop: 14, marginBottom: 8 }]}>AGE *</Text>
        <View style={[s.inputBox, { width: "42%" }]}>
          <Ionicons name="calendar-outline" size={13} color="#ccc" style={s.ico} />
          <TextInput style={s.inp} placeholder="e.g. 28" placeholderTextColor="#ccc"
            keyboardType="number-pad" maxLength={3}
            value={data.age} onChangeText={v => onChange("age", v.replace(/[^0-9]/g, ""))} />
        </View>
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BookingConfirmScreen() {
  const p = useLocalSearchParams<{
    type?: string; icon?: string; color?: string;
    title?: string; subtitle?: string;
    price?: string; pricePerPerson?: string;
    pax?: string; rooms?: string; nights?: string;
    from?: string; to?: string; date?: string;
    seatNumbers?: string; bookingType?: string;
  }>();

  // ── Store ──
  const addBooking = useTripsStore(s => s.addBooking);

  const color    = p.color ?? "#3F51B5";
  const isHotel  = (p.type ?? p.bookingType) === "hotel";
  const isBus    = p.type === "bus";
  const isCab    = p.type === "cab";

  const paxNum    = Math.max(1, parseInt(p.pax    ?? "1", 10) || 1);
  const roomsNum  = Math.max(1, parseInt(p.rooms  ?? "1", 10) || 1);
  const nightsNum = Math.max(1, parseInt(p.nights ?? "1", 10) || 1);

  const totalPrice   = parseInt(p.price ?? "0", 10);
  const pricePerUnit = parseInt(p.pricePerPerson ?? String(totalPrice), 10);
  const taxRate      = isHotel ? 0.12 : 0.05;
  const taxes        = Math.round(totalPrice * taxRate);
  const grandTotal   = totalPrice + taxes;

  const seatLabels = p.seatNumbers
    ? p.seatNumbers.split(",").map(x => x.trim()).filter(Boolean)
    : [];

  const personLabel = isHotel ? "Guest" : "Passenger";

  // ── State ──────────────────────────────────────────────────────────
  const [persons, setPersons] = useState<Person[]>(
    Array.from({ length: paxNum }, () => ({ firstName:"", lastName:"", gender:"Male" as const, age:"" }))
  );
  React.useEffect(() => {
    setPersons(Array.from({ length: paxNum }, () => ({ firstName:"", lastName:"", gender:"Male" as const, age:"" })));
  }, [paxNum]);

  const updatePerson = (idx: number, field: keyof Person, value: string) =>
    setPersons(prev => { const next=[...prev]; next[idx]={...next[idx],[field]:value}; return next; });

  const [email,  setEmail]  = useState("");
  const [phone,  setPhone]  = useState("");
  const [idType, setIdType] = useState("Aadhaar");
  const [idNum,  setIdNum]  = useState("");

  // ── Validate ──────────────────────────────────────────────────────
  const validate = () => {
    for (let i = 0; i < paxNum; i++) {
      const ps = persons[i];
      if (!ps.firstName.trim() || !ps.lastName.trim()) {
        Alert.alert("Missing Info", `Enter full name for ${personLabel} ${i + 1}.`); return false;
      }
      if (!ps.age.trim()) {
        Alert.alert("Missing Info", `Enter age for ${personLabel} ${i + 1}.`); return false;
      }
      const age = parseInt(ps.age, 10);
      if (isNaN(age) || age < 1 || age > 110) {
        Alert.alert("Invalid Age", `Valid age required for ${personLabel} ${i + 1}.`); return false;
      }
    }
    if (!email.trim() || !phone.trim()) {
      Alert.alert("Missing Info", "Please fill contact details."); return false;
    }
    if (!idNum.trim()) {
      Alert.alert("Missing Info", "Please enter your ID number."); return false;
    }
    return true;
  };

  // ── Confirm & Save ALL details to store ───────────────────────────
  const handleConfirm = () => {
    if (!validate()) return;

    // Build passenger summary string
    const passengerSummary = persons
      .map((ps, i) => `${i+1}. ${ps.firstName} ${ps.lastName} · ${ps.gender} · Age ${ps.age}`)
      .join("\n");

    // Build seat info
    const seatInfo = isBus && seatLabels.length
      ? `Seats: ${seatLabels.join(", ")}`
      : isHotel
      ? `${roomsNum} Room${roomsNum>1?"s":""} · ${nightsNum} Night${nightsNum>1?"s":""}`
      : `${paxNum} ${personLabel}${paxNum>1?"s":""}`;

    // ── Determine store category key ──
    const categoryKey =
      p.type === "flight" ? "flights" :
      p.type === "train"  ? "trains"  :
      p.type === "bus"    ? "buses"   :
      p.type === "cab"    ? "cabs"    :
      (p.type === "hotel" || p.bookingType === "hotel") ? "hotels" :
      "flights";

    // ── Build rich seat/detail string ──
    const detailStr = [
      seatInfo,
      `${idType}: ${idNum}`,
    ].join(" · ");

    // ── Build rich carrier string with all passenger names ──
    const passengerNames = persons
      .map(ps => `${ps.firstName} ${ps.lastName}`)
      .join(", ");

    const carrierStr = p.title ?? "";

    // ── Save to store with ALL details ──
    addBooking(categoryKey, {
      id:      Date.now().toString(),
      route:   p.subtitle ? `${p.from ?? ""} → ${p.to ?? p.subtitle ?? ""}` : (p.from && p.to ? `${p.from} → ${p.to}` : p.subtitle ?? ""),
      carrier: carrierStr,
      status:  "upcoming",
      date:    p.date ?? "",
      time:    "",
      pnr:     `${categoryKey.substring(0,2).toUpperCase()}${Date.now().toString().slice(-7)}`,
      price:   `₹${grandTotal.toLocaleString()}`,
      // ── Seat field now stores ALL passenger details ──
      seat: [
        seatInfo,
        passengerNames,
        `📧 ${email}  📱 ${phone}`,
        `${idType}: ${idNum}`,
      ].join("\n"),
      actions: ["View Ticket", "Cancel"] as [string, string],
      // Extra fields for full display
      passengers:   persons.map(ps => ({
        name:   `${ps.firstName} ${ps.lastName}`,
        gender: ps.gender,
        age:    ps.age,
      })),
      contact: { email, phone },
      idProof: { type: idType, number: idNum },
      grandTotal,
      taxes,
    } as any);

    // ── Success message ──
    let msg = "";
    if (isHotel) {
      msg = `${roomsNum} room${roomsNum>1?"s":""} · ${nightsNum} night${nightsNum>1?"s":""} · ${paxNum} guest${paxNum>1?"s":""}\n${p.subtitle ?? ""}`;
    } else if (isBus) {
      msg = `${paxNum} seat${paxNum>1?"s":""} confirmed${seatLabels.length ? ` (${seatLabels.join(", ")})` : ""}.\n${p.subtitle ?? ""}`;
    } else {
      msg = `${paxNum} ${personLabel.toLowerCase()}${paxNum>1?"s":""} booked.\n${p.subtitle ?? ""}`;
    }

    Alert.alert("Booking Confirmed! 🎉", msg, [
      { text: "Done", onPress: () => router.push("/(tabs)/my-trips" as any) }
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F4F2" }} edges={["top"]}>

      {/* ── Top bar ── */}
      <View style={[s.topBar, { backgroundColor: color }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={s.topTitle}>Complete Booking</Text>
          <Text style={s.topSub}>{p.title ?? ""}</Text>
        </View>
        <Ionicons name={(p.icon as any) ?? "airplane"} size={26} color="rgba(255,255,255,0.65)" />
      </View>

      {/* ── Journey strip ── */}
      <View style={[s.strip, { borderColor: color + "30" }]}>
        <Ionicons name="location-outline" size={13} color={color} />
        <Text style={s.stripTxt}>{p.from ?? p.subtitle ?? ""}</Text>
        {p.to ? (
          <>
            <Ionicons name="arrow-forward" size={12} color="#bbb" />
            <Ionicons name="location-outline" size={13} color={color} />
            <Text style={s.stripTxt}>{p.to}</Text>
          </>
        ) : null}
        <Ionicons name="calendar-outline" size={12} color="#999" style={{ marginLeft: 6 }} />
        <Text style={s.stripTxt}>{p.date ?? ""}</Text>
        <View style={[s.priceChip, { backgroundColor: color }]}>
          <Text style={s.priceChipTxt}>₹{grandTotal.toLocaleString()}</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* ── Count banner ── */}
          <View style={[s.banner, { backgroundColor: color + "15", borderColor: color + "35" }]}>
            <Ionicons name={isHotel ? "bed" : isBus ? "bus" : "people"} size={16} color={color} />
            <Text style={[s.bannerTxt, { color }]}>
              {isHotel
                ? `${roomsNum} Room${roomsNum>1?"s":""} · ${nightsNum} Night${nightsNum>1?"s":""} · ${paxNum} Guest${paxNum>1?"s":""} — fill details below`
                : isBus
                ? `${paxNum} Seat${paxNum>1?"s":""}${seatLabels.length ? ` (${seatLabels.join(", ")})` : ""} — fill details for each passenger`
                : `${paxNum} ${personLabel}${paxNum>1?"s":""} — fill details for each traveller`}
            </Text>
          </View>

          {/* ── Person cards ── */}
          {persons.map((ps, idx) => (
            <PersonCard key={idx} index={idx} total={paxNum} color={color}
              data={ps} label={personLabel}
              seatLabel={isBus && seatLabels[idx] ? seatLabels[idx] : undefined}
              onChange={(field, value) => updatePerson(idx, field, value)} />
          ))}

          {/* ── Contact Details ── */}
          <View style={s.card}>
            <View style={[s.cardHead, { backgroundColor: color + "15" }]}>
              <View style={[s.badge, { backgroundColor: color }]}>
                <Ionicons name="call-outline" size={12} color="#fff" />
                <Text style={s.badgeTxt}>Contact Details</Text>
              </View>
            </View>
            <View style={s.cardBody}>
              <Text style={s.lbl}>EMAIL ADDRESS *</Text>
              <View style={[s.inputBox, { marginBottom: 14 }]}>
                <Ionicons name="mail-outline" size={13} color="#ccc" style={s.ico} />
                <TextInput style={s.inp} placeholder="rahul@email.com" placeholderTextColor="#ccc"
                  keyboardType="email-address" autoCapitalize="none"
                  value={email} onChangeText={setEmail} />
              </View>
              <Text style={s.lbl}>PHONE NUMBER *</Text>
              <View style={s.inputBox}>
                <Ionicons name="call-outline" size={13} color="#ccc" style={s.ico} />
                <TextInput style={s.inp} placeholder="9876543210" placeholderTextColor="#ccc"
                  keyboardType="phone-pad" maxLength={10}
                  value={phone} onChangeText={setPhone} />
              </View>
            </View>
          </View>

          {/* ── ID Proof ── */}
          <View style={s.card}>
            <View style={[s.cardHead, { backgroundColor: color + "15" }]}>
              <View style={[s.badge, { backgroundColor: color }]}>
                <Ionicons name="card-outline" size={12} color="#fff" />
                <Text style={s.badgeTxt}>ID Proof (Lead {personLabel})</Text>
              </View>
            </View>
            <View style={s.cardBody}>
              <Text style={s.lbl}>ID TYPE *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {ID_TYPES.map(id => (
                    <TouchableOpacity key={id}
                      style={[s.chip, idType === id && { backgroundColor: color, borderColor: color }]}
                      onPress={() => setIdType(id)}>
                      <Text style={[s.chipTxt, idType === id && { color: "#fff" }]}>{id}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
              <Text style={s.lbl}>ID NUMBER *</Text>
              <View style={s.inputBox}>
                <Ionicons name="document-text-outline" size={13} color="#ccc" style={s.ico} />
                <TextInput style={s.inp} placeholder="Enter ID number" placeholderTextColor="#ccc"
                  autoCapitalize="characters"
                  value={idNum} onChangeText={setIdNum} />
              </View>
            </View>
          </View>

          {/* ── Price Summary ── */}
          <View style={[s.card, { padding: 16 }]}>
            <Text style={s.secTitle}>Price Summary</Text>
            {isHotel ? (
              <>
                <View style={s.priceRow}>
                  <Text style={s.priceLabel}>₹{pricePerUnit.toLocaleString()} × {nightsNum} night{nightsNum>1?"s":""}</Text>
                  <Text style={s.priceVal}>₹{(pricePerUnit * nightsNum).toLocaleString()}</Text>
                </View>
                {roomsNum > 1 && (
                  <View style={s.priceRow}>
                    <Text style={s.priceLabel}>× {roomsNum} room{roomsNum>1?"s":""}</Text>
                    <Text style={s.priceVal}>₹{totalPrice.toLocaleString()}</Text>
                  </View>
                )}
                <View style={s.priceRow}>
                  <Text style={s.priceLabel}>GST (12%)</Text>
                  <Text style={s.priceVal}>₹{taxes.toLocaleString()}</Text>
                </View>
              </>
            ) : (
              <>
                <View style={s.priceRow}>
                  <Text style={s.priceLabel}>
                    {paxNum > 1
                      ? `₹${pricePerUnit.toLocaleString()} × ${paxNum} ${isBus ? "seat" : personLabel.toLowerCase()}${paxNum>1?"s":""}`
                      : "Base fare"}
                  </Text>
                  <Text style={s.priceVal}>₹{totalPrice.toLocaleString()}</Text>
                </View>
                <View style={s.priceRow}>
                  <Text style={s.priceLabel}>Taxes & fees (5%)</Text>
                  <Text style={s.priceVal}>₹{taxes.toLocaleString()}</Text>
                </View>
              </>
            )}
            <View style={[s.priceRow, s.totalRow]}>
              <Text style={s.totalLabel}>Total Amount</Text>
              <Text style={[s.totalVal, { color }]}>₹{grandTotal.toLocaleString()}</Text>
            </View>
          </View>

          {/* ── Confirm ── */}
          <TouchableOpacity style={[s.confirmBtn, { backgroundColor: color }]}
            onPress={handleConfirm} activeOpacity={0.85}>
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <Text style={s.confirmTxt}>Confirm & Pay</Text>
            <Ionicons name="arrow-forward" size={14} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  topBar:       { flexDirection:"row", alignItems:"center", paddingHorizontal:16, paddingTop:12, paddingBottom:14 },
  backBtn:      { width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" },
  topTitle:     { color:"#fff", fontSize:16, fontWeight:"800" },
  topSub:       { color:"rgba(255,255,255,0.75)", fontSize:11, marginTop:2 },
  strip:        { flexDirection:"row", alignItems:"center", flexWrap:"wrap", gap:5, paddingHorizontal:14, paddingVertical:10, backgroundColor:"#fff", borderBottomWidth:1 },
  stripTxt:     { fontSize:12, fontWeight:"600", color:DARK },
  priceChip:    { marginLeft:"auto", borderRadius:20, paddingHorizontal:12, paddingVertical:4 },
  priceChipTxt: { color:"#fff", fontSize:13, fontWeight:"800" },
  banner:       { flexDirection:"row", alignItems:"center", gap:8, borderWidth:1, borderRadius:12, padding:12, marginBottom:16 },
  bannerTxt:    { fontSize:13, fontWeight:"700", flex:1 },
  card:         { backgroundColor:"#fff", borderRadius:16, marginBottom:14, shadowColor:"#000", shadowOpacity:0.05, shadowRadius:8, elevation:2, overflow:"hidden" },
  cardHead:     { paddingHorizontal:14, paddingVertical:10 },
  cardBody:     { padding:14, paddingTop:8 },
  badge:        { flexDirection:"row", alignItems:"center", gap:6, alignSelf:"flex-start", borderRadius:20, paddingHorizontal:12, paddingVertical:5 },
  badgeTxt:     { color:"#fff", fontSize:12, fontWeight:"800" },
  seatChip:     { flexDirection:"row", alignItems:"center", gap:4, borderRadius:20, paddingHorizontal:10, paddingVertical:4 },
  seatChipTxt:  { color:"#fff", fontSize:11, fontWeight:"800" },
  nameRow:      { flexDirection:"row", gap:10, marginBottom:14 },
  lbl:          { fontSize:9, fontWeight:"800", color:"#AAA", letterSpacing:1.2, marginBottom:6 },
  inputBox:     { flexDirection:"row", alignItems:"center", backgroundColor:"#F8F8F8", borderRadius:10, borderWidth:1, borderColor:"#EBEBEB", paddingHorizontal:10, paddingVertical:11 },
  ico:          { marginRight:7 },
  inp:          { flex:1, fontSize:14, color:DARK, fontWeight:"600" },
  genderRow:    { flexDirection:"row", gap:8 },
  genderBtn:    { flex:1, paddingVertical:9, borderRadius:20, borderWidth:1.5, borderColor:"#DDD", alignItems:"center", backgroundColor:"#F8F8F8" },
  genderTxt:    { fontSize:12, fontWeight:"700", color:"#666" },
  chip:         { paddingHorizontal:13, paddingVertical:8, borderRadius:20, borderWidth:1.5, borderColor:"#DDD", backgroundColor:"#F5F5F5" },
  chipTxt:      { fontSize:12, fontWeight:"700", color:"#555" },
  secTitle:     { fontSize:14, fontWeight:"800", color:DARK, marginBottom:14 },
  priceRow:     { flexDirection:"row", justifyContent:"space-between", marginBottom:10 },
  priceLabel:   { fontSize:13, color:"#888" },
  priceVal:     { fontSize:13, fontWeight:"700", color:DARK },
  totalRow:     { borderTopWidth:1, borderTopColor:"#F0F0F0", paddingTop:12, marginTop:4 },
  totalLabel:   { fontSize:15, fontWeight:"800", color:DARK },
  totalVal:     { fontSize:19, fontWeight:"900" },
  confirmBtn:   { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:8, borderRadius:16, paddingVertical:15, marginBottom:8 },
  confirmTxt:   { color:"#fff", fontSize:16, fontWeight:"900", flex:1, textAlign:"center" },
});
