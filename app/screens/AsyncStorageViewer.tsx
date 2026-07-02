import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AsyncStorageViewer() {
  const [keys,     setKeys]     = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [value,    setValue]    = useState<string>("");
  const [parsed,   setParsed]   = useState<any>(null);

  const loadKeys = async () => {
    const allKeys = await AsyncStorage.getAllKeys();
    setKeys([...allKeys]);
  };

  const loadValue = async (key: string) => {
    setSelected(key);
    const raw = await AsyncStorage.getItem(key);
    setValue(raw ?? "");
    try { setParsed(JSON.parse(raw ?? "")); }
    catch { setParsed(null); }
  };

  const clearKey = async (key: string) => {
    Alert.alert("Delete?", `Delete key: ${key}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await AsyncStorage.removeItem(key);
        setSelected(null); setValue(""); setParsed(null);
        loadKeys();
      }},
    ]);
  };

  useEffect(() => { loadKeys(); }, []);

  const renderValue = (obj: any, depth = 0): React.ReactNode => {
    if (obj === null || obj === undefined)
      return <Text style={[s.val, {color:"#999"}]}>null</Text>;
    if (typeof obj === "string")
      return <Text style={[s.val, {color:"#27AE60"}]}>"{obj}"</Text>;
    if (typeof obj === "number")
      return <Text style={[s.val, {color:"#2980B9"}]}>{obj}</Text>;
    if (typeof obj === "boolean")
      return <Text style={[s.val, {color:"#8E44AD"}]}>{String(obj)}</Text>;
    if (Array.isArray(obj)) {
      return (
        <View style={{marginLeft: depth * 12}}>
          <Text style={s.bracket}>[</Text>
          {obj.map((item, i) => (
            <View key={i} style={{marginLeft:12}}>
              {renderValue(item, depth + 1)}
              {i < obj.length - 1 && <Text style={s.comma}>,</Text>}
            </View>
          ))}
          <Text style={s.bracket}>]</Text>
          <Text style={s.count}>({obj.length} items)</Text>
        </View>
      );
    }
    if (typeof obj === "object") {
      return (
        <View style={{marginLeft: depth * 12}}>
          <Text style={s.bracket}>{"{"}</Text>
          {Object.entries(obj).map(([k, v], i, arr) => (
            <View key={k} style={{marginLeft:12, flexDirection:"row", flexWrap:"wrap"}}>
              <Text style={s.key}>"{k}"</Text>
              <Text style={s.colon}>: </Text>
              <View style={{flex:1}}>{renderValue(v, depth + 1)}</View>
              {i < arr.length - 1 && <Text style={s.comma}>,</Text>}
            </View>
          ))}
          <Text style={s.bracket}>{"}"}</Text>
        </View>
      );
    }
    return <Text style={s.val}>{String(obj)}</Text>;
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.title}>🗄️ AsyncStorage Viewer</Text>
        <TouchableOpacity style={s.refreshBtn} onPress={loadKeys}>
          <Text style={s.refreshTxt}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      <View style={s.layout}>
        {/* LEFT: Keys list */}
        <View style={s.keysList}>
          <Text style={s.sectionTitle}>KEYS ({keys.length})</Text>
          <ScrollView>
            {keys.length === 0 ? (
              <Text style={s.empty}>No keys stored yet</Text>
            ) : keys.map(k => (
              <TouchableOpacity key={k}
                style={[s.keyItem, selected===k && s.keyItemActive]}
                onPress={() => loadValue(k)}>
                <Text style={[s.keyText, selected===k && s.keyTextActive]}
                  numberOfLines={2}>{k}</Text>
                <TouchableOpacity onPress={() => clearKey(k)}>
                  <Text style={s.deleteBtn}>🗑</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* RIGHT: Value viewer */}
        <View style={s.valuePanel}>
          {!selected ? (
            <View style={s.noSelect}>
              <Text style={{fontSize:32}}>👈</Text>
              <Text style={s.noSelectTxt}>Select a key to view its data</Text>
            </View>
          ) : (
            <>
              <View style={s.valueHeader}>
                <Text style={s.selectedKey} numberOfLines={1}>{selected}</Text>
                <Text style={s.valueSize}>{value.length} chars</Text>
              </View>

              {/* Summary */}
              {parsed && (
                <View style={s.summary}>
                  {parsed.state?.aiTrips !== undefined && (
                    <Text style={s.summaryTxt}>
                      🗺️ AI Trips: {parsed.state.aiTrips?.length ?? 0}
                    </Text>
                  )}
                  {parsed.state?.bookingCategories && (
                    <>
                      {parsed.state.bookingCategories.map((cat: any) => (
                        <Text key={cat.key} style={s.summaryTxt}>
                          {cat.emoji} {cat.label}: {cat.bookings?.length ?? 0} bookings
                        </Text>
                      ))}
                    </>
                  )}
                </View>
              )}

              <ScrollView style={s.jsonScroll}>
                <Text style={s.jsonLabel}>JSON DATA:</Text>
                {parsed ? renderValue(parsed) : (
                  <Text style={s.rawTxt}>{value}</Text>
                )}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:          { flex:1, backgroundColor:"#0D1117" },
  header:        { flexDirection:"row", alignItems:"center", justifyContent:"space-between", padding:14, borderBottomWidth:1, borderBottomColor:"#21262D" },
  title:         { fontSize:16, fontWeight:"800", color:"#E6EDF3" },
  refreshBtn:    { backgroundColor:"#21262D", paddingHorizontal:12, paddingVertical:6, borderRadius:8 },
  refreshTxt:    { color:"#58A6FF", fontWeight:"700", fontSize:13 },
  layout:        { flex:1, flexDirection:"row" },
  keysList:      { width:140, borderRightWidth:1, borderRightColor:"#21262D", backgroundColor:"#161B22" },
  sectionTitle:  { fontSize:10, fontWeight:"800", color:"#8B949E", padding:10, letterSpacing:1 },
  keyItem:       { flexDirection:"row", alignItems:"center", justifyContent:"space-between", padding:10, borderBottomWidth:1, borderBottomColor:"#21262D" },
  keyItemActive: { backgroundColor:"#1F6FEB22" },
  keyText:       { fontSize:11, color:"#8B949E", flex:1 },
  keyTextActive: { color:"#58A6FF", fontWeight:"700" },
  deleteBtn:     { fontSize:14, paddingLeft:6 },
  empty:         { fontSize:12, color:"#484F58", padding:10, textAlign:"center" },
  valuePanel:    { flex:1, backgroundColor:"#0D1117" },
  noSelect:      { flex:1, alignItems:"center", justifyContent:"center", gap:10 },
  noSelectTxt:   { color:"#484F58", fontSize:13 },
  valueHeader:   { flexDirection:"row", alignItems:"center", justifyContent:"space-between", padding:12, borderBottomWidth:1, borderBottomColor:"#21262D" },
  selectedKey:   { fontSize:12, fontWeight:"700", color:"#58A6FF", flex:1 },
  valueSize:     { fontSize:10, color:"#484F58" },
  summary:       { backgroundColor:"#161B22", padding:12, borderBottomWidth:1, borderBottomColor:"#21262D", gap:4 },
  summaryTxt:    { fontSize:12, color:"#E6EDF3", fontWeight:"600" },
  jsonScroll:    { flex:1, padding:12 },
  jsonLabel:     { fontSize:10, color:"#484F58", marginBottom:8, letterSpacing:1, fontWeight:"700" },
  val:           { fontSize:11, fontFamily:"monospace" },
  key:           { fontSize:11, color:"#FF7B72", fontFamily:"monospace" },
  colon:         { fontSize:11, color:"#E6EDF3" },
  bracket:       { fontSize:11, color:"#E6EDF3", fontFamily:"monospace" },
  comma:         { fontSize:11, color:"#E6EDF3" },
  count:         { fontSize:10, color:"#484F58", marginLeft:4 },
  rawTxt:        { fontSize:10, color:"#8B949E", fontFamily:"monospace" },
});
