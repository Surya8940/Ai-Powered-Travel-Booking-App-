import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Colors, Spacing, Radius } from "../../constants/colors";

const HOTELS = [
  { name:"The Leela Palace", stars:5, rating:4.8, price:12000, amenities:["Pool","Spa","Fine Dining"], badge:"Luxury",      badgeColor:"#C2185B" },
  { name:"Taj Exotica",      stars:5, rating:4.6, price:8500,  amenities:["Gym","Bar","Café"],          badge:"City Centre", badgeColor:"#1565C0" },
  { name:"Ibis City Centre", stars:3, rating:4.2, price:3200,  amenities:["WiFi","Breakfast","AC"],     badge:"Value Pick",  badgeColor:"#2E7D32" },
  { name:"Novotel Resort",   stars:4, rating:4.4, price:5800,  amenities:["Beach","Pool","Spa"],        badge:"Resort",      badgeColor:"#E65100" },
];

export default function HotelResultsScreen() {
  const p        = useLocalSearchParams<{ city?:string; checkIn?:string; checkOut?:string; rooms?:string; guests?:string; nights?:string }>();
  const city     = p.city     ?? "Goa";
  const checkIn  = p.checkIn  ?? "";
  const checkOut = p.checkOut ?? "";
  const [rooms,  setRooms]  = useState(Math.max(1, parseInt(p.rooms  ?? "1", 10) || 1));
  const [guests, setGuests] = useState(Math.max(1, parseInt(p.guests ?? "2", 10) || 1));
  const nights = Math.max(1, parseInt(p.nights ?? "2", 10) || 1);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => { setRefreshing(true); setTimeout(()=>setRefreshing(false), 1000); };

  // ── Only navigate to booking-confirm — NO addBooking here ──
  const handleBookHotel = (h: typeof HOTELS[0]) => {
    const totalPrice = h.price * nights * rooms;
    router.push({
      pathname: "/screens/booking-confirm" as any,
      params: {
        type:           "hotel",
        icon:           "bed",
        color:          Colors.hotel,
        title:          `${h.name} · ${h.stars}★`,
        subtitle:       city,
        price:          String(totalPrice),
        pricePerPerson: String(h.price),
        pax:            String(guests),
        rooms:          String(rooms),
        nights:         String(nights),
        from:           city,
        date:           `${checkIn} – ${checkOut}`,
        bookingType:    "hotel",
      }
    });
  };

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:Colors.background }} edges={["top"]}>
      <View style={{ backgroundColor:Colors.hotel, padding:16 }}>
        <View style={{ flexDirection:"row", alignItems:"center", gap:12, marginBottom:10 }}>
          <TouchableOpacity onPress={()=>router.back()}
            style={{ width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" }}>
            <Ionicons name="chevron-back" size={22} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={{ color:"#fff", fontSize:17, fontWeight:"800" }}>Hotels in {city}</Text>
            <Text style={{ color:"rgba(255,255,255,0.8)", fontSize:12, marginTop:2 }}>
              {checkIn} – {checkOut} · {rooms} {rooms===1?"Room":"Rooms"} · {guests} {guests===1?"Guest":"Guests"}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", backgroundColor:"rgba(255,255,255,0.15)", borderRadius:12, padding:10 }}>
          <View style={{ flexDirection:"row", alignItems:"center", gap:5 }}>
            <Ionicons name="moon-outline" size={13} color="rgba(255,255,255,0.85)"/>
            <Text style={{ color:"rgba(255,255,255,0.85)", fontSize:12, fontWeight:"600" }}>{nights} nights</Text>
          </View>
          <View style={{ flexDirection:"row", alignItems:"center", gap:6 }}>
            <Ionicons name="bed-outline" size={13} color="rgba(255,255,255,0.85)"/>
            <TouchableOpacity onPress={()=>setRooms(r=>Math.max(1,r-1))}><Ionicons name="remove-circle-outline" size={16} color="#fff"/></TouchableOpacity>
            <Text style={{ color:"#fff", fontWeight:"800", fontSize:12 }}>{rooms} {rooms===1?"Room":"Rooms"}</Text>
            <TouchableOpacity onPress={()=>setRooms(r=>Math.min(5,r+1))}><Ionicons name="add-circle-outline" size={16} color="#fff"/></TouchableOpacity>
          </View>
          <View style={{ flexDirection:"row", alignItems:"center", gap:6 }}>
            <Ionicons name="people-outline" size={13} color="rgba(255,255,255,0.85)"/>
            <TouchableOpacity onPress={()=>setGuests(g=>Math.max(1,g-1))}><Ionicons name="remove-circle-outline" size={16} color="#fff"/></TouchableOpacity>
            <Text style={{ color:"#fff", fontWeight:"800", fontSize:12 }}>{guests} {guests===1?"Guest":"Guests"}</Text>
            <TouchableOpacity onPress={()=>setGuests(g=>Math.min(10,g+1))}><Ionicons name="add-circle-outline" size={16} color="#fff"/></TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding:Spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.hotel]} tintColor={Colors.hotel}/>}>
        <Text style={{ fontSize:13, fontWeight:"700", color:"#888", marginBottom:12 }}>{HOTELS.length} hotels found</Text>
        {HOTELS.map((h,i) => {
          const totalPrice = h.price * nights * rooms;
          return (
            <View key={i} style={{ backgroundColor:Colors.white, borderRadius:Radius.lg, marginBottom:14, shadowColor:"#000", shadowOpacity:0.05, shadowRadius:8, elevation:2, overflow:"hidden" }}>
              <View style={{ height:120, backgroundColor:Colors.hotel+"15", alignItems:"center", justifyContent:"center" }}>
                <Ionicons name="business" size={48} color={Colors.hotel+"60"}/>
                <View style={{ position:"absolute", top:12, right:12, backgroundColor:h.badgeColor, paddingHorizontal:10, paddingVertical:4, borderRadius:20 }}>
                  <Text style={{ color:"#fff", fontSize:11, fontWeight:"700" }}>{h.badge}</Text>
                </View>
              </View>
              <View style={{ padding:16 }}>
                <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                  <View style={{ flex:1 }}>
                    <Text style={{ fontSize:16, fontWeight:"700", color:Colors.text }}>{h.name}</Text>
                    <View style={{ flexDirection:"row", gap:2, marginTop:4 }}>
                      {Array.from({length:h.stars}).map((_,j)=><Ionicons key={j} name="star" size={11} color="#FFB300"/>)}
                    </View>
                  </View>
                  <View style={{ flexDirection:"row", alignItems:"center", gap:4, backgroundColor:"#E8F5E9", borderRadius:20, paddingHorizontal:8, paddingVertical:4 }}>
                    <Ionicons name="star" size={11} color="#2E7D32"/>
                    <Text style={{ fontSize:12, fontWeight:"700", color:"#2E7D32" }}>{h.rating}</Text>
                  </View>
                </View>
                <View style={{ flexDirection:"row", gap:6, marginBottom:12 }}>
                  {h.amenities.map((a,j)=>(
                    <View key={j} style={{ backgroundColor:"#F5F5F5", paddingHorizontal:8, paddingVertical:4, borderRadius:8 }}>
                      <Text style={{ fontSize:11, color:"#666", fontWeight:"600" }}>{a}</Text>
                    </View>
                  ))}
                </View>
                <View style={{ backgroundColor:Colors.hotel+"08", borderRadius:10, padding:10, marginBottom:12 }}>
                  <View style={{ flexDirection:"row", justifyContent:"space-between", marginBottom:4 }}>
                    <Text style={{ fontSize:11, color:Colors.textSecondary }}>₹{h.price.toLocaleString()} × {nights} night{nights>1?"s":""}</Text>
                    <Text style={{ fontSize:11, fontWeight:"700", color:Colors.text }}>₹{(h.price*nights).toLocaleString()}</Text>
                  </View>
                  {rooms>1&&(
                    <View style={{ flexDirection:"row", justifyContent:"space-between" }}>
                      <Text style={{ fontSize:11, color:Colors.textSecondary }}>× {rooms} room{rooms>1?"s":""}</Text>
                      <Text style={{ fontSize:11, fontWeight:"700", color:Colors.hotel }}>₹{totalPrice.toLocaleString()} total</Text>
                    </View>
                  )}
                </View>
                <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", borderTopWidth:1, borderTopColor:Colors.border, paddingTop:12 }}>
                  <View>
                    <Text style={{ fontSize:22, fontWeight:"900", color:Colors.text }}>
                      ₹{h.price.toLocaleString()}
                      <Text style={{ fontSize:12, fontWeight:"400", color:Colors.textSecondary }}>/night</Text>
                    </Text>
                    <Text style={{ fontSize:11, color:Colors.textSecondary, marginTop:2 }}>₹{totalPrice.toLocaleString()} total · {nights}N · {rooms}R · {guests}G</Text>
                  </View>
                  <TouchableOpacity
                    style={{ backgroundColor:Colors.hotel, paddingHorizontal:22, paddingVertical:11, borderRadius:22 }}
                    onPress={() => handleBookHotel(h)}>
                    <Text style={{ color:"#fff", fontWeight:"800", fontSize:14 }}>Book Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
