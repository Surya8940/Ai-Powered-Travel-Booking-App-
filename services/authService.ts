import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth, db } from "./firebase";
import { useTripsStore } from "../store/tripsStore";

// ── Helper: save profile locally so screens like My Account load instantly ──
async function cacheProfileLocally(profile: any) {
  try {
    await AsyncStorage.setItem("user_profile", JSON.stringify(profile));
  } catch (e) {
    console.log("⚠️ Could not cache profile locally:", e);
  }
}

// ── Sign Up ──────────────────────────────────────────────────────────────────
export async function signUp(name: string, email: string, password: string) {
  // ✅ Wipe any leftover trips/bookings from a previous session on this device
  // BEFORE creating the new account, so nothing from a prior user can bleed in.
  useTripsStore.getState().clearTrips();

  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });

  const profile = {
    uid:   cred.user.uid,
    name,
    email,
  };

  await setDoc(doc(db, "users", cred.user.uid), {
    ...profile,
    createdAt: serverTimestamp(),
  });

  // ✅ Save locally too, so My Account / profile screens show data immediately
  await cacheProfileLocally(profile);

  return cred.user;
}

// ── Sign In ──────────────────────────────────────────────────────────────────
export async function signIn(email: string, password: string) {
  // ✅ Wipe any leftover trips/bookings from a previous session on this device
  // BEFORE signing in, so this user starts clean (covers the case where the
  // previous session was force-closed and logOut() never ran).
  useTripsStore.getState().clearTrips();

  const cred = await signInWithEmailAndPassword(auth, email, password);

  // ✅ Pull the saved profile from Firestore and cache it locally on login too
  try {
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (snap.exists()) {
      await cacheProfileLocally(snap.data());
    } else {
      // Fallback: at least cache what we know from the auth object
      await cacheProfileLocally({
        uid:   cred.user.uid,
        name:  cred.user.displayName || "",
        email: cred.user.email || "",
      });
    }
  } catch (e) {
    console.log("⚠️ Could not sync profile on login:", e);
  }

  return cred.user;
}

// ── Forgot Password ──────────────────────────────────────────────────────────
export async function forgotPassword(email: string) {
  await sendPasswordResetEmail(auth, email);
}

// ── Sign Out ─────────────────────────────────────────────────────────────────
export async function logOut() {
  // ✅ Wipe trips/bookings from the store (and its AsyncStorage persistence)
  // so the next person to use this device doesn't see this user's data.
  useTripsStore.getState().clearTrips();

  await signOut(auth);
  try {
    await AsyncStorage.removeItem("user_profile");
  } catch (e) {
    console.log("⚠️ Could not clear cached profile:", e);
  }
}

// ── Auth State ───────────────────────────────────────────────────────────────
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ── Get current user ─────────────────────────────────────────────────────────
export function getCurrentUser() {
  return auth.currentUser;
}