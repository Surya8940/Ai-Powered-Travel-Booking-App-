import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Colors, Spacing, Radius } from "../../constants/colors";

const TRAINS = [
  { name:"Rajdhani Express",  num:"12951", dep:"20:00", arr:"08:15", dur:"12h 15m", price:1850, avail:"AVAILABLE", classes:["1A","2A","3A"] },
  { name:"Shatabdi Express",  num:"12007", dep:"06:00", arr:"10:00", dur:"4h 00m",  price:640,  avail:"AVAILABLE", classes:["CC","EC"] },
  { name:"Duronto Express",   num:"12213", dep:"22:30", arr:"15:45", dur:"17h 15m", price:2200, avail:"RAC",       classes:["1A","2A","3A","SL"] },
  { name:"Karnataka Express", num:"12627", dep:"19:45", arr:"14:30", dur:"18h 45m", price:990,  avail:"AVAILABLE", classes:["2A","3A","SL"] },
];

export default function TrainResultsScreen() {
  const params = useLocalSearchParams<{ from?:string; to?:string; date?:string; cls?:string; pax?:string }>();
  const from   = (params.from ?? "Bangalore").split(" (")[0];
  const to     = (params.to   ?? "Delhi").split(" (")[0];
  const date   = params.date ?? "";
  const cls    = params.cls  ?? "All Classes";
  const initPax = Math.max(1, parseInt(params.pax ?? "1", 10) || 1);
  const [pax, setPax] = useState(initPax);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => { setRefreshing(true); setPax(initPax); setTimeout(()=>setRefreshing(false), 1000); };

  // ── Only navigate to booking-confirm — NO addBooking here ──
  const handleBookTrain = (t: typeof TRAINS[0]) => {
    router.push({
      pathname: "/screens/booking-confirm" as any,
      params: {
        type:           "train",
        icon:           "train",
        color:          Colors.train,
        title:          `${t.name} · #${t.num}`,
        subtitle:       `${from} → ${to}`,
        price:          String(t.price * pax),
        pricePerPerson: String(t.price),
        pax:            String(pax),
        from, to, date,
      }
    });
  };

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:Colors.background }} edges={["top"]}>
      <View style={{ backgroundColor:Colors.train, padding:16 }}>
        <View style={{ flexDirection:"row", alignItems:"center", gap:12, marginBottom:10 }}>
          <TouchableOpacity onPress={()=>router.back()}
            style={{ width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" }}>
            <Ionicons name="chevron-back" size={22} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={{ color:"#fff", fontSize:17, fontWeight:"800" }}>{from} → {to}</Text>
            <Text style={{ color:"rgba(255,255,255,0.8)", fontSize:12, marginTop:2 }}>
              {date} · {pax} {pax===1?"Passenger":"Passengers"} · {cls}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between" }}>
          <View style={{ flexDirection:"row", gap:8 }}>
            {["Departure","Duration","Price"].map(f=>(
              <TouchableOpacity key={f} style={{ backgroundColor:"rgba(255,255,255,0.2)", borderRadius:20, paddingHorizontal:10, paddingVertical:4 }}>
                <Text style={{ color:"#fff", fontSize:11, fontWeight:"600" }}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection:"row", alignItems:"center", gap:6, backgroundColor:"rgba(255,255,255,0.2)", borderRadius:20, paddingHorizontal:10, paddingVertical:4 }}>
            <TouchableOpacity onPress={()=>setPax(p=>Math.max(1,p-1))}>
              <Ionicons name="remove-circle-outline" size={18} color="#fff"/>
            </TouchableOpacity>
            <Text style={{ color:"#fff", fontWeight:"800", fontSize:13 }}>{pax} Pax</Text>
            <TouchableOpacity onPress={()=>setPax(p=>Math.min(6,p+1))}>
              <Ionicons name="add-circle-outline" size={18} color="#fff"/>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding:Spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.train]} tintColor={Colors.train}/>}>
        <Text style={{ fontSize:13, fontWeight:"700", color:"#888", marginBottom:12 }}>{TRAINS.length} trains found</Text>
        {TRAINS.map((t,i) => {
          const total = t.price * pax;
          return (
            <View key={i} style={{ backgroundColor:Colors.white, borderRadius:Radius.lg, padding:16, marginBottom:12, shadowColor:"#000", shadowOpacity:0.05, shadowRadius:8, elevation:2 }}>
              <View style={{ flexDirection:"row", justifyContent:"space-between", marginBottom:12, alignItems:"flex-start" }}>
                <View>
                  <Text style={{ fontSize:15, fontWeight:"700", color:Colors.text }}>{t.name}</Text>
                  <Text style={{ fontSize:12, color:Colors.textSecondary, marginTop:2 }}>#{t.num}</Text>
                </View>
                <View style={{ backgroundColor:t.avail==="AVAILABLE"?"#E8F5E9":"#FFF8E1", paddingHorizontal:10, paddingVertical:4, borderRadius:20 }}>
                  <Text style={{ fontSize:11, fontWeight:"700", color:t.avail==="AVAILABLE"?"#2E7D32":"#E65100" }}>{t.avail}</Text>
                </View>
              </View>
              <View style={{ flexDirection:"row", alignItems:"center", marginBottom:14 }}>
                <View>
                  <Text style={{ fontSize:22, fontWeight:"900", color:Colors.text }}>{t.dep}</Text>
                  <Text style={{ fontSize:11, color:Colors.textSecondary }}>Departure</Text>
                </View>
                <View style={{ flex:1, alignItems:"center" }}>
                  <Text style={{ fontSize:10, color:Colors.textSecondary, marginBottom:4 }}>{t.dur}</Text>
                  <View style={{ flexDirection:"row", alignItems:"center", width:"85%" }}>
                    <View style={{ width:6, height:6, borderRadius:3, backgroundColor:Colors.train }}/>
                    <View style={{ flex:1, height:1.5, backgroundColor:Colors.train+"40" }}/>
                    <Ionicons name="train" size={14} color={Colors.train}/>
                    <View style={{ flex:1, height:1.5, backgroundColor:Colors.train+"40" }}/>
                    <View style={{ width:6, height:6, borderRadius:3, backgroundColor:Colors.train }}/>
                  </View>
                </View>
                <View style={{ alignItems:"flex-end" }}>
                  <Text style={{ fontSize:22, fontWeight:"900", color:Colors.text }}>{t.arr}</Text>
                  <Text style={{ fontSize:11, color:Colors.textSecondary }}>Arrival</Text>
                </View>
              </View>
              <View style={{ flexDirection:"row", gap:6, marginBottom:12 }}>
                {t.classes.map(c=>(
                  <View key={c} style={{ backgroundColor:Colors.train+"15", borderRadius:8, paddingHorizontal:8, paddingVertical:3 }}>
                    <Text style={{ fontSize:11, fontWeight:"700", color:Colors.train }}>{c}</Text>
                  </View>
                ))}
              </View>
              {pax>1&&(
                <View style={{ backgroundColor:Colors.train+"08", borderRadius:10, padding:10, marginBottom:12, flexDirection:"row", justifyContent:"space-between" }}>
                  <View>
                    <Text style={{ fontSize:11, color:Colors.textSecondary }}>Per person</Text>
                    <Text style={{ fontSize:14, fontWeight:"800", color:Colors.train }}>₹{t.price.toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems:"flex-end" }}>
                    <Text style={{ fontSize:11, color:Colors.textSecondary }}>{pax} passengers</Text>
                    <Text style={{ fontSize:14, fontWeight:"800", color:Colors.text }}>₹{total.toLocaleString()}</Text>
                  </View>
                </View>
              )}
              <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", borderTopWidth:1, borderTopColor:Colors.border, paddingTop:12 }}>
                <View>
                  <Text style={{ fontSize:24, fontWeight:"900", color:Colors.text }}>₹{total.toLocaleString()}</Text>
                  <Text style={{ fontSize:11, color:Colors.textSecondary }}>{pax>1?`for ${pax} passengers`:"per person"}</Text>
                </View>
                <TouchableOpacity
                  style={{ backgroundColor:Colors.train, paddingHorizontal:22, paddingVertical:11, borderRadius:22 }}
                  onPress={() => handleBookTrain(t)}>
                  <Text style={{ color:"#fff", fontWeight:"800", fontSize:14 }}>Book Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
