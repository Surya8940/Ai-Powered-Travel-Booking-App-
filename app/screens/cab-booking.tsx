import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Animated, Dimensions, Platform,
  KeyboardAvoidingView, ActivityIndicator, RefreshControl,
} from "react-native";
import { WebView } from "react-native-webview";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useTripsStore } from "../../store/tripsStore";


const { height } = Dimensions.get("window");
const CAB_COLOR = "#2E7D32";
const PRIMARY   = "#E84C0D";

const CAB_TYPES = [
  { key:"Auto",   emoji:"🛺", label:"Auto",     capacity:"Upto 3 passengers", eta:2, base:89,  perKm:10 },
  { key:"Bike",   emoji:"🏍️", label:"Bike",     capacity:"1 passenger",       eta:1, base:49,  perKm:7  },
  { key:"Scooty", emoji:"🛵", label:"Scooty",   capacity:"1 passenger",       eta:1, base:39,  perKm:6  },
  { key:"Mini",   emoji:"🚗", label:"Mini Car", capacity:"Upto 4 passengers", eta:3, base:149, perKm:13 },
  { key:"Sedan",  emoji:"🚙", label:"Sedan",    capacity:"Upto 4 passengers", eta:5, base:199, perKm:15 },
  { key:"SUV",    emoji:"🚐", label:"SUV",      capacity:"Upto 6 passengers", eta:8, base:299, perKm:19 },
];

type Loc = { name:string; sub:string };

function getSuggestions(q: string): Loc[] {
  if (!q || q.length < 2) return [];
  const lower = q.toLowerCase();
  const DB: Loc[] = [
    { name:"Kempegowda Intl Airport (BLR)", sub:"Devanahalli, Bangalore" },
    { name:"Bangalore City Railway Station", sub:"Majestic, Bangalore"   },
    { name:"KSRTC Central Bus Stand",        sub:"Majestic, Bangalore"   },
    { name:"Indiranagar",                    sub:"Bangalore"             },
    { name:"Koramangala 5th Block",          sub:"Bangalore"             },
    { name:"HSR Layout Sector 2",            sub:"Bangalore"             },
    { name:"Electronic City Phase 1",        sub:"Bangalore"             },
    { name:"Whitefield",                     sub:"Bangalore"             },
    { name:"MG Road Metro Station",          sub:"Bangalore"             },
    { name:"Jayanagar 4th Block",            sub:"Bangalore"             },
    { name:"Mysore Palace",                  sub:"Mysore"                },
    { name:"Mysore Railway Station",         sub:"Mysore"                },
    { name:"Mysore Bus Stand",               sub:"Mysore"                },
    { name:"Hebbal Flyover",                 sub:"Bangalore"             },
    { name:"Marathahalli Bridge",            sub:"Bangalore"             },
    { name:"Silk Board Junction",            sub:"Bangalore"             },
    { name:"BTM Layout",                     sub:"Bangalore"             },
    { name:"JP Nagar Phase 6",               sub:"Bangalore"             },
    { name:"Yelahanka",                      sub:"Bangalore"             },
    { name:"Bannerghatta Road",              sub:"Bangalore"             },
  ];
  return DB.filter(l =>
    l.name.toLowerCase().includes(lower) ||
    l.sub.toLowerCase().includes(lower)
  ).slice(0, 4);
}

