import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Colors, Spacing, Radius } from "../../constants/colors";
export default function ItineraryDetailScreen() {
  const { data } = useLocalSearchParams<{ data:string }>();
  const [tab, setTab] = useState<"hotels"|"itinerary">("hotels");
  let itinerary: any = null;
  try { itinerary = JSON.parse(data||"{}"); } catch { return <View style={{ flex:1, alignItems:"center", justifyContent:"center" }}><Text>Failed to load</Text></View>; }
  const openMap = (q:string) => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`);
  return (
    <SafeAreaView style={{ flex:1, backgroundColor:Colors.background }} edges={["top"]}>
      <View style={{ backgroundColor:Colors.white, flexDirection:"row", alignItems:"center", gap:10, padding:Spacing.md, borderBottomWidth:1, borderBottomColor:Colors.border }}>
        <TouchableOpacity onPress={()=>router.back()} style={{ width:36, height:36, borderRadius:18, backgroundColor:Colors.grayLight, alignItems:"center", justifyContent:"center" }}><Ionicons name="chevron-back" size={22} color={Colors.text}/></TouchableOpacity>
        <View style={{ flex:1 }}><Text style={{ fontSize:14, fontWeight:"700", color:Colors.text }}>✈️ {itinerary.days}-Day {itinerary.destination}</Text><Text style={{ fontSize:12, color:Colors.textSecondary }}>{itinerary.budget} · {itinerary.travelerType}</Text></View>
      </View>
      <View style={{ flexDirection:"row", backgroundColor:Colors.white, borderBottomWidth:1, borderBottomColor:Colors.border }}>
        {(["hotels","itinerary"] as const).map(t=>(
          <TouchableOpacity key={t} style={{ flex:1, flexDirection:"row", alignItems:"center", justifyContent:"center", gap:6, paddingVertical:12, borderBottomWidth:2, borderBottomColor:tab===t?Colors.primary:"transparent" }} onPress={()=>setTab(t)}>
            <Ionicons name={t==="hotels"?"bed":"calendar"} size={15} color={tab===t?Colors.primary:Colors.gray}/>
            <Text style={{ fontSize:14, color:tab===t?Colors.primary:Colors.gray, fontWeight:"600" }}>{t==="hotels"?"Hotels":"Day Plan"}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {tab==="hotels" && (
          <View style={{ padding:Spacing.md }}>
            {(itinerary.hotels||[]).map((h:any,i:number)=>(
              <View key={i} style={{ backgroundColor:Colors.white, borderRadius:Radius.lg, padding:16, marginBottom:14 }}>
                <Text style={{ fontSize:16, fontWeight:"700", color:Colors.text, marginBottom:6 }}>{h.name}</Text>
                <View style={{ flexDirection:"row", gap:6, flexWrap:"wrap", marginBottom:10 }}>
                  {(h.amenities||[]).map((a:string,j:number)=><View key={j} style={{ backgroundColor:Colors.grayLight, paddingHorizontal:8, paddingVertical:3, borderRadius:6 }}><Text style={{ fontSize:11, color:Colors.textSecondary }}>{a}</Text></View>)}
                </View>
                <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center" }}>
                  <Text style={{ fontSize:20, fontWeight:"800", color:Colors.text }}>₹{h.pricePerNight?.toLocaleString()}<Text style={{ fontSize:12, fontWeight:"400", color:Colors.textSecondary }}>/night</Text></Text>
                  <TouchableOpacity style={{ flexDirection:"row", alignItems:"center", gap:6, backgroundColor:Colors.primary, borderRadius:22, paddingHorizontal:14, paddingVertical:10 }} onPress={()=>openMap(h.name+", "+itinerary.destination)}>
                    <Ionicons name="link" size={14} color={Colors.white}/><Text style={{ color:Colors.white, fontSize:13, fontWeight:"700" }}>Search & Book</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
        {tab==="itinerary" && (
          <View style={{ padding:Spacing.md }}>
            {(itinerary.itinerary||[]).map((day:any)=>(
              <View key={day.day} style={{ marginBottom:20 }}>
                <View style={{ flexDirection:"row", alignItems:"center", gap:10, marginBottom:10 }}>
                  <View style={{ width:28, height:28, borderRadius:14, backgroundColor:Colors.primary, alignItems:"center", justifyContent:"center" }}><Text style={{ color:Colors.white, fontSize:13, fontWeight:"800" }}>{day.day}</Text></View>
                  <Text style={{ fontSize:13, fontWeight:"700", color:Colors.primary, letterSpacing:1 }}>DAY {day.day}</Text>
                </View>
                {(day.activities||[]).map((act:any,j:number)=>(
                  <View key={j} style={{ backgroundColor:Colors.white, borderRadius:Radius.md, padding:14, marginBottom:10, flexDirection:"row", gap:12 }}>
                    <View style={{ width:38, height:38, borderRadius:10, backgroundColor:Colors.primary+"18", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <Ionicons name="location" size={18} color={Colors.primary}/>
                    </View>
                    <View style={{ flex:1 }}>
                      <Text style={{ fontSize:14, fontWeight:"700", color:Colors.text, marginBottom:3 }}>{act.name}</Text>
                      <Text style={{ fontSize:12, color:Colors.textSecondary, marginBottom:8, lineHeight:17 }}>{act.description}</Text>
                      <View style={{ flexDirection:"row", alignItems:"center", flexWrap:"wrap", gap:8 }}>
                        <Text style={{ fontSize:11, color:Colors.textSecondary }}>{act.time} · {act.duration}</Text>
                        <Text style={{ fontSize:11, fontWeight:"700", color:Colors.success }}>{act.cost}</Text>
                        <TouchableOpacity style={{ flexDirection:"row", alignItems:"center", gap:3, backgroundColor:Colors.primary+"15", paddingHorizontal:8, paddingVertical:3, borderRadius:8 }} onPress={()=>openMap(act.mapQuery||act.name)}>
                          <Ionicons name="location" size={12} color={Colors.primary}/><Text style={{ fontSize:11, color:Colors.primary, fontWeight:"600" }}>View on Map</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ))}
            {(itinerary.tips||[]).length>0&&(
              <View style={{ backgroundColor:Colors.secondary, borderRadius:Radius.lg, padding:16 }}>
                <Text style={{ color:Colors.white, fontSize:15, fontWeight:"700", marginBottom:10 }}>💡 Travel Tips</Text>
                {itinerary.tips.map((tip:string,i:number)=><Text key={i} style={{ color:"rgba(255,255,255,0.8)", fontSize:13, lineHeight:22 }}>• {tip}</Text>)}
              </View>
            )}
          </View>
        )}
        <View style={{ height:30 }}/>
      </ScrollView>
    </SafeAreaView>
  );
}
