import React, { useState, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTripsStore, AITrip, BookingCategory, BookingStatus, Booking } from "../../store/tripsStore";
import { fetchUserBookings, fetchUserAITrips } from "../../services/firebaseService";


const PRIMARY = "#E84C0D";
const DARK    = "#1C1C1E";
const BG      = "#F2F2F7";
const MUTED   = "#8E8E93";
const BORDER  = "#E5E5EA";

function statusColors(s: BookingStatus) {
  if (s === "upcoming")  return { bg:"#E8F5E9", color:"#1B5E20" };
  if (s === "completed") return { bg:"#EEF0FF", color:"#1A237E" };
  return { bg:"#FFEBEE", color:"#B71C1C" };
}

// ── Booking List Screen ───────────────────────────────────────────────────────
function BookingListScreen({ category, onBack }: { category: BookingCategory; onBack: () => void }) {
  const [filter, setFilter]         = useState<"all" | BookingStatus>("all");
  const [refreshing, setRefreshing] = useState(false);

  const liveCategory = useTripsStore((s) =>
    s.bookingCategories.find(c => c.key === category.key) ?? category
  );
  const updateStatus = useTripsStore((s) => s.updateBookingStatus);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const filters: Array<"all" | BookingStatus> = ["all","upcoming","completed","cancelled"];
  const items: Booking[] = filter === "all"
    ? liveCategory.bookings
    : liveCategory.bookings.filter(b => b.status === filter);

  const handleCancel = (b: Booking) => {
    if (b.status === "cancelled") { Alert.alert("Already Cancelled", "This booking is already cancelled."); return; }
    if (b.status === "completed") { Alert.alert("Cannot Cancel", "This booking is already completed."); return; }
    const extra = b as any;
    const passengers: Array<{name:string}> = extra.passengers ?? [];
    const paxNames = passengers.map(p => p.name).join(", ");
    Alert.alert(
      "Cancel Booking",
      `Are you sure you want to cancel?\n\nRoute: ${b.route}\nPNR: ${b.pnr}\nFare: ${b.price}` +
      (paxNames ? `\nPassengers: ${paxNames}` : "") + `\n\nRefund in 5-7 business days.`,
      [
        { text: "Keep Booking", style: "cancel" },
        { text: "Yes, Cancel", style: "destructive", onPress: () => {
          updateStatus(liveCategory.key, b.id, "cancelled");
          Alert.alert("Booking Cancelled ✓",
            `Booking for ${b.route} cancelled.\nPNR: ${b.pnr}\n\nRefund of ${b.price} in 5-7 business days.`,
            [{ text: "OK" }]);
        }},
      ]
    );
  };

  return (
    <View style={{ flex:1, backgroundColor:BG }}>
      <View style={sc.hdr}>
        <TouchableOpacity style={sc.backBtn} onPress={onBack}>
          <Ionicons name="chevron-back" size={20} color={DARK}/>
        </TouchableOpacity>
        <View style={{ flex:1 }}>
          <Text style={sc.hdrTitle}>{liveCategory.label}</Text>
          <Text style={sc.hdrSub}>{liveCategory.bookings.length} booking{liveCategory.bookings.length!==1?"s":""}</Text>
        </View>
        <View style={[sc.iconCircle,{backgroundColor:liveCategory.bg}]}>
          <Text style={{fontSize:20}}>{liveCategory.emoji}</Text>
        </View>
      </View>

      <View style={sc.filterBar}>
        {filters.map(f=>(
          <TouchableOpacity key={f}
            style={[sc.filterChip, filter===f&&{backgroundColor:PRIMARY,borderColor:PRIMARY}]}
            onPress={()=>setFilter(f)}>
            <Text style={[sc.filterChipTxt, filter===f&&{color:"#fff"}]}>
              {f==="all"?"All":f.charAt(0).toUpperCase()+f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{padding:14, paddingBottom:40}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={liveCategory.color} colors={[liveCategory.color]}/>}>
        {items.length===0 ? (
          <View style={sc.empty}>
            <Text style={{fontSize:44,marginBottom:14}}>📭</Text>
            <Text style={sc.emptyTitle}>No {filter==="all"?"":filter+" "}{liveCategory.label.toLowerCase()}</Text>
            <Text style={sc.emptySub}>{filter==="all"?`Your ${liveCategory.label.toLowerCase()} bookings will appear here`:`No ${filter} bookings found`}</Text>
          </View>
        ) : items.map(b => {
          const ss = statusColors(b.status);
          const extra = b as any;
          const passengers: Array<{name:string;gender:string;age:string}> = extra.passengers ?? [];
          const contact: {email?:string;phone?:string} = extra.contact ?? {};
          const idProof: {type?:string;number?:string} = extra.idProof ?? {};
          const isCancelled = b.status === "cancelled";
          const isCompleted = b.status === "completed";
          return (
            <View key={b.id} style={[sc.bookingCard,{borderLeftColor:isCancelled?"#B71C1C":liveCategory.color,borderLeftWidth:4},isCancelled&&{opacity:0.75}]}>
              <View style={sc.bookingTop}>
                <Text style={[sc.bookingRoute,isCancelled&&{textDecorationLine:"line-through",color:MUTED}]}>{b.route}</Text>
                <View style={[sc.statusBadge,{backgroundColor:ss.bg}]}>
                  <Text style={[sc.statusBadgeTxt,{color:ss.color}]}>{b.status.charAt(0).toUpperCase()+b.status.slice(1)}</Text>
                </View>
              </View>
              {!!b.carrier&&(<View style={sc.infoRow}><Ionicons name="business-outline" size={13} color={isCancelled?MUTED:liveCategory.color}/><Text style={[sc.infoTxt,isCancelled&&{color:MUTED}]}>{b.carrier}</Text></View>)}
              {!!b.date&&(<View style={sc.infoRow}><Ionicons name="calendar-outline" size={13} color={isCancelled?MUTED:liveCategory.color}/><Text style={[sc.infoTxt,isCancelled&&{color:MUTED}]}>{b.date}{b.time?`  ·  ${b.time}`:""}</Text></View>)}
              {passengers.length>0&&(
                <View style={sc.sectionBox}>
                  <Text style={sc.sectionLabel}>PASSENGERS</Text>
                  {passengers.map((ps,i)=>(
                    <View key={i} style={sc.passengerRow}>
                      <View style={[sc.passengerNum,{backgroundColor:isCancelled?MUTED:liveCategory.color}]}><Text style={sc.passengerNumTxt}>{i+1}</Text></View>
                      <View style={sc.passengerInfo}>
                        <Text style={sc.passengerName} numberOfLines={1}>{ps.name||"—"}</Text>
                        <Text style={sc.passengerMeta}>{ps.gender||"—"}  ·  Age {ps.age||"—"}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
              {(!!contact.email||!!contact.phone)&&(
                <View style={sc.sectionBox}>
                  <Text style={sc.sectionLabel}>CONTACT</Text>
                  {!!contact.email&&(<View style={sc.infoRow}><Ionicons name="mail-outline" size={13} color={isCancelled?MUTED:liveCategory.color}/><Text style={[sc.infoTxt,isCancelled&&{color:MUTED}]} numberOfLines={1}>{contact.email}</Text></View>)}
                  {!!contact.phone&&(<View style={sc.infoRow}><Ionicons name="call-outline" size={13} color={isCancelled?MUTED:liveCategory.color}/><Text style={[sc.infoTxt,isCancelled&&{color:MUTED}]}>{contact.phone}</Text></View>)}
                </View>
              )}
              {!!idProof.number&&(
                <View style={sc.sectionBox}>
                  <Text style={sc.sectionLabel}>ID PROOF</Text>
                  <View style={sc.infoRow}><Ionicons name="card-outline" size={13} color={isCancelled?MUTED:liveCategory.color}/><Text style={[sc.infoTxt,isCancelled&&{color:MUTED}]}>{idProof.type}  ·  {idProof.number}</Text></View>
                </View>
              )}
              {isCancelled&&(<View style={sc.cancelledBanner}><Ionicons name="close-circle" size={14} color="#B71C1C"/><Text style={sc.cancelledBannerTxt}>This booking has been cancelled. Refund in 5-7 business days.</Text></View>)}
              <View style={sc.dividerLine}/>
              <View style={sc.pnrPriceRow}>
                <View style={sc.pnrBox}>
                  <Text style={sc.pnrLabel}>PNR / Booking ID</Text>
                  <Text style={sc.pnrTxt}>{b.pnr}</Text>
                </View>
                <View style={{alignItems:"flex-end"}}>
                  <Text style={sc.priceLabel}>Total Fare</Text>
                  <Text style={[sc.bookingPrice,{color:isCancelled?MUTED:liveCategory.color},isCancelled&&{textDecorationLine:"line-through"}]}>{b.price}</Text>
                  {isCancelled&&<Text style={{fontSize:10,color:"#2E7D32",fontWeight:"700",marginTop:2}}>Refund pending</Text>}
                </View>
              </View>
              <View style={sc.actionRow}>
                <TouchableOpacity style={[sc.actionBtnPrimary,{backgroundColor:isCancelled?MUTED:liveCategory.color}]}
                  onPress={()=>Alert.alert(isCancelled?"Cancelled Booking":"Booking Details",
                    `Route: ${b.route}\nCarrier: ${b.carrier}\nDate: ${b.date}\nPNR: ${b.pnr}\nFare: ${b.price}\nStatus: ${b.status.toUpperCase()}` +
                    (passengers.length>0?`\n\nPassengers:\n${passengers.map((ps,i)=>`${i+1}. ${ps.name} · ${ps.gender} · Age ${ps.age}`).join("\n")}`:"") +
                    (contact.email?`\n\nEmail: ${contact.email}`:"") + (contact.phone?`\nPhone: ${contact.phone}`:"") +
                    (idProof.number?`\nID: ${idProof.type} - ${idProof.number}`:""))}>
                  <Ionicons name="document-text-outline" size={14} color="#fff"/>
                  <Text style={sc.actionBtnPrimaryTxt}>{isCancelled?"View Details":"View Ticket"}</Text>
                </TouchableOpacity>
                {isCancelled ? (
                  <TouchableOpacity style={[sc.actionBtnSecondary,{borderColor:"#2E7D32"}]} onPress={()=>router.push("/(tabs)/search" as any)}>
                    <Ionicons name="refresh-outline" size={13} color="#2E7D32"/><Text style={[sc.actionBtnSecondaryTxt,{color:"#2E7D32"}]}>Rebook</Text>
                  </TouchableOpacity>
                ) : isCompleted ? (
                  <TouchableOpacity style={[sc.actionBtnSecondary,{borderColor:liveCategory.color}]} onPress={()=>router.push("/(tabs)/search" as any)}>
                    <Ionicons name="repeat-outline" size={13} color={liveCategory.color}/><Text style={[sc.actionBtnSecondaryTxt,{color:liveCategory.color}]}>Book Again</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={[sc.actionBtnSecondary,{borderColor:"#B71C1C"}]} onPress={()=>handleCancel(b)}>
                    <Ionicons name="close-circle-outline" size={13} color="#B71C1C"/><Text style={[sc.actionBtnSecondaryTxt,{color:"#B71C1C"}]}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function MyTripsScreen() {
  const [refreshing,   setRefreshing]   = useState(false);
  const [openCategory, setOpenCategory] = useState<BookingCategory | null>(null);
  const [loading,      setLoading]      = useState(true);

  const aiTrips           = useTripsStore(s => s.aiTrips);
  const bookingCategories = useTripsStore(s => s.bookingCategories);
  const deleteAITrip      = useTripsStore(s => s.deleteAITrip);
  const setBookingsFromFirebase = useTripsStore(s => s.setBookingsFromFirebase);
  const setAITripsFromFirebase  = useTripsStore(s => s.setAITripsFromFirebase);

  // ✅ Load from Firestore on mount — filtered by logged-in user's UID
  const loadFromFirebase = async () => {
    try {
      const [bookings, trips] = await Promise.all([
        fetchUserBookings(),
        fetchUserAITrips(),
      ]);
      if (bookings.length > 0) setBookingsFromFirebase(bookings);
      if (trips.length > 0)    setAITripsFromFirebase(trips);
    } catch (e) {
      console.log("Load error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFromFirebase(); }, []);

  const totalUpcoming = bookingCategories.reduce(
    (sum, cat) => sum + cat.bookings.filter(b => b.status==="upcoming").length, 0
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadFromFirebase().finally(() => setRefreshing(false));
  };

  const confirmDelete = (id: string) => {
    Alert.alert("Delete Trip","Remove this AI-planned trip?",[
      {text:"Cancel",style:"cancel"},
      {text:"Delete",style:"destructive",onPress:()=>deleteAITrip(id)},
    ]);
  };

  const openAITrip = (trip: AITrip) => {
    if (trip.rawItinerary) {
      router.push({pathname:"/screens/itinerary-detail" as any,params:{data:JSON.stringify(trip.rawItinerary)}});
      return;
    }
    const titleParts  = trip.title.split("-Day ");
    const destination = titleParts.length>1?titleParts[1].trim():trip.title;
    const budget      = trip.tags[1]??"Budget";
    const travelerType= trip.tags[0]??"Solo";
    const convertedItinerary = trip.itinerary.map((d,i)=>({
      day:i+1,
      activities:(d.acts||[]).map((a:any)=>({
        name:a.name||"Activity",description:a.detail||"Explore and enjoy",
        time:a.time||"Morning",duration:"1-2 hours",cost:"Free",
        mapQuery:`${a.name||"Activity"}, ${destination}`,
      })),
    }));
    const bl=budget.toLowerCase();
    const hotels=bl.includes("luxury")?[
      {name:`The Taj ${destination}`,amenities:["Pool","Spa","Fine Dining","WiFi"],pricePerNight:12000},
      {name:`ITC Grand ${destination}`,amenities:["Rooftop Pool","Multi-cuisine","Bar"],pricePerNight:9500},
    ]:bl.includes("moderate")||bl.includes("mid")?[
      {name:`Radisson Blu ${destination}`,amenities:["Pool","Gym","Restaurant","WiFi"],pricePerNight:4500},
      {name:`Lemon Tree ${destination}`,amenities:["Restaurant","WiFi","Gym","AC"],pricePerNight:3200},
    ]:[
      {name:`FabHotel Prime ${destination}`,amenities:["WiFi","AC","Housekeeping"],pricePerNight:1200},
      {name:`OYO Rooms ${destination} Center`,amenities:["WiFi","AC","TV"],pricePerNight:800},
    ];
    router.push({pathname:"/screens/itinerary-detail" as any,params:{data:JSON.stringify({
      days:trip.days,destination,budget,travelerType,hotels,itinerary:convertedItinerary,
      tips:[`Best time to visit ${destination} during pleasant months.`,`Carry water & comfortable shoes.`,`Book in advance during peak season.`,`Try local street food!`],
    })}});
  };

  if (openCategory) {
    return (
      <SafeAreaView style={{flex:1,backgroundColor:BG}} edges={["top"]}>
        <BookingListScreen category={openCategory} onBack={()=>setOpenCategory(null)}/>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={[sc.safe,{justifyContent:"center",alignItems:"center"}]} edges={["top"]}>
        <ActivityIndicator size="large" color={PRIMARY}/>
        <Text style={{color:MUTED,marginTop:12,fontSize:14}}>Loading your trips...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={sc.safe} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:40}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} colors={[PRIMARY]}/>}>

        <View style={sc.sectionHeader}>
          <Text style={sc.pageTitle}>My Trips</Text>
          <Text style={sc.tripCount}>{aiTrips.length} trip{aiTrips.length!==1?"s":""}</Text>
        </View>

        {aiTrips.length===0?(
          <View style={sc.empty}>
            <Text style={{fontSize:40,marginBottom:12}}>🗺️</Text>
            <Text style={sc.emptyTitle}>No AI trips planned yet</Text>
            <Text style={sc.emptySub}>Tap below to plan your first trip with AI</Text>
          </View>
        ):aiTrips.map(trip=>(
          <TouchableOpacity key={trip.id} style={sc.aiCard} onPress={()=>openAITrip(trip)} activeOpacity={0.82}>
            <View style={sc.aiCardLeft}>
              <Text style={{fontSize:30}}>{trip.emoji}</Text>
              <View style={{flex:1}}>
                <Text style={sc.aiTitle}>{trip.title}</Text>
                <Text style={sc.aiMeta}>{trip.days} days · {trip.tags.join(" · ")}</Text>
                <Text style={sc.aiDate}>Planned on {trip.planned}</Text>
                <View style={{flexDirection:"row",gap:6,flexWrap:"wrap"}}>
                  {trip.tags.map((tag,i)=>(
                    <View key={i} style={[sc.aiTag,{backgroundColor:trip.color+"18"}]}>
                      <Text style={[sc.aiTagTxt,{color:trip.color}]}>
                        {tag==="Family"?"👨‍👩‍👧":tag==="Luxury"?"💎":tag==="Solo"?"🧍":tag==="Couple"?"👫":tag==="Friends"?"👥":"🏷️"} {tag}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
            <TouchableOpacity style={{padding:4}} onPress={()=>confirmDelete(trip.id)}>
              <Ionicons name="trash-outline" size={18} color="#C7C7CC"/>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={sc.ghostBtn} onPress={()=>router.push("/(tabs)/ai-planner" as any)}>
          <Ionicons name="sparkles" size={14} color={PRIMARY}/>
          <Text style={sc.ghostBtnTxt}>Plan a new trip with AI</Text>
          <Ionicons name="arrow-forward" size={13} color={PRIMARY}/>
        </TouchableOpacity>

        <View style={sc.divider}/>

        <View style={sc.bookingsHeader}>
          <View>
            <Text style={sc.bookingsEyebrow}>✦ BOOKINGS</Text>
            <Text style={sc.bookingsTitle}>My Bookings</Text>
          </View>
          {totalUpcoming>0&&(
            <View style={sc.upcomingBadge}>
              <Text style={sc.upcomingNum}>{totalUpcoming}</Text>
              <Text style={sc.upcomingLbl}>Upcoming</Text>
            </View>
          )}
        </View>

        {bookingCategories.map(cat=>{
          const upcoming  = cat.bookings.filter(b=>b.status==="upcoming").length;
          const completed = cat.bookings.filter(b=>b.status==="completed").length;
          const cancelled = cat.bookings.filter(b=>b.status==="cancelled").length;
          const total     = cat.bookings.length;
          return (
            <TouchableOpacity key={cat.key} style={sc.bookCard}
              onPress={()=>setOpenCategory(cat)} activeOpacity={0.82}>
              <View style={[sc.accentBar,{backgroundColor:cat.color}]}/>
              <View style={[sc.bookIcon,{backgroundColor:cat.bg}]}>
                <Text style={{fontSize:22}}>{cat.emoji}</Text>
              </View>
              <View style={{flex:1,minWidth:0}}>
                <Text style={sc.bookLabel}>{cat.label}</Text>
                <Text style={sc.bookLastTrip} numberOfLines={1}>{cat.lastTrip||"No bookings yet"}</Text>
                <View style={{flexDirection:"row",gap:5,flexWrap:"wrap"}}>
                  {upcoming>0&&<View style={[sc.bookBadge,{backgroundColor:"#E8F5E9"}]}><Text style={[sc.bookBadgeTxt,{color:"#1B5E20"}]}>{upcoming} upcoming</Text></View>}
                  {completed>0&&<View style={[sc.bookBadge,{backgroundColor:"#EEF0FF"}]}><Text style={[sc.bookBadgeTxt,{color:"#1A237E"}]}>{completed} done</Text></View>}
                  {cancelled>0&&<View style={[sc.bookBadge,{backgroundColor:"#FFEBEE"}]}><Text style={[sc.bookBadgeTxt,{color:"#B71C1C"}]}>{cancelled} cancelled</Text></View>}
                  {total===0&&<View style={[sc.bookBadge,{backgroundColor:"#F5F5F5"}]}><Text style={[sc.bookBadgeTxt,{color:"#888"}]}>Tap to book</Text></View>}
                </View>
              </View>
              <View style={{alignItems:"flex-end",gap:2,marginRight:4}}>
                <Text style={[sc.bookTotal,{color:cat.color}]}>{total}</Text>
                <Text style={sc.bookTotalLbl}>trips</Text>
                <Ionicons name="chevron-forward" size={15} color="#C7C7CC"/>
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={[sc.ghostBtn,{marginTop:6,marginBottom:20}]}
          onPress={()=>router.push("/(tabs)/search" as any)}>
          <Ionicons name="add-circle-outline" size={15} color={PRIMARY}/>
          <Text style={sc.ghostBtnTxt}>Book a new trip</Text>
          <Ionicons name="arrow-forward" size={13} color={PRIMARY}/>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const sc = StyleSheet.create({
  safe:             {flex:1,backgroundColor:BG},
  hdr:              {flexDirection:"row",alignItems:"center",gap:10,padding:14,backgroundColor:"#fff",borderBottomWidth:1,borderBottomColor:BORDER},
  backBtn:          {width:34,height:34,borderRadius:17,backgroundColor:BG,alignItems:"center",justifyContent:"center"},
  hdrTitle:         {fontSize:17,fontWeight:"800",color:DARK},
  hdrSub:           {fontSize:12,color:MUTED},
  iconCircle:       {width:40,height:40,borderRadius:20,alignItems:"center",justifyContent:"center"},
  filterBar:        {flexDirection:"row",paddingHorizontal:14,paddingVertical:12,gap:8,backgroundColor:"#fff",borderBottomWidth:1,borderBottomColor:BORDER},
  filterChip:       {flex:1,alignItems:"center",justifyContent:"center",paddingVertical:9,borderRadius:22,borderWidth:1.5,borderColor:BORDER,backgroundColor:"#F8F8F8"},
  filterChipTxt:    {fontSize:12,fontWeight:"700",color:MUTED},
  empty:            {alignItems:"center",paddingVertical:48,paddingHorizontal:24},
  emptyTitle:       {fontSize:15,fontWeight:"700",color:DARK,marginBottom:5},
  emptySub:         {fontSize:12,color:MUTED,textAlign:"center"},
  bookingCard:      {backgroundColor:"#fff",borderRadius:18,padding:16,marginBottom:14,borderWidth:1,borderColor:BORDER,overflow:"hidden"},
  bookingTop:       {flexDirection:"row",alignItems:"flex-start",justifyContent:"space-between",marginBottom:10,gap:8},
  bookingRoute:     {fontSize:17,fontWeight:"900",color:DARK,flex:1},
  statusBadge:      {paddingHorizontal:10,paddingVertical:4,borderRadius:20,flexShrink:0},
  statusBadgeTxt:   {fontSize:11,fontWeight:"700"},
  infoRow:          {flexDirection:"row",alignItems:"center",gap:8,marginBottom:5},
  infoTxt:          {fontSize:13,color:DARK,fontWeight:"500",flex:1},
  sectionBox:       {backgroundColor:"#F8F8F8",borderRadius:10,padding:10,marginTop:6,marginBottom:4},
  sectionLabel:     {fontSize:9,fontWeight:"800",color:MUTED,letterSpacing:1.5,marginBottom:8},
  passengerRow:     {flexDirection:"row",alignItems:"center",gap:10,marginBottom:8,paddingRight:4},
  passengerNum:     {width:26,height:26,borderRadius:13,alignItems:"center",justifyContent:"center",flexShrink:0},
  passengerNumTxt:  {color:"#fff",fontSize:12,fontWeight:"800"},
  passengerInfo:    {flex:1},
  passengerName:    {fontSize:14,fontWeight:"700",color:DARK},
  passengerMeta:    {fontSize:12,color:MUTED,marginTop:1},
  cancelledBanner:  {flexDirection:"row",alignItems:"center",gap:6,backgroundColor:"#FFEBEE",borderRadius:8,padding:10,marginTop:6},
  cancelledBannerTxt:{fontSize:12,color:"#B71C1C",fontWeight:"600",flex:1},
  dividerLine:      {height:1,backgroundColor:BORDER,marginVertical:12},
  pnrPriceRow:      {flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:14},
  pnrBox:           {flex:1},
  pnrLabel:         {fontSize:10,color:MUTED,fontWeight:"600",marginBottom:3},
  pnrTxt:           {fontSize:13,fontWeight:"800",color:DARK,fontFamily:"monospace"},
  priceLabel:       {fontSize:10,color:MUTED,fontWeight:"600",marginBottom:3},
  bookingPrice:     {fontSize:20,fontWeight:"900"},
  actionRow:        {flexDirection:"row",gap:10},
  actionBtnPrimary: {flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:11,borderRadius:12},
  actionBtnPrimaryTxt:{fontSize:13,fontWeight:"700",color:"#fff"},
  actionBtnSecondary:{flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:11,borderRadius:12,borderWidth:1.5,borderColor:BORDER,backgroundColor:"#fff"},
  actionBtnSecondaryTxt:{fontSize:13,fontWeight:"700",color:DARK},
  sectionHeader:    {flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:18,paddingTop:18,paddingBottom:10},
  pageTitle:        {fontSize:22,fontWeight:"900",color:DARK},
  tripCount:        {fontSize:13,color:MUTED,fontWeight:"600"},
  aiCard:           {backgroundColor:"#fff",marginHorizontal:14,marginBottom:10,borderRadius:18,padding:16,flexDirection:"row",alignItems:"flex-start",justifyContent:"space-between",borderWidth:1,borderColor:BORDER},
  aiCardLeft:       {flexDirection:"row",alignItems:"flex-start",gap:12,flex:1},
  aiTitle:          {fontSize:16,fontWeight:"800",color:DARK,marginBottom:2},
  aiMeta:           {fontSize:12,color:MUTED,marginBottom:2},
  aiDate:           {fontSize:11,color:"#C7C7CC",marginBottom:8},
  aiTag:            {paddingHorizontal:9,paddingVertical:4,borderRadius:20},
  aiTagTxt:         {fontSize:11,fontWeight:"700"},
  ghostBtn:         {flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,marginHorizontal:14,marginTop:4,paddingVertical:13,borderRadius:14,borderWidth:1.5,borderColor:PRIMARY+"40",backgroundColor:PRIMARY+"08"},
  ghostBtnTxt:      {fontSize:14,fontWeight:"700",color:PRIMARY,flex:1,textAlign:"center"},
  divider:          {height:8,backgroundColor:"#EBEBEB",marginTop:18},
  bookingsHeader:   {flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:18,paddingTop:18,paddingBottom:12},
  bookingsEyebrow:  {fontSize:10,fontWeight:"800",color:PRIMARY,letterSpacing:2,marginBottom:3},
  bookingsTitle:    {fontSize:22,fontWeight:"900",color:DARK},
  upcomingBadge:    {alignItems:"center",backgroundColor:"#FFF3EE",borderRadius:14,paddingHorizontal:14,paddingVertical:8,borderWidth:1,borderColor:"#FFE0D0"},
  upcomingNum:      {fontSize:22,fontWeight:"900",color:PRIMARY,lineHeight:26},
  upcomingLbl:      {fontSize:10,fontWeight:"700",color:PRIMARY},
  bookCard:         {flexDirection:"row",alignItems:"center",backgroundColor:"#fff",marginHorizontal:14,marginBottom:10,borderRadius:18,overflow:"hidden",borderWidth:1,borderColor:BORDER},
  accentBar:        {width:4,alignSelf:"stretch"},
  bookIcon:         {width:50,height:50,borderRadius:14,alignItems:"center",justifyContent:"center",marginHorizontal:12,flexShrink:0},
  bookLabel:        {fontSize:15,fontWeight:"800",color:DARK,marginBottom:2},
  bookLastTrip:     {fontSize:12,color:MUTED,marginBottom:6},
  bookBadge:        {paddingHorizontal:8,paddingVertical:3,borderRadius:20},
  bookBadgeTxt:     {fontSize:10,fontWeight:"700"},
  bookTotal:        {fontSize:19,fontWeight:"900"},
  bookTotalLbl:     {fontSize:10,color:"#C7C7CC",fontWeight:"600"},
});
