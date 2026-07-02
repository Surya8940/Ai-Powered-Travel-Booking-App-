// FeedbackSection.tsx — Self-contained standalone screen

import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet,
  Modal, TextInput, Animated, Alert, ScrollView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { db, auth } from "../../services/firebase";
import {
  collection, addDoc, getDocs, deleteDoc,
  doc, query, where, serverTimestamp, orderBy,
} from "firebase/firestore";

const PRIMARY = "#E84C0D";
const STORAGE_KEY = "user_feedbacks";
const USER_NAME_KEY = "user_name";

export type FeedbackItem = {
  id: string;
  rating: number;
  text: string;
  date: string;
};

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, marginVertical: 10, justifyContent: "center" }}>
      {[1, 2, 3, 4, 5].map(i => (
        <TouchableOpacity key={i} onPress={() => onChange(i)}>
          <Ionicons
            name={i <= value ? "star" : "star-outline"}
            size={34}
            color={i <= value ? "#FFB300" : "#ddd"}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

function ratingLabel(r: number) {
  return r === 0 ? "Tap a star to rate"
    : r === 1 ? "😞 Poor"
    : r === 2 ? "😐 Fair"
    : r === 3 ? "🙂 Good"
    : r === 4 ? "😊 Very Good"
    : "🤩 Excellent!";
}

function ratingEmoji(r: number) {
  return r <= 1 ? "😞" : r === 2 ? "😐" : r === 3 ? "🙂" : r === 4 ? "😊" : "🤩";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export default function FeedbackSection() {
  const [feedbacks, setFeedbacks]       = useState<FeedbackItem[]>([]);
  const [userName, setUserName]         = useState("User");
  const [showModal, setShowModal]       = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);
  const [rating, setRating]             = useState(0);
  const [text, setText]                 = useState("");
  const [submitting, setSubmitting]     = useState(false);

  const tyScale = useRef(new Animated.Value(0.8)).current;
  const tyFade  = useRef(new Animated.Value(0)).current;

  // ✅ Load feedbacks — first from Firestore, fallback to AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const name = await AsyncStorage.getItem(USER_NAME_KEY);
        if (name) setUserName(name);

        const user = auth.currentUser;
        if (user) {
          // Load from Firestore filtered by userId
          const q = query(
            collection(db, "feedback"),
            where("userId", "==", user.uid),
            orderBy("createdAt", "desc")
          );
          const snap = await getDocs(q);
          if (!snap.empty) {
            const items: FeedbackItem[] = snap.docs.map(d => ({
              id:     d.id,
              rating: d.data().rating,
              text:   d.data().text ?? "",
              date:   d.data().date ?? new Date().toISOString(),
            }));
            setFeedbacks(items);
            return;
          }
        }

        // Fallback to AsyncStorage
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setFeedbacks(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to load feedbacks", e);
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setFeedbacks(JSON.parse(stored));
      }
    })();
  }, []);

  const saveLocally = async (items: FeedbackItem[]) => {
    setFeedbacks(items);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  };

  const openThankYou = () => {
    setShowThankYou(true);
    tyScale.setValue(0.8);
    tyFade.setValue(0);
    Animated.parallel([
      Animated.spring(tyScale, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(tyFade,  { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  // ✅ Submit to Firestore + AsyncStorage
  const submitFeedback = async () => {
    if (rating === 0) { Alert.alert("Please select a rating first"); return; }
    setSubmitting(true);
    try {
      const user = auth.currentUser;
      const newDate = new Date().toISOString();
      let docId = Date.now().toString();

      if (user) {
        // ✅ Save to Firestore with userId
        const docRef = await addDoc(collection(db, "feedback"), {
          userId:    user.uid,
          userEmail: user.email ?? "",
          userName:  user.displayName ?? userName,
          rating,
          text:      text.trim(),
          date:      newDate,
          createdAt: serverTimestamp(),
        });
        docId = docRef.id;
        console.log("✅ Feedback saved to Firestore:", docRef.id);
      }

      const newItem: FeedbackItem = {
        id:     docId,
        rating,
        text:   text.trim(),
        date:   newDate,
      };

      await saveLocally([newItem, ...feedbacks]);
      setShowModal(false);
      setRating(0);
      setText("");
      setTimeout(() => openThankYou(), 300);
    } catch (e) {
      console.error("❌ Feedback submit failed:", e);
      // Still save locally even if Firebase fails
      const newItem: FeedbackItem = {
        id:     Date.now().toString(),
        rating,
        text:   text.trim(),
        date:   new Date().toISOString(),
      };
      await saveLocally([newItem, ...feedbacks]);
      setShowModal(false);
      setRating(0);
      setText("");
      setTimeout(() => openThankYou(), 300);
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Delete from Firestore + AsyncStorage
  const deleteFeedback = (id: string) => {
    Alert.alert("Delete Feedback", "Remove this feedback?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            const user = auth.currentUser;
            if (user) {
              await deleteDoc(doc(db, "feedback", id));
              console.log("✅ Feedback deleted from Firestore:", id);
            }
          } catch (e) {
            console.error("❌ Firestore delete failed:", e);
          }
          await saveLocally(feedbacks.filter(f => f.id !== id));
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* ── Fixed Top Header Bar ── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#1C1C1E" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💬 Feedback</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Ionicons name="add" size={14} color="#fff" />
          <Text style={styles.addBtnText}>Add Feedback</Text>
        </TouchableOpacity>
      </View>

      {/* ── Content ── */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: "#F2F2F7" }}
      >
        {feedbacks.length === 0 && (
          <TouchableOpacity style={styles.emptyCard} onPress={() => setShowModal(true)}>
            <Ionicons name="chatbubble-ellipses-outline" size={40} color="#ccc" />
            <Text style={styles.emptyTitle}>Share your experience</Text>
            <Text style={styles.emptySub}>Help us improve the AI Travel App</Text>
            <View style={styles.emptyBtn}>
              <Ionicons name="add" size={14} color="#fff" />
              <Text style={styles.emptyBtnText}>Add Feedback</Text>
            </View>
          </TouchableOpacity>
        )}

        {feedbacks.map((fb, i) => (
          <View key={fb.id} style={[styles.fbCard, i > 0 && { marginTop: 10 }]}>
            <View style={styles.fbTop}>
              <Text style={styles.fbEmoji}>{ratingEmoji(fb.rating)}</Text>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", gap: 3, marginBottom: 3 }}>
                  {[1, 2, 3, 4, 5].map(s => (
                    <Ionicons key={s} name={s <= fb.rating ? "star" : "star-outline"}
                      size={14} color={s <= fb.rating ? "#FFB300" : "#ddd"} />
                  ))}
                </View>
                <Text style={styles.fbRatingLabel}>{ratingLabel(fb.rating)}</Text>
                {fb.text ? <Text style={styles.fbText}>"{fb.text}"</Text> : null}
                <Text style={styles.fbDate}>📅 {formatDate(fb.date)}</Text>
              </View>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteFeedback(fb.id)}>
                <Ionicons name="trash-outline" size={15} color="#E24B4A" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {feedbacks.length > 0 && (
          <TouchableOpacity style={styles.addMoreBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add-circle-outline" size={16} color={PRIMARY} />
            <Text style={styles.addMoreText}>Add another feedback</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* ── Add Feedback Modal ── */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={22} color="#666" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Rate your experience</Text>
            <Text style={styles.modalSub}>How would you rate the AI Travel App?</Text>
            <StarRating value={rating} onChange={setRating} />
            <Text style={styles.ratingLabel}>{ratingLabel(rating)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Tell us more... (optional)"
              placeholderTextColor="#bbb"
              value={text}
              onChangeText={setText}
              multiline
              maxLength={200}
            />
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={submitFeedback}
              activeOpacity={0.85}
              disabled={submitting}>
              <Ionicons name="send" size={16} color="#fff" />
              <Text style={styles.submitBtnText}>
                {submitting ? "Submitting..." : "Submit Feedback"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Thank You Modal ── */}
      <Modal visible={showThankYou} transparent animationType="none">
        <View style={styles.overlay}>
          <Animated.View style={[styles.tyCard, { opacity: tyFade, transform: [{ scale: tyScale }] }]}>
            <Text style={styles.tyEmoji}>🙏</Text>
            <Text style={styles.tyTitle}>Thank you, {userName}!</Text>
            <Text style={styles.tyDesc}>
              Your feedback helps us build a better AI Travel experience for everyone.
            </Text>
            <View style={{ flexDirection: "row", gap: 6, marginBottom: 24 }}>
              {[1, 2, 3, 4, 5].map(s => (
                <Ionicons key={s} name={s <= rating ? "star" : "star-outline"}
                  size={24} color={s <= rating ? "#FFB300" : "#eee"} />
              ))}
            </View>
            <TouchableOpacity style={styles.tyCloseBtn} onPress={() => setShowThankYou(false)}>
              <Text style={styles.tyCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", paddingHorizontal: 16,
    paddingVertical: 12, borderBottomWidth: 1,
    borderBottomColor: "#EFEFEF", gap: 10,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#F5F5F5", alignItems: "center", justifyContent: "center",
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: "800", color: "#1C1C1E" },
  addBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: PRIMARY, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  addBtnText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  scrollContent: { padding: 16, paddingBottom: 48 },
  emptyCard: {
    backgroundColor: "#fff", borderRadius: 18, padding: 32,
    alignItems: "center", gap: 10,
    borderWidth: 1.5, borderColor: "#E5E5E5", borderStyle: "dashed", marginTop: 16,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#555" },
  emptySub: { fontSize: 13, color: "#aaa", textAlign: "center" },
  emptyBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: PRIMARY, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 9, marginTop: 6,
  },
  emptyBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  fbCard: {
    backgroundColor: "#fff", borderRadius: 16, padding: 14,
    shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  fbTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  fbEmoji: { fontSize: 26, marginTop: 2 },
  fbRatingLabel: { fontSize: 13, fontWeight: "700", color: "#333", marginBottom: 4 },
  fbText: { fontSize: 13, color: "#666", fontStyle: "italic", marginBottom: 4 },
  fbDate: { fontSize: 11, color: "#bbb" },
  deleteBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "#FFF0F0", alignItems: "center", justifyContent: "center",
  },
  addMoreBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, marginTop: 12, paddingVertical: 14,
    backgroundColor: "#fff", borderRadius: 14,
    borderWidth: 1, borderColor: "#FFD0C0",
  },
  addMoreText: { color: PRIMARY, fontSize: 13, fontWeight: "700" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: "#fff", borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 44,
  },
  closeBtn: { alignSelf: "flex-end", marginBottom: 4 },
  modalTitle: { fontSize: 20, fontWeight: "800", color: "#1C1C1E", marginBottom: 4 },
  modalSub: { fontSize: 13, color: "#888" },
  ratingLabel: { fontSize: 15, color: "#555", fontWeight: "700", textAlign: "center", marginBottom: 4 },
  textInput: {
    backgroundColor: "#F7F7F5", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    fontSize: 14, color: "#333",
    marginTop: 12, marginBottom: 16,
    borderWidth: 1, borderColor: "#E5E5E5",
    height: 90, textAlignVertical: "top",
  },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: PRIMARY, borderRadius: 14, paddingVertical: 15,
  },
  submitBtnText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  tyCard: {
    backgroundColor: "#fff", borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 32, paddingBottom: 52, alignItems: "center",
  },
  tyEmoji: { fontSize: 64, marginBottom: 14 },
  tyTitle: { fontSize: 22, fontWeight: "800", color: "#1C1C1E", marginBottom: 8, textAlign: "center" },
  tyDesc: { fontSize: 14, color: "#666", lineHeight: 22, textAlign: "center", marginBottom: 18 },
  tyCloseBtn: { backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 48, paddingVertical: 14 },
  tyCloseBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
