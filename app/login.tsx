import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signIn } from "../services/authService";

const PRIMARY = "#E84C0D";
const BLUE    = "#006CE4";

export default function LoginScreen() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter email and password.");
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/(tabs)");
    } catch (e: any) {
      const msg =
        e.code === "auth/user-not-found"    ? "No account found with this email." :
        e.code === "auth/wrong-password"    ? "Incorrect password. Try again." :
        e.code === "auth/invalid-email"     ? "Please enter a valid email." :
        e.code === "auth/too-many-requests" ? "Too many attempts. Try again later." :
        "Login failed. Please try again.";
      Alert.alert("Login Failed", msg);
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
            <Text style={s.appName}>AI Travel App</Text>
            <Text style={s.appSub}>Your smart travel companion</Text>
          </View>

          {/* Card */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Welcome Back!</Text>
            <Text style={s.cardSub}>Login to continue your journey</Text>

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
                placeholder="Password"
                placeholderTextColor="#C7C7CC"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ padding: 4 }}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color="#8E8E93"/>
              </TouchableOpacity>
            </View>

            {/* Forgot password */}
            <TouchableOpacity onPress={() => router.push("/forgot-password" as any)} style={s.forgotBtn}>
              <Text style={s.forgotTxt}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login button */}
            <TouchableOpacity style={s.loginBtn} onPress={handleLogin} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff"/>
                : <Text style={s.loginBtnTxt}>Login</Text>
              }
            </TouchableOpacity>

            {/* Divider */}
            <View style={s.divider}>
              <View style={s.dividerLine}/>
              <Text style={s.dividerTxt}>OR</Text>
              <View style={s.dividerLine}/>
            </View>

            {/* Signup */}
            <View style={s.signupRow}>
              <Text style={s.signupTxt}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push("/signup" as any)}>
                <Text style={s.signupLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={s.footer}>🔒 Secured with 256-bit encryption</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: PRIMARY },
  scroll:     { flexGrow: 1 },

  hero:       { alignItems: "center", paddingTop: 40, paddingBottom: 32 },
  logoWrap:   { width: 80, height: 80, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 14, borderWidth: 2, borderColor: "rgba(255,255,255,0.3)" },
  logoEmoji:  { fontSize: 40 },
  appName:    { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 4 },
  appSub:     { color: "rgba(255,255,255,0.75)", fontSize: 13 },

  card:       { flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingTop: 32 },
  cardTitle:  { fontSize: 24, fontWeight: "900", color: "#1C1C1E", marginBottom: 6 },
  cardSub:    { fontSize: 14, color: "#8E8E93", marginBottom: 28 },

  inputWrap:  { flexDirection: "row", alignItems: "center", backgroundColor: "#F8F8F8", borderRadius: 14, paddingHorizontal: 14, marginBottom: 14, borderWidth: 1, borderColor: "#E5E5EA" },
  inputIcon:  { marginRight: 10 },
  input:      { height: 52, fontSize: 15, color: "#1C1C1E", flex: 1 },

  forgotBtn:  { alignSelf: "flex-end", marginBottom: 24 },
  forgotTxt:  { fontSize: 13, color: PRIMARY, fontWeight: "700" },

  loginBtn:   { backgroundColor: PRIMARY, borderRadius: 16, height: 54, alignItems: "center", justifyContent: "center", shadowColor: PRIMARY, shadowOpacity: 0.4, shadowRadius: 12, elevation: 6, marginBottom: 24 },
  loginBtnTxt:{ color: "#fff", fontSize: 16, fontWeight: "800" },

  divider:    { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 24 },
  dividerLine:{ flex: 1, height: 1, backgroundColor: "#E5E5EA" },
  dividerTxt: { fontSize: 12, color: "#8E8E93", fontWeight: "600" },

  signupRow:  { flexDirection: "row", justifyContent: "center", marginBottom: 16 },
  signupTxt:  { fontSize: 14, color: "#8E8E93" },
  signupLink: { fontSize: 14, color: PRIMARY, fontWeight: "800" },

  footer:     { textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.6)", padding: 16, backgroundColor: "#fff" },
});