const LEAFLET_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; }
    .leaflet-control-attribution { font-size:8px; }
    .leaflet-control-zoom a { border-radius:8px !important; border:none !important; color:#2E7D32 !important; font-weight:900 !important; box-shadow:0 2px 8px rgba(0,0,0,0.15) !important; margin-bottom:3px !important; }
    #mode-bar { position:absolute; top:10px; left:50%; transform:translateX(-50%); z-index:1000; display:flex; background:#fff; border-radius:30px; padding:4px; gap:4px; box-shadow:0 2px 12px rgba(0,0,0,0.2); }
    .mode-btn { padding:6px 16px; border-radius:24px; font-size:12px; font-weight:700; border:none; cursor:pointer; transition:all 0.2s; color:#888; background:transparent; }
    .mode-btn.active-pickup { background:#2E7D32; color:#fff; }
    .mode-btn.active-drop   { background:#E84C0D; color:#fff; }
    #tap-hint { position:absolute; bottom:12px; left:50%; transform:translateX(-50%); z-index:1000; background:rgba(0,0,0,0.65); color:#fff; padding:6px 14px; border-radius:20px; font-size:11px; font-weight:600; white-space:nowrap; pointer-events:none; }
  </style>
</head>
<body>
<div id="map"></div>
<div id="mode-bar">
  <button class="mode-btn active-pickup" id="btn-pickup" onclick="setMode('pickup')">● Set Pickup</button>
  <button class="mode-btn" id="btn-drop" onclick="setMode('drop')">● Set Drop</button>
</div>
<div id="tap-hint">Tap map to set pickup</div>
<script>
  var map = L.map('map', { zoomControl:true, attributionControl:true }).setView([12.9716, 77.5946], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom:19, attribution:'© OpenStreetMap' }).addTo(map);
  var mode = 'pickup'; var pickupMarker = null; var dropMarker = null; var routeLine = null;
  function setMode(m) {
    mode = m;
    document.getElementById('btn-pickup').className = 'mode-btn' + (m==='pickup' ? ' active-pickup' : '');
    document.getElementById('btn-drop').className   = 'mode-btn' + (m==='drop'   ? ' active-drop'   : '');
    document.getElementById('tap-hint').textContent  = m === 'pickup' ? 'Tap map to set pickup' : 'Tap map to set drop';
  }
  function makeIcon(color, label) {
    var html = '<div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));"><div style="background:#fff;color:'+color+';padding:3px 9px;border-radius:20px;font-size:11px;font-weight:800;white-space:nowrap;border:2px solid '+color+';margin-bottom:4px;">'+label+'</div><svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg"><path d="M14 0 C6.268 0 0 6.268 0 14 C0 24.5 14 36 14 36 C14 36 28 24.5 28 14 C28 6.268 21.732 0 14 0Z" fill="'+color+'"/><circle cx="14" cy="13" r="6" fill="white" opacity="0.9"/></svg></div>';
    return L.divIcon({ className:'', html:html, iconAnchor:[14,56] });
  }
  function haversineKm(p1, p2) {
    var R=6371; var dLat=(p2.lat-p1.lat)*Math.PI/180; var dLng=(p2.lng-p1.lng)*Math.PI/180;
    var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(p1.lat*Math.PI/180)*Math.cos(p2.lat*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
    return Math.round(6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))*1.3);
  }
  function drawRoute() {
    if (routeLine) { map.removeLayer(routeLine); routeLine=null; }
    if (!pickupMarker||!dropMarker) return;
    var p1=pickupMarker.getLatLng(); var p2=dropMarker.getLatLng();
    var mid=L.latLng((p1.lat+p2.lat)/2+Math.abs(p1.lat-p2.lat)*0.15,(p1.lng+p2.lng)/2);
    routeLine=L.polyline([p1,mid,p2],{color:'#2E7D32',weight:5,opacity:0.9,dashArray:'12,7',lineCap:'round'}).addTo(map);
    map.fitBounds(L.latLngBounds(p1,p2),{padding:[60,60]});
    var km=haversineKm(p1,p2); var mins=Math.round((km/25)*60);
    sendToRN({type:'routeInfo',km:km,mins:mins});
  }
  function reverseGeocode(lat,lng,callback) {
    fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat='+lat+'&lon='+lng+'&zoom=16&addressdetails=1',{headers:{'Accept-Language':'en'}})
      .then(function(r){return r.json();}).then(function(data){
        var a=data.address||{}; var name=a.road||a.neighbourhood||a.suburb||a.city_district||a.city||a.town||a.village||'Location';
        var sub=a.suburb||a.city_district||a.city||a.town||'';
        if(sub&&sub!==name) name=name+', '+sub; callback(name,lat,lng);
      }).catch(function(){ callback('Lat:'+lat.toFixed(4)+' Lng:'+lng.toFixed(4),lat,lng); });
  }
  map.on('click',function(e){
    var lat=e.latlng.lat; var lng=e.latlng.lng;
    reverseGeocode(lat,lng,function(name){
      if(mode==='pickup'){
        if(pickupMarker) map.removeLayer(pickupMarker);
        pickupMarker=L.marker([lat,lng],{icon:makeIcon('#2E7D32',name)}).addTo(map);
        sendToRN({type:'pickupSet',label:name,lat:lat,lng:lng});
        if(dropMarker){drawRoute();}else{setMode('drop');sendToRN({type:'modeChanged',mode:'drop'});}
      }else{
        if(dropMarker) map.removeLayer(dropMarker);
        dropMarker=L.marker([lat,lng],{icon:makeIcon('#E84C0D',name)}).addTo(map);
        sendToRN({type:'dropSet',label:name,lat:lat,lng:lng});
        if(pickupMarker) drawRoute();
      }
    });
  });
  function sendToRN(obj){var msg=JSON.stringify(obj);if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(msg);}else{window.postMessage(msg,'*');}}
  function handleMsg(raw){
    try{
      var msg=JSON.parse(raw);
      if(msg.type==='setPickupCoords'){if(pickupMarker)map.removeLayer(pickupMarker);pickupMarker=L.marker([msg.lat,msg.lng],{icon:makeIcon('#2E7D32',msg.label)}).addTo(map);if(dropMarker)drawRoute();else map.setView([msg.lat,msg.lng],13);}
      else if(msg.type==='setDropCoords'){if(dropMarker)map.removeLayer(dropMarker);dropMarker=L.marker([msg.lat,msg.lng],{icon:makeIcon('#E84C0D',msg.label)}).addTo(map);if(pickupMarker)drawRoute();else map.setView([msg.lat,msg.lng],13);}
      else if(msg.type==='setMode'){setMode(msg.mode);}
      else if(msg.type==='clear'){if(pickupMarker){map.removeLayer(pickupMarker);pickupMarker=null;}if(dropMarker){map.removeLayer(dropMarker);dropMarker=null;}if(routeLine){map.removeLayer(routeLine);routeLine=null;}map.setView([12.9716,77.5946],13);setMode('pickup');sendToRN({type:'routeInfo',km:0,mins:0});}
    }catch(e){}
  }
  document.addEventListener('message',function(e){handleMsg(e.data);});
  window.addEventListener('message',function(e){handleMsg(e.data);});
</script>
</body>
</html>
`;

const COORDS_DB: Record<string,[number,number]> = {
  'airport':[13.1989,77.7068],'kempegowda':[13.1989,77.7068],'blr':[13.1989,77.7068],
  'majestic':[12.9767,77.5713],'railway station':[12.9767,77.5713],'bus stand':[12.9760,77.5708],
  'indiranagar':[12.9784,77.6408],'koramangala':[12.9352,77.6245],'hsr layout':[12.9116,77.6389],
  'electronic city':[12.8399,77.6770],'whitefield':[12.9698,77.7499],'mg road':[12.9757,77.6011],
  'jayanagar':[12.9300,77.5832],'hebbal':[13.0352,77.5970],'marathahalli':[12.9591,77.6974],
  'silk board':[12.9172,77.6230],'btm layout':[12.9166,77.6101],'jp nagar':[12.9102,77.5847],
  'yelahanka':[13.1005,77.5963],'bannerghatta':[12.8007,77.5773],
  'mysore':[12.2958,76.6394],'bangalore':[12.9716,77.5946],'bengaluru':[12.9716,77.5946],
};

function coordsFor(name: string): [number,number]|null {
  const lower = name.toLowerCase();
  for (const key of Object.keys(COORDS_DB)) {
    if (lower.includes(key)) return COORDS_DB[key];
  }
  return null;
}

function LeafletMap({ pickup, drop, loading, routeReady, mapMode, onPickupSet, onDropSet, onRouteInfo }: {
  pickup:string; drop:string; loading:boolean; routeReady:boolean; mapMode:"pickup"|"drop";
  onPickupSet:(label:string)=>void; onDropSet:(label:string)=>void; onRouteInfo:(km:number, mins:number)=>void;
}) {
  const webRef    = useRef<WebView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (loading) {
      Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue:0.3, duration:500, useNativeDriver:true }),
        Animated.timing(pulseAnim, { toValue:1,   duration:500, useNativeDriver:true }),
      ])).start();
    } else { pulseAnim.setValue(1); }
  }, [loading]);
  const send = (obj: object) => webRef.current?.postMessage(JSON.stringify(obj));
  useEffect(() => { if (!pickup) return; const c = coordsFor(pickup); if (c) send({ type:"setPickupCoords", lat:c[0], lng:c[1], label:pickup }); }, [pickup]);
  useEffect(() => { if (!drop)   return; const c = coordsFor(drop);   if (c) send({ type:"setDropCoords",   lat:c[0], lng:c[1], label:drop   }); }, [drop]);
  useEffect(() => { send({ type:"setMode", mode:mapMode }); }, [mapMode]);
  const onMessage = (e: any) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if      (msg.type === "pickupSet") onPickupSet(msg.label);
      else if (msg.type === "dropSet")   onDropSet(msg.label);
      else if (msg.type === "routeInfo") onRouteInfo(msg.km, msg.mins);
    } catch {}
  };
  return (
    <View style={fm.container}>
      <WebView ref={webRef} source={{ html:LEAFLET_HTML }} style={{ flex:1 }} scrollEnabled={false}
        javaScriptEnabled domStorageEnabled originWhitelist={["*"]} mixedContentMode="always"
        onMessage={onMessage} onError={()=>{}}/>
      {loading && (
        <Animated.View style={[fm.loadOverlay, { opacity:pulseAnim }]}>
          <ActivityIndicator size="large" color={CAB_COLOR}/>
          <Text style={fm.loadTxt}>Finding best route…</Text>
        </Animated.View>
      )}
      <View style={fm.mapLabel}>
        <Ionicons name="map" size={11} color="#666"/>
        <Text style={{ fontSize:10, color:"#666", fontWeight:"600" }}>Map</Text>
      </View>
    </View>
  );
}

function LocInput({ icon, color, placeholder, value, onChange, onClear, focused, onFocus, suggestions, onSelect }: {
  icon:string; color:string; placeholder:string; value:string;
  onChange:(t:string)=>void; onClear:()=>void; focused:boolean; onFocus:()=>void;
  suggestions:Loc[]; onSelect:(l:Loc)=>void;
}) {
  return (
    <View style={{ zIndex:focused?10:1 }}>
      <View style={[li.row, focused && { borderColor:color, borderWidth:1.5 }]}>
        <View style={[li.iconBox, { backgroundColor:color+"18" }]}>
          <Ionicons name={icon as any} size={15} color={color}/>
        </View>
        <TextInput style={li.input} placeholder={placeholder} placeholderTextColor="#BBBBBB"
          value={value} onChangeText={onChange} onFocus={onFocus} returnKeyType="search"/>
        {value.length > 0 && (
          <TouchableOpacity onPress={onClear} style={li.clearBtn}>
            <Ionicons name="close-circle" size={17} color="#CCC"/>
          </TouchableOpacity>
        )}
      </View>
      {focused && suggestions.length > 0 && (
        <View style={li.dropdown}>
          {suggestions.map((s, i) => (
            <TouchableOpacity key={i}
              style={[li.suggestion, i < suggestions.length-1 && { borderBottomWidth:1, borderBottomColor:"#F5F5F5" }]}
              onPress={()=>onSelect(s)}>
              <View style={li.sugIconBox}>
                <Ionicons name="location-outline" size={13} color={color}/>
              </View>
              <View style={{ flex:1 }}>
                <Text style={li.sugName} numberOfLines={1}>{s.name}</Text>
                <Text style={li.sugSub}>{s.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={13} color="#DDD"/>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function CabBookingScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const p        = useLocalSearchParams<{ from?:string; to?:string; date?:string; trip?:string; vehicle?:string }>();
  const initVeh  = p.vehicle ?? "Mini";
  const tripType = p.trip    ?? "one";
  const date     = p.date    ?? "Today";
  const fromCity = p.from ? p.from.split(" (")[0] : "";
  const toCity   = p.to   ? p.to.split(" (")[0]   : "";

  const [pickupTxt,     setPickupTxt]     = useState(fromCity);
  const [dropTxt,       setDropTxt]       = useState(toCity);
  const [pickupFocused, setPickupFocused] = useState(false);
  const [dropFocused,   setDropFocused]   = useState(false);
  const [loading,       setLoading]       = useState(false);
  const [routeReady,    setRouteReady]    = useState(false);
  const [selectedCab,   setSelectedCab]   = useState(initVeh);
  const [mapMode,       setMapMode]       = useState<"pickup"|"drop">("pickup");
const [routeKm,       setRouteKm]       = useState(0);
const [routeMins,     setRouteMins]     = useState(0);

const addBooking = useTripsStore(s => s.addBooking);  // ✅ moved inside component
 

  const onRefresh = () => {
    setRefreshing(true);
    setPickupTxt(""); setDropTxt("");
    setRouteReady(false); setRouteKm(0); setRouteMins(0);
    setLoading(false); setSelectedCab(initVeh); setMapMode("pickup");
    setTimeout(() => setRefreshing(false), 1000);
  };

  const pickupSuggs = pickupFocused ? getSuggestions(pickupTxt) : [];
  const dropSuggs   = dropFocused   ? getSuggestions(dropTxt)   : [];
  const triggerRoute = () => { setLoading(true); setRouteReady(false); };
  const loadRoute    = () => { if (!pickupTxt || !dropTxt) return; triggerRoute(); };
  const onPickupSet  = (label: string) => { setPickupTxt(label); setMapMode("drop"); if (dropTxt) triggerRoute(); };
  const onDropSet    = (label: string) => { setDropTxt(label); if (pickupTxt) triggerRoute(); };
  const onRouteInfo  = (km: number, mins: number) => {
    if (km > 0) { setRouteKm(km); setRouteMins(mins); setRouteReady(true); setLoading(false); }
  };
  const onSelectPickup = (l: Loc) => { setPickupTxt(l.name); setPickupFocused(false); setMapMode("drop"); if (dropTxt) loadRoute(); };
  const onSelectDrop   = (l: Loc) => { setDropTxt(l.name);   setDropFocused(false);   if (pickupTxt) loadRoute(); };
  const swapLocations  = () => {
    const tmp = pickupTxt; setPickupTxt(dropTxt); setDropTxt(tmp);
    setRouteReady(false); setRouteKm(0); setRouteMins(0);
  };

  const cabData     = CAB_TYPES.find(c => c.key === selectedCab) ?? CAB_TYPES[2];
  const effectiveKm = routeKm > 0 ? routeKm : 0;
  const estFare     = effectiveKm > 0 ? cabData.base + effectiveKm * cabData.perKm : cabData.base;
  const tripLabel: Record<string,string> = { one:"One Way", round:"Round Trip", local:"Local" };

  // ── Book cab handler ──────────────────────────────────────────────────────
  const handleBookCab = () => {
  // ✅ Save to tripsStore → shows in My Bookings → Cabs
  addBooking("cabs", {
    id:      Date.now().toString(),
    route:   pickupTxt + " to " + dropTxt,
    carrier: cabData.emoji + " " + cabData.label,
    date:    date,
    time:    "",
    price:   "Rs." + estFare,
    pnr:     "CAB" + Date.now().toString().slice(-8),
    status:  "upcoming",
  });

  router.push({
    pathname: "/screens/cab-ride-tracking" as any,
    params: {
      from:     pickupTxt,
      to:       dropTxt,
      date,
      fare:     String(estFare),
      km:       String(effectiveKm > 0 ? effectiveKm : 0),
      cabLabel: cabData.label,
      cabEmoji: cabData.emoji,
    }
  });
};

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:"#F4F4F2" }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS==="ios"?"padding":undefined}>

        <View style={hdr.bar}>
          <TouchableOpacity onPress={()=>router.back()} style={hdr.back}>
            <Ionicons name="arrow-back" size={20} color="#1C1C1E"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={hdr.title}>Book a Cab</Text>
            <Text style={hdr.sub}>{date} · {tripLabel[tripType] ?? "One Way"}</Text>
          </View>
          <View style={[hdr.badge, { backgroundColor:CAB_COLOR+"18" }]}>
            <Text style={[hdr.badgeTxt, { color:CAB_COLOR }]}>{tripLabel[tripType]}</Text>
          </View>
        </View>

        <LeafletMap pickup={pickupTxt} drop={dropTxt} loading={loading} routeReady={routeReady} mapMode={mapMode}
          onPickupSet={onPickupSet} onDropSet={onDropSet} onRouteInfo={onRouteInfo}/>

        {routeReady && routeKm > 0 && (
          <View style={distRow.wrap}>
            <Ionicons name="navigate-outline" size={12} color="#fff"/>
            <Text style={distRow.txt}>~{routeKm} km · {routeMins} min</Text>
          </View>
        )}

        <View style={modeBar.row}>
          <TouchableOpacity style={[modeBar.btn, mapMode==="pickup" && { backgroundColor:CAB_COLOR, borderColor:CAB_COLOR }]} onPress={()=>setMapMode("pickup")}>
            <View style={[modeBar.dot, { backgroundColor:mapMode==="pickup"?"#fff":CAB_COLOR }]}/>
            <Text style={[modeBar.txt, mapMode==="pickup" && { color:"#fff" }]}>Set Pickup</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[modeBar.btn, mapMode==="drop" && { backgroundColor:PRIMARY, borderColor:PRIMARY }]} onPress={()=>setMapMode("drop")}>
            <View style={[modeBar.dot, { backgroundColor:mapMode==="drop"?"#fff":PRIMARY }]}/>
            <Text style={[modeBar.txt, mapMode==="drop" && { color:"#fff" }]}>Set Drop</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flex:1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom:100 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={CAB_COLOR} colors={[CAB_COLOR]} progressBackgroundColor="#fff"/>}>

            <View style={loc.card}>
              <View style={{ flexDirection:"row", alignItems:"flex-start", gap:10 }}>
                <View style={loc.connector}>
                  <View style={[loc.dot, { backgroundColor:CAB_COLOR }]}/>
                  <View style={loc.dash}/>
                  <View style={[loc.dot, { backgroundColor:PRIMARY }]}/>
                </View>
                <View style={{ flex:1, gap:8 }}>
                  <LocInput icon="radio-button-on" color={CAB_COLOR} placeholder="Enter pickup location" value={pickupTxt}
                    onChange={t=>{ setPickupTxt(t); setRouteReady(false); setRouteKm(0); }}
                    onClear={()=>{ setPickupTxt(""); setRouteReady(false); setRouteKm(0); setRouteMins(0); }}
                    focused={pickupFocused} onFocus={()=>{ setPickupFocused(true); setDropFocused(false); setMapMode("pickup"); }}
                    suggestions={pickupSuggs} onSelect={onSelectPickup}/>
                  <LocInput icon="location" color={PRIMARY} placeholder="Enter drop location" value={dropTxt}
                    onChange={t=>{ setDropTxt(t); setRouteReady(false); setRouteKm(0); }}
                    onClear={()=>{ setDropTxt(""); setRouteReady(false); setRouteKm(0); setRouteMins(0); }}
                    focused={dropFocused} onFocus={()=>{ setDropFocused(true); setPickupFocused(false); setMapMode("drop"); }}
                    suggestions={dropSuggs} onSelect={onSelectDrop}/>
                </View>
                <TouchableOpacity style={loc.swapBtn} onPress={swapLocations}>
                  <Ionicons name="swap-vertical" size={16} color={CAB_COLOR}/>
                </TouchableOpacity>
              </View>
              {pickupTxt.length>2 && dropTxt.length>2 && !routeReady && !loading && (
                <TouchableOpacity style={[loc.findBtn, { backgroundColor:CAB_COLOR }]} onPress={loadRoute}>
                  <Ionicons name="navigate" size={15} color="#fff"/>
                  <Text style={loc.findBtnTxt}>Find Route</Text>
                </TouchableOpacity>
              )}
              {loading && (
                <View style={loc.loadingRow}>
                  <ActivityIndicator size="small" color={CAB_COLOR}/>
                  <Text style={loc.loadingTxt}>Calculating route & estimated fare…</Text>
                </View>
              )}
              {routeReady && routeKm > 0 && (
                <View style={loc.routeBanner}>
                  <Ionicons name="checkmark-circle" size={16} color={CAB_COLOR}/>
                  <Text style={[loc.routeBannerTxt, { color:CAB_COLOR }]}>Route found · ~{routeKm} km · {routeMins} min</Text>
                </View>
              )}
            </View>

            <Text style={veh.heading}>Choose your ride</Text>
            {CAB_TYPES.map(cab => {
              const isSel = selectedCab === cab.key;
              const fare  = effectiveKm > 0 ? cab.base + effectiveKm * cab.perKm : cab.base;
              return (
                <TouchableOpacity key={cab.key}
                  style={[veh.card, isSel && { borderColor:CAB_COLOR, borderWidth:2, backgroundColor:CAB_COLOR+"07" }]}
                  onPress={()=>setSelectedCab(cab.key)} activeOpacity={0.82}>
                  {isSel && (
                    <View style={[veh.tick, { backgroundColor:CAB_COLOR }]}>
                      <Ionicons name="checkmark" size={10} color="#fff"/>
                    </View>
                  )}
                  <Text style={veh.emoji}>{cab.emoji}</Text>
                  <View style={{ flex:1, marginLeft:12 }}>
                    <Text style={[veh.label, isSel && { color:CAB_COLOR }]}>{cab.label}</Text>
                    <Text style={veh.capacity}>{cab.capacity}</Text>
                    <View style={{ flexDirection:"row", alignItems:"center", gap:4, marginTop:3 }}>
                      <Ionicons name="time-outline" size={11} color="#999"/>
                      <Text style={veh.eta}>{cab.eta} min away</Text>
                    </View>
                  </View>
                  <View style={{ alignItems:"flex-end" }}>
                    {effectiveKm > 0 ? (
                      <>
                        <Text style={[veh.price, isSel && { color:CAB_COLOR }]}>₹{fare}</Text>
                        <Text style={veh.fareNote}>est. · ₹{cab.perKm}/km</Text>
                      </>
                    ) : (
                      <>
                        <Text style={[veh.price, { color:"#BBB", fontSize:14, fontWeight:"700" }]}>₹{cab.perKm}/km</Text>
                        <Text style={veh.fareNote}>set route to see fare</Text>
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={feat.row}>
              {[
                { icon:"shield-checkmark-outline", txt:"Safe & Insured" },
                { icon:"card-outline",             txt:"Pay Later"      },
                { icon:"star-outline",             txt:"Top Drivers"    },
              ].map((f, i) => (
                <View key={i} style={feat.item}>
                  <Ionicons name={f.icon as any} size={20} color={CAB_COLOR}/>
                  <Text style={feat.txt}>{f.txt}</Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* ── Book bar ── */}
          <View style={book.bar}>
            <View>
              <Text style={book.cabName}>{cabData.emoji} {cabData.label}</Text>
              <Text style={book.fare}>
                {effectiveKm > 0 ? `₹${estFare} estimated · ${routeKm} km` : "Tap map to set pickup & drop"}
              </Text>
            </View>
            <TouchableOpacity
              style={[book.btn, { backgroundColor:CAB_COLOR }, (!pickupTxt || !dropTxt) && { opacity:0.45 }]}
              disabled={!pickupTxt || !dropTxt}
              activeOpacity={0.85}
              onPress={handleBookCab}>
              <Text style={book.btnTxt}>Book Now</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff"/>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const fm = StyleSheet.create({
  container:   { height:height*0.30, overflow:"hidden", position:"relative", backgroundColor:"#e8f0e8" },
  loadOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor:"rgba(220,233,220,0.88)", alignItems:"center", justifyContent:"center", gap:10, zIndex:10 },
  loadTxt:     { fontSize:13, fontWeight:"700", color:CAB_COLOR },
  mapLabel:    { position:"absolute", top:8, right:10, flexDirection:"row", zIndex:10, alignItems:"center", gap:3, backgroundColor:"rgba(255,255,255,0.85)", paddingHorizontal:7, paddingVertical:3, borderRadius:8 },
});
const distRow = StyleSheet.create({
  wrap: { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:6, backgroundColor:"#1C1C1E", paddingVertical:7, paddingHorizontal:16 },
  txt:  { fontSize:12, fontWeight:"700", color:"#fff" },
});
const modeBar = StyleSheet.create({
  row: { flexDirection:"row", gap:10, paddingHorizontal:12, paddingVertical:8, backgroundColor:"#fff", borderBottomWidth:0.5, borderBottomColor:"#EEE" },
  btn: { flex:1, flexDirection:"row", alignItems:"center", justifyContent:"center", gap:6, paddingVertical:8, borderRadius:20, borderWidth:1.5, borderColor:"#EEE", backgroundColor:"#F8F8F8" },
  dot: { width:8, height:8, borderRadius:4 },
  txt: { fontSize:12, fontWeight:"700", color:"#666" },
});
const hdr = StyleSheet.create({
  bar:      { flexDirection:"row", alignItems:"center", gap:12, padding:14, backgroundColor:"#fff", borderBottomWidth:0.5, borderBottomColor:"#EEE" },
  back:     { width:36, height:36, borderRadius:12, backgroundColor:"#F5F5F5", alignItems:"center", justifyContent:"center" },
  title:    { fontSize:16, fontWeight:"800", color:"#1C1C1E" },
  sub:      { fontSize:12, color:"#999", marginTop:1 },
  badge:    { paddingHorizontal:10, paddingVertical:5, borderRadius:20 },
  badgeTxt: { fontSize:12, fontWeight:"700" },
});
const loc = StyleSheet.create({
  card:         { backgroundColor:"#fff", margin:12, borderRadius:16, padding:14, shadowColor:"#000", shadowOpacity:0.06, shadowRadius:8, elevation:3, zIndex:20 },
  connector:    { alignItems:"center", paddingTop:11, paddingBottom:11 },
  dot:          { width:10, height:10, borderRadius:5 },
  dash:         { width:2, height:34, borderStyle:"dashed", borderWidth:1, borderColor:"#CCCCCC", marginVertical:3 },
  swapBtn:      { width:36, height:36, borderRadius:18, marginTop:6, borderWidth:1.5, borderColor:CAB_COLOR+"55", backgroundColor:CAB_COLOR+"0D", alignItems:"center", justifyContent:"center" },
  findBtn:      { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:8, borderRadius:14, paddingVertical:11, marginTop:12 },
  findBtnTxt:   { color:"#fff", fontWeight:"800", fontSize:14 },
  loadingRow:   { flexDirection:"row", alignItems:"center", gap:8, backgroundColor:"#F1F8F1", borderRadius:10, padding:10, marginTop:10 },
  loadingTxt:   { fontSize:12, fontWeight:"600", color:"#555", flex:1 },
  routeBanner:  { flexDirection:"row", alignItems:"center", gap:8, backgroundColor:"#E8F5E9", borderRadius:10, padding:10, marginTop:10, borderWidth:1, borderColor:"#C8E6C9" },
  routeBannerTxt:{ fontSize:13, fontWeight:"700" },
});
const li = StyleSheet.create({
  row:        { flexDirection:"row", alignItems:"center", backgroundColor:"#F8F8F8", borderRadius:12, borderWidth:1, borderColor:"#EEEEEE", overflow:"hidden" },
  iconBox:    { width:40, height:44, alignItems:"center", justifyContent:"center" },
  input:      { flex:1, fontSize:14, color:"#1C1C1E", paddingVertical:10, paddingRight:6 },
  clearBtn:   { paddingHorizontal:10 },
  dropdown:   { backgroundColor:"#fff", borderRadius:12, marginTop:4, borderWidth:1, borderColor:"#EEE", shadowColor:"#000", shadowOpacity:0.1, shadowRadius:8, elevation:6 },
  suggestion: { flexDirection:"row", alignItems:"center", padding:12, gap:10 },
  sugIconBox: { width:28, height:28, borderRadius:14, backgroundColor:"#F5F5F5", alignItems:"center", justifyContent:"center" },
  sugName:    { fontSize:13, fontWeight:"700", color:"#1C1C1E" },
  sugSub:     { fontSize:11, color:"#999", marginTop:1 },
});
const veh = StyleSheet.create({
  heading:  { fontSize:13, fontWeight:"800", color:"#888", marginHorizontal:16, marginTop:4, marginBottom:8, letterSpacing:0.5 },
  card:     { flexDirection:"row", alignItems:"center", backgroundColor:"#fff", marginHorizontal:12, marginBottom:8, borderRadius:14, padding:14, borderWidth:1.5, borderColor:"#EEE", position:"relative", shadowColor:"#000", shadowOpacity:0.03, shadowRadius:4, elevation:1 },
  tick:     { position:"absolute", top:10, right:10, width:18, height:18, borderRadius:9, alignItems:"center", justifyContent:"center" },
  emoji:    { fontSize:30 },
  label:    { fontSize:15, fontWeight:"800", color:"#1C1C1E" },
  capacity: { fontSize:11, color:"#999", marginTop:2 },
  eta:      { fontSize:11, color:"#888", fontWeight:"600" },
  price:    { fontSize:18, fontWeight:"900", color:"#1C1C1E" },
  fareNote: { fontSize:10, color:"#AAA", marginTop:2 },
});
const feat = StyleSheet.create({
  row:  { flexDirection:"row", justifyContent:"space-around", backgroundColor:"#fff", marginHorizontal:12, marginTop:4, borderRadius:14, padding:16, shadowColor:"#000", shadowOpacity:0.03, shadowRadius:4, elevation:1 },
  item: { alignItems:"center", gap:6 },
  txt:  { fontSize:11, fontWeight:"700", color:"#555" },
});
const book = StyleSheet.create({
  bar:     { flexDirection:"row", alignItems:"center", justifyContent:"space-between", backgroundColor:"#fff", padding:16, borderTopWidth:1, borderTopColor:"#EEE", shadowColor:"#000", shadowOpacity:0.06, shadowRadius:8, elevation:6 },
  cabName: { fontSize:15, fontWeight:"700", color:"#1C1C1E" },
  fare:    { fontSize:12, color:"#888", marginTop:2 },
  btn:     { flexDirection:"row", alignItems:"center", gap:6, paddingHorizontal:22, paddingVertical:13, borderRadius:22 },
  btnTxt:  { color:"#fff", fontWeight:"900", fontSize:15 },
});
