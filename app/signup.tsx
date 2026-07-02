import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signUp } from "../services/authService";

const PRIMARY = "#E84C0D";

export default function SignupScreen() {
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password || !confirm) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    if (password !== confirm) {
      Alert.alert("Error", "Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await signUp(name.trim(), email.trim(), password);
      Alert.alert("Welcome! 🎉", `Account created successfully!\nWelcome to AI Travel App, ${name}!`, [
        { text: "Let's Go!", onPress: () => router.replace("/(tabs)") }
      ]);
    } catch (e: any) {
      // 🔥 DEBUG: log the real Firebase error so we can see what's actually happening.
      // Check your Metro/terminal logs after tapping Sign Up.
      console.log("🔥 SIGNUP ERROR CODE:", e.code);
      console.log("🔥 SIGNUP ERROR MESSAGE:", e.message);
      console.log("🔥 SIGNUP ERROR FULL:", JSON.stringify(e, null, 2));

      const msg =
        e.code === "auth/email-already-in-use" ? "This email is already registered. Try logging in." :
        e.code === "auth/invalid-email"         ? "Please enter a valid email address." :
        e.code === "auth/weak-password"         ? "Password is too weak. Use at least 6 characters." :
        e.code === "auth/operation-not-allowed" ? "Email/Password sign-in is not enabled. Check Firebase Console." :
        e.code === "auth/network-request-failed"? "Network error. Check your internet connection." :
        e.code === "auth/configuration-not-found" ? "Firebase Auth is not configured correctly for this project." :
        e.message ? `Signup failed: ${e.message}` :
        "Signup failed. Please try again.";
      Alert.alert("Signup Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

          {/* Header */}
          <View style={s.hero}>
            <View style={s.logoWrap}>
              <Text style={s.logoEmoji}>✈️</Text>
            </View>
            <Text style={s.appName}>Create Account</Text>
            <Text style={s.appSub}>Start your travel journey today</Text>
          </View>

          {/* Card */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Sign Up</Text>
            <Text style={s.cardSub}>Fill in your details to get started</Text>

            {/* Name */}
            <View style={s.inputWrap}>
              <Ionicons name="person-outline" size={18} color="#8E8E93" style={s.inputIcon}/>
              <TextInput
                style={s.input}
                placeholder="Full name"
                placeholderTextColor="#C7C7CC"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <View style={s.inputWrap}>
              <Ionicons name="mail-outline" size={18} color="#8E8E93" style={s.inputIcon}/>
              <TextInput
                style={s.input}
                placeholder="Email address"
                placeholderTextColor="#C7C7CC"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password */}
            <View style={s.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color="#8E8E93" style={s.inputIcon}/>
              <TextInput
                style={[s.input, { flex: 1 }]}
                placeholder="Password (min 6 characters)"
                placeholderTextColor="#C7C7CC"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ padding: 4 }}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color="#8E8E93"/>
              </TouchableOpacity>
            </View>

            {/* Confirm Password */}
            <View style={s.inputWrap}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#8E8E93" style={s.inputIcon}/>
              <TextInput
                style={s.input}
                placeholder="Confirm password"
                placeholderTextColor="#C7C7CC"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showPass}
              />
            </View>

            {/* Password strength */}
            {password.length > 0 && (
              <View style={s.strengthRow}>
                <View style={[s.strengthBar, { backgroundColor: password.length >= 6 ? "#4CAF50" : "#FF5722" }]}/>
                <Text style={[s.strengthTxt, { color: password.length >= 6 ? "#4CAF50" : "#FF5722" }]}>
                  {password.length < 6 ? "Weak password" : password.length < 10 ? "Good password" : "Strong password ✓"}
                </Text>
              </View>
            )}

            {/* Signup button */}
            <TouchableOpacity style={s.signupBtn} onPress={handleSignup} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff"/>
                : <Text style={s.signupBtnTxt}>Create Account</Text>
              }
            </TouchableOpacity>

            {/* Login link */}
            <View style={s.loginRow}>
              <Text style={s.loginTxt}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push("/login" as any)}>
                <Text style={s.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={s.footer}>🔒 Your data is safe and encrypted</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: PRIMARY },
  scroll:       { flexGrow: 1 },

  hero:         { alignItems: "center", paddingTop: 32, paddingBottom: 28 },
  logoWrap:     { width: 80, height: 80, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 14, borderWidth: 2, borderColor: "rgba(255,255,255,0.3)" },
  logoEmoji:    { fontSize: 40 },
  appName:      { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 4 },
  appSub:       { color: "rgba(255,255,255,0.75)", fontSize: 13 },

  card:         { flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingTop: 32 },
  cardTitle:    { fontSize: 24, fontWeight: "900", color: "#1C1C1E", marginBottom: 6 },
  cardSub:      { fontSize: 14, color: "#8E8E93", marginBottom: 24 },

  inputWrap:    { flexDirection: "row", alignItems: "center", backgroundColor: "#F8F8F8", borderRadius: 14, paddingHorizontal: 14, marginBottom: 14, borderWidth: 1, borderColor: "#E5E5EA" },
  inputIcon:    { marginRight: 10 },
  input:        { height: 52, fontSize: 15, color: "#1C1C1E", flex: 1 },

  strengthRow:  { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16, marginTop: -6 },
  strengthBar:  { width: 40, height: 4, borderRadius: 2 },
  strengthTxt:  { fontSize: 12, fontWeight: "600" },

  signupBtn:    { backgroundColor: PRIMARY, borderRadius: 16, height: 54, alignItems: "center", justifyContent: "center", shadowColor: PRIMARY, shadowOpacity: 0.4, shadowRadius: 12, elevation: 6, marginBottom: 20, marginTop: 8 },
  signupBtnTxt: { color: "#fff", fontSize: 16, fontWeight: "800" },

  loginRow:     { flexDirection: "row", justifyContent: "center" },
  loginTxt:     { fontSize: 14, color: "#8E8E93" },
  loginLink:    { fontSize: 14, color: PRIMARY, fontWeight: "800" },

  footer:       { textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.6)", padding: 16, backgroundColor: "#fff" },
});
