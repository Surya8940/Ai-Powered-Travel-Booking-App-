import { db } from "./firebase";
import { auth } from "./firebase";
import {
  collection, addDoc, updateDoc, doc,
  serverTimestamp, setDoc, getDocs, query, where, deleteDoc
} from "firebase/firestore";

// ── Get current user ID ───────────────────────────────────────────────────────
function getCurrentUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("No user logged in");
  return user.uid;
}

// ── Save booking to Firebase ──────────────────────────────────────────────────
export async function saveBookingToFirebase(categoryKey: string, booking: any) {
  try {
    const userId = getCurrentUserId();
    await setDoc(doc(db, "bookings", booking.id), {
      ...booking,
      category:  categoryKey,
      syncedAt:  serverTimestamp(),
      userId,                        // ✅ real UID
    });
    console.log("✅ Booking saved to Firebase:", booking.pnr);
  } catch (e) {
    console.log("❌ Firebase booking save failed:", e);
  }
}

// ── Update booking status in Firebase ────────────────────────────────────────
export async function updateBookingStatusInFirebase(bookingId: string, status: string) {
  try {
    await updateDoc(doc(db, "bookings", bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
    console.log("✅ Booking status updated:", bookingId, status);
  } catch (e) {
    console.log("❌ Firebase status update failed:", e);
  }
}

// ── Save AI trip to Firebase ──────────────────────────────────────────────────
export async function saveAITripToFirebase(trip: any) {
  try {
    const userId = getCurrentUserId();
    await setDoc(doc(db, "ai_trips", trip.id), {
      id:          trip.id,
      title:       trip.title,
      destination: trip.title.split("-Day ")[1] ?? trip.title,
      days:        trip.days,
      tags:        trip.tags,
      planned:     trip.planned,
      emoji:       trip.emoji,
      syncedAt:    serverTimestamp(),
      userId,                        // ✅ real UID
    });
    console.log("✅ AI Trip saved to Firebase:", trip.title);
  } catch (e) {
    console.log("❌ Firebase trip save failed:", e);
  }
}

// ── Delete AI trip from Firebase ─────────────────────────────────────────────
export async function deleteAITripFromFirebase(tripId: string) {
  try {
    await deleteDoc(doc(db, "ai_trips", tripId));
    console.log("✅ AI Trip deleted from Firebase:", tripId);
  } catch (e) {
    console.log("❌ Firebase trip delete failed:", e);
  }
}

// ── Save user profile to Firebase ────────────────────────────────────────────
export async function saveProfileToFirebase(profile: any) {
  try {
    const userId = getCurrentUserId();
    await setDoc(doc(db, "users", userId), {    // ✅ real UID as doc ID
      ...profile,
      userId,
      syncedAt: serverTimestamp(),
    });
    console.log("✅ Profile saved to Firebase");
  } catch (e) {
    console.log("❌ Firebase profile save failed:", e);
  }
}

// ── Fetch bookings for current user ──────────────────────────────────────────
export async function fetchUserBookings() {
  try {
    const userId = getCurrentUserId();
    const q = query(collection(db, "bookings"), where("userId", "==", userId));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.log("❌ Fetch bookings failed:", e);
    return [];
  }
}

// ── Fetch AI trips for current user ──────────────────────────────────────────
export async function fetchUserAITrips() {
  try {
    const userId = getCurrentUserId();
    const q = query(collection(db, "ai_trips"), where("userId", "==", userId));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (e) {
    console.log("❌ Fetch AI trips failed:", e);
    return [];
  }
}