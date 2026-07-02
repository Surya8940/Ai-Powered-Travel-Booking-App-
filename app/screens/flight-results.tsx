import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Colors, Spacing, Radius } from "../../constants/colors";

const FLIGHTS = [
  { airline:"IndiGo",    logo:"6E", from:"BLR", to:"DEL", dep:"06:00", arr:"08:45", dur:"2h 45m", stops:"Non-stop", price:4299 },
  { airline:"Air India", logo:"AI", from:"BLR", to:"DEL", dep:"09:15", arr:"12:20", dur:"3h 05m", stops:"Non-stop", price:5499 },
  { airline:"SpiceJet",  logo:"SG", from:"BLR", to:"DEL", dep:"12:30", arr:"15:50", dur:"3h 20m", stops:"1 Stop",   price:3199 },
  { airline:"Vistara",   logo:"UK", from:"BLR", to:"DEL", dep:"16:00", arr:"18:55", dur:"2h 55m", stops:"Non-stop", price:6799 },
];

export default function FlightResultsScreen() {
  const p      = useLocalSearchParams<{ from?:string; to?:string; date?:string; pax?:string; cls?:string }>();
  const from   = p.from ?? "Bangalore";
  const to     = p.to   ?? "Delhi";
  const date   = p.date ?? "";
  const pax    = p.pax  ?? "1";
  const paxNum = parseInt(pax, 10) || 1;
  const cls    = p.cls  ?? "Economy";

  const fromCode = from.match(/\(([^)]+)\)/)?.[1] ?? from.substring(0,3).toUpperCase();
  const toCode   = to.match(/\(([^)]+)\)/)?.[1]   ?? to.substring(0,3).toUpperCase();
  const fromCity = from.split(" (")[0];
  const toCity   = to.split(" (")[0];

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => { setRefreshing(true); setTimeout(()=>setRefreshing(false), 1000); };

  // ── Only navigate to booking-confirm — NO addBooking here ──
  const handleBookFlight = (fl: typeof FLIGHTS[0]) => {
    const totalPrice = fl.price * paxNum;
    router.push({
      pathname: "/screens/booking-confirm" as any,
      params: {
        type:           "flight",
        icon:           "airplane",
        color:          Colors.flight,
        title:          `${fl.airline} · ${fl.dep}–${fl.arr}`,
        subtitle:       `${fromCity} → ${toCity}`,
        price:          String(totalPrice),
        pricePerPerson: String(fl.price),
        pax,
        from:           fromCity,
        to:             toCity,
        date,
        cls,
      }
    });
  };

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:Colors.background }} edges={["top"]}>
      <View style={{ backgroundColor:Colors.flight, padding:16 }}>
        <View style={{ flexDirection:"row", alignItems:"center", gap:12, marginBottom:8 }}>
          <TouchableOpacity onPress={()=>router.back()}
            style={{ width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" }}>
            <Ionicons name="chevron-back" size={22} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={{ color:"#fff", fontSize:17, fontWeight:"800" }}>{fromCity} → {toCity}</Text>
            <Text style={{ color:"rgba(255,255,255,0.8)", fontSize:12, marginTop:2 }}>
              {date} · {paxNum} {paxNum===1?"Traveller":"Travellers"} · {cls}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection:"row", alignItems:"center", backgroundColor:"rgba(255,255,255,0.15)", borderRadius:12, padding:12 }}>
          <View style={{ alignItems:"center" }}>
            <Text style={{ color:"#fff", fontSize:22, fontWeight:"900" }}>{fromCode}</Text>
            <Text style={{ color:"rgba(255,255,255,0.7)", fontSize:11 }}>{fromCity}</Text>
          </View>
          <View style={{ flex:1, alignItems:"center" }}>
            <Ionicons name="airplane" size={18} color="rgba(255,255,255,0.8)"/>
          </View>
          <View style={{ alignItems:"center" }}>
            <Text style={{ color:"#fff", fontSize:22, fontWeight:"900" }}>{toCode}</Text>
            <Text style={{ color:"rgba(255,255,255,0.7)", fontSize:11 }}>{toCity}</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding:Spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.flight]} tintColor={Colors.flight}/>}>
        <Text style={{ fontSize:13, fontWeight:"700", color:"#888", marginBottom:12 }}>{FLIGHTS.length} flights found</Text>
        {FLIGHTS.map((fl,i) => (
          <View key={i} style={{ backgroundColor:Colors.white, borderRadius:Radius.lg, padding:16, marginBottom:12, shadowColor:"#000", shadowOpacity:0.05, shadowRadius:8, elevation:2 }}>
            <View style={{ flexDirection:"row", justifyContent:"space-between", marginBottom:14, alignItems:"center" }}>
              <View style={{ flexDirection:"row", alignItems:"center", gap:10 }}>
                <View style={{ width:36, height:36, borderRadius:10, backgroundColor:Colors.flight+"15", alignItems:"center", justifyContent:"center" }}>
                  <Text style={{ fontSize:11, fontWeight:"900", color:Colors.flight }}>{fl.logo}</Text>
                </View>
                <View>
                  <Text style={{ fontSize:15, fontWeight:"700", color:Colors.text }}>{fl.airline}</Text>
                  <Text style={{ fontSize:11, color:Colors.textSecondary }}>{cls}</Text>
                </View>
              </View>
              {fl.stops==="Non-stop"
                ?<View style={{ backgroundColor:"#E8F5E9", paddingHorizontal:10, paddingVertical:4, borderRadius:20 }}>
                    <Text style={{ fontSize:11, color:"#2E7D32", fontWeight:"700" }}>Non-stop</Text>
                  </View>
                :<View style={{ backgroundColor:"#FFF8E1", paddingHorizontal:10, paddingVertical:4, borderRadius:20 }}>
                    <Text style={{ fontSize:11, color:"#E65100", fontWeight:"700" }}>1 Stop</Text>
                  </View>
              }
            </View>
            <View style={{ flexDirection:"row", alignItems:"center", marginBottom:14 }}>
              <View style={{ alignItems:"center" }}>
                <Text style={{ fontSize:22, fontWeight:"900", color:Colors.text }}>{fl.dep}</Text>
                <Text style={{ fontSize:12, color:Colors.textSecondary, fontWeight:"600" }}>{fromCode}</Text>
              </View>
              <View style={{ flex:1, alignItems:"center" }}>
                <Text style={{ fontSize:10, color:Colors.textSecondary, marginBottom:4 }}>{fl.dur}</Text>
                <View style={{ flexDirection:"row", alignItems:"center", width:"80%" }}>
                  <View style={{ width:6, height:6, borderRadius:3, backgroundColor:Colors.flight }}/>
                  <View style={{ flex:1, height:1, backgroundColor:Colors.flight+"40" }}/>
                  <Ionicons name="airplane" size={14} color={Colors.flight}/>
                  <View style={{ flex:1, height:1, backgroundColor:Colors.flight+"40" }}/>
                  <View style={{ width:6, height:6, borderRadius:3, backgroundColor:Colors.flight }}/>
                </View>
                <Text style={{ fontSize:10, color:Colors.textSecondary, marginTop:4 }}>{fl.stops}</Text>
              </View>
              <View style={{ alignItems:"center" }}>
                <Text style={{ fontSize:22, fontWeight:"900", color:Colors.text }}>{fl.arr}</Text>
                <Text style={{ fontSize:12, color:Colors.textSecondary, fontWeight:"600" }}>{toCode}</Text>
              </View>
            </View>
            <View style={{ backgroundColor:Colors.flight+"08", borderRadius:10, padding:10, marginBottom:12, flexDirection:"row", justifyContent:"space-between", alignItems:"center" }}>
              <View>
                <Text style={{ fontSize:11, color:Colors.textSecondary }}>Per person</Text>
                <Text style={{ fontSize:15, fontWeight:"800", color:Colors.flight }}>₹{fl.price.toLocaleString()}</Text>
              </View>
              {paxNum > 1 && (
                <View style={{ alignItems:"flex-end" }}>
                  <Text style={{ fontSize:11, color:Colors.textSecondary }}>{paxNum} travellers total</Text>
                  <Text style={{ fontSize:15, fontWeight:"800", color:Colors.text }}>₹{(fl.price*paxNum).toLocaleString()}</Text>
                </View>
              )}
            </View>
            <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", borderTopWidth:1, borderTopColor:Colors.border, paddingTop:12 }}>
              <View>
                <Text style={{ fontSize:24, fontWeight:"900", color:Colors.text }}>₹{(fl.price*paxNum).toLocaleString()}</Text>
                <Text style={{ fontSize:11, color:Colors.textSecondary }}>{paxNum>1?`for ${paxNum} travellers`:"per person"}</Text>
              </View>
              <TouchableOpacity
                style={{ backgroundColor:Colors.flight, paddingHorizontal:22, paddingVertical:11, borderRadius:22 }}
                onPress={() => handleBookFlight(fl)}>
                <Text style={{ color:"#fff", fontWeight:"800", fontSize:14 }}>Book Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
