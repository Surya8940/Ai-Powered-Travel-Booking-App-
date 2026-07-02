import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { forgotPassword } from "../services/authService";

const PRIMARY = "#E84C0D";

export default function ForgotPasswordScreen() {
  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email address.");
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (e: any) {
      const msg =
        e.code === "auth/user-not-found" ? "No account found with this email." :
        e.code === "auth/invalid-email"  ? "Please enter a valid email address." :
        "Failed to send reset email. Try again.";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color="#fff"/>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Forgot Password</Text>
          <View style={{ width: 40 }}/>
        </View>

        <View style={s.card}>
          {!sent ? (
            <>
              {/* Icon */}
              <View style={s.iconWrap}>
                <Text style={s.icon}>🔑</Text>
              </View>
              <Text style={s.title}>Reset Password</Text>
              <Text style={s.subtitle}>
                Enter your registered email address and we'll send you a link to reset your password.
              </Text>

              {/* Email input */}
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
                  autoFocus
                />
              </View>

              {/* Send button */}
              <TouchableOpacity style={s.sendBtn} onPress={handleReset} disabled={loading}>
                {loading
                  ? <ActivityIndicator color="#fff"/>
                  : <>
                      <Ionicons name="paper-plane-outline" size={18} color="#fff"/>
                      <Text style={s.sendBtnTxt}>Send Reset Link</Text>
                    </>
                }
              </TouchableOpacity>

              {/* Back to login */}
              <TouchableOpacity style={s.backToLogin} onPress={() => router.back()}>
                <Ionicons name="arrow-back-outline" size={16} color={PRIMARY}/>
                <Text style={s.backToLoginTxt}>Back to Login</Text>
              </TouchableOpacity>
            </>
          ) : (
            // Success state
            <>
              <View style={[s.iconWrap, { backgroundColor: "#E8F5E9" }]}>
                <Text style={s.icon}>📧</Text>
              </View>
              <Text style={s.title}>Email Sent! ✅</Text>
              <Text style={s.subtitle}>
                We've sent a password reset link to:{"\n\n"}
                <Text style={{ color: PRIMARY, fontWeight: "700" }}>{email}</Text>
                {"\n\n"}
                Check your inbox and follow the link to reset your password. Don't forget to check your spam folder!
              </Text>

              <TouchableOpacity style={s.sendBtn} onPress={() => router.push("/login" as any)}>
                <Ionicons name="log-in-outline" size={18} color="#fff"/>
                <Text style={s.sendBtnTxt}>Back to Login</Text>
              </TouchableOpacity>

              <TouchableOpacity style={s.backToLogin} onPress={() => { setSent(false); setEmail(""); }}>
                <Ionicons name="refresh-outline" size={16} color={PRIMARY}/>
                <Text style={s.backToLoginTxt}>Resend email</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: PRIMARY },
  header:        { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  backBtn:       { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  headerTitle:   { color: "#fff", fontSize: 17, fontWeight: "800" },

  card:          { flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, paddingTop: 36, alignItems: "center" },

  iconWrap:      { width: 90, height: 90, borderRadius: 26, backgroundColor: "#FFF3EE", alignItems: "center", justifyContent: "center", marginBottom: 20 },
  icon:          { fontSize: 44 },

  title:         { fontSize: 24, fontWeight: "900", color: "#1C1C1E", marginBottom: 12, textAlign: "center" },
  subtitle:      { fontSize: 14, color: "#8E8E93", textAlign: "center", lineHeight: 22, marginBottom: 28 },

  inputWrap:     { flexDirection: "row", alignItems: "center", backgroundColor: "#F8F8F8", borderRadius: 14, paddingHorizontal: 14, marginBottom: 20, borderWidth: 1, borderColor: "#E5E5EA", width: "100%" },
  inputIcon:     { marginRight: 10 },
  input:         { height: 52, fontSize: 15, color: "#1C1C1E", flex: 1 },

  sendBtn:       { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: PRIMARY, borderRadius: 16, height: 54, width: "100%", shadowColor: PRIMARY, shadowOpacity: 0.4, shadowRadius: 12, elevation: 6, marginBottom: 16 },
  sendBtnTxt:    { color: "#fff", fontSize: 16, fontWeight: "800" },

  backToLogin:   { flexDirection: "row", alignItems: "center", gap: 6 },
  backToLoginTxt:{ fontSize: 14, color: PRIMARY, fontWeight: "700" },
});
