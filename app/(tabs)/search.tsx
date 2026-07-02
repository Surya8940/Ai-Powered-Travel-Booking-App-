import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Animated, Dimensions, ScrollView, StatusBar, Modal, FlatList,
  Platform, UIManager, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width } = Dimensions.get("window");
const PRIMARY = "#E84C0D";
const DARK    = "#1C1C1E";

const CITIES = [
  "Delhi (DEL)","Mumbai (BOM)","Bangalore (BLR)","Chennai (MAA)",
  "Hyderabad (HYD)","Kolkata (CCU)","Pune (PNQ)","Ahmedabad (AMD)",
  "Jaipur (JAI)","Goa (GOI)","Kochi (COK)","Lucknow (LKO)",
  "Coimbatore","Mysore","Mangalore","Vizag","Nagpur","Surat",
];
const HOTEL_CITIES = [
  "Goa","Manali","Jaipur","Mumbai","Delhi","Bangalore",
  "Kerala","Rishikesh","Shimla","Ladakh","Ooty","Coorg",
];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function getDaysInMonth(y: number, m: number) { return new Date(y, m+1, 0).getDate(); }
function getFirstDay(y: number, m: number)    { return new Date(y, m, 1).getDay(); }
function fmtDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
}
function shortCity(s: string) { return s.split(" (")[0]; }
function cityCode(s: string)  { return s.match(/\(([^)]+)\)/)?.[1] ?? ""; }
function addDays(d: Date, n: number) {
  const r = new Date(d); r.setDate(r.getDate()+n); return r;
}

const SUGGESTIONS = ["Goa", "Manali", "Delhi", "Bangalore", "Jaipur"];

// ─── Calendar Modal ───────────────────────────────────────────────────────────
function CalendarModal({ visible, title, minDate, onSelect, onClose }: {
  visible: boolean; title: string; minDate: Date;
  onSelect: (d: Date) => void; onClose: () => void;
}) {
  const today = new Date();
  const [viewYear,  setViewYear]  = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected,  setSelected]  = useState<Date|null>(null);

  const prevMonth = () => { if (viewMonth===0){setViewMonth(11);setViewYear(y=>y-1);}else setViewMonth(m=>m-1); };
  const nextMonth = () => { if (viewMonth===11){setViewMonth(0);setViewYear(y=>y+1);}else setViewMonth(m=>m+1); };

  const daysInMonth  = getDaysInMonth(viewYear, viewMonth);
  const firstDaySlot = getFirstDay(viewYear, viewMonth);
  const cells        = Array.from({ length: firstDaySlot + daysInMonth });

  const isDisabled = (day: number) => {
    const d   = new Date(viewYear, viewMonth, day);
    const min = new Date(minDate); min.setHours(0,0,0,0);
    return d < min;
  };
  const isSelected = (day: number) =>
    !!selected && selected.getFullYear()===viewYear &&
    selected.getMonth()===viewMonth && selected.getDate()===day;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={cal.overlay}>
        <View style={cal.sheet}>
          <View style={cal.header}>
            <Text style={cal.title}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={22} color="#555"/></TouchableOpacity>
          </View>
          <View style={cal.monthRow}>
            <TouchableOpacity onPress={prevMonth} style={cal.navBtn}>
              <Ionicons name="chevron-back" size={18} color={PRIMARY}/>
            </TouchableOpacity>
            <Text style={cal.monthLabel}>{MONTHS[viewMonth]} {viewYear}</Text>
            <TouchableOpacity onPress={nextMonth} style={cal.navBtn}>
              <Ionicons name="chevron-forward" size={18} color={PRIMARY}/>
            </TouchableOpacity>
          </View>
          <View style={cal.dayLabels}>
            {DAYS.map(d=><Text key={d} style={cal.dayLabel}>{d}</Text>)}
          </View>
          <View style={cal.grid}>
            {cells.map((_,idx)=>{
              const day = idx - firstDaySlot + 1;
              if (idx < firstDaySlot) return <View key={idx} style={cal.cell}/>;
              const disabled = isDisabled(day);
              const sel      = isSelected(day);
              return (
                <TouchableOpacity key={idx} style={cal.cell} disabled={disabled}
                  onPress={()=>setSelected(new Date(viewYear,viewMonth,day))}>
                  <View style={[cal.dayCircle, sel&&{backgroundColor:PRIMARY}, disabled&&{opacity:0.3}]}>
                    <Text style={[cal.dayNum, sel&&{color:"#fff"}]}>{day}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity style={[cal.confirmBtn, !selected&&{opacity:0.4}]} disabled={!selected}
            onPress={()=>{ if(selected){onSelect(selected);onClose();} }}>
            <Text style={cal.confirmTxt}>{selected ? "Confirm - " + fmtDate(selected) : "Select a date"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── City Modal ───────────────────────────────────────────────────────────────
function CityModal({ visible, title, cities, onSelect, onClose }: {
  visible: boolean; title: string; cities: string[];
  onSelect: (c: string)=>void; onClose: ()=>void;
}) {
  const [q, setQ] = useState("");
  const filtered = q ? cities.filter(c=>c.toLowerCase().includes(q.toLowerCase())) : cities;
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={ms.overlay}>
        <View style={ms.sheet}>
          <View style={ms.sheetHeader}>
            <Text style={ms.sheetTitle}>{title}</Text>
            <TouchableOpacity onPress={()=>{onClose();setQ("");}}>
              <Ionicons name="close" size={22} color="#555"/>
            </TouchableOpacity>
          </View>
          <View style={ms.searchWrap}>
            <Ionicons name="search" size={16} color="#999"/>
            <TextInput style={ms.searchIn} placeholder="Search city..." placeholderTextColor="#bbb"
              value={q} onChangeText={setQ} autoFocus/>
          </View>
          <Text style={ms.popularLabel}>POPULAR CITIES</Text>
          <FlatList data={filtered} keyExtractor={i=>i}
            renderItem={({item})=>(
              <TouchableOpacity style={ms.cityRow} onPress={()=>{onSelect(item);onClose();setQ("");}}>
                <View style={ms.cityIcon}><Ionicons name="location" size={14} color={PRIMARY}/></View>
                <View>
                  <Text style={ms.cityName}>{shortCity(item)}</Text>
                  {cityCode(item)?<Text style={ms.cityCode}>{cityCode(item)}</Text>:null}
                </View>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={()=><View style={ms.sep}/>}
          />
        </View>
      </View>
    </Modal>
  );
}

// ─── Shared components ────────────────────────────────────────────────────────
function RouteRow({ from, to, onFrom, onTo, fromLabel, toLabel, color, onSwap }: {
  from:string; to:string; onFrom:()=>void; onTo:()=>void;
  fromLabel:string; toLabel:string; color:string; onSwap:()=>void;
}) {
  return (
    <View style={[bk.routeWrap,{borderColor:color+"22"}]}>
      <TouchableOpacity style={bk.routeBox} onPress={onFrom}>
        <Text style={bk.rLabel}>{fromLabel}</Text>
        <Text style={bk.rCity} numberOfLines={1}>{shortCity(from)}</Text>
        {cityCode(from)?<Text style={bk.rCode}>{cityCode(from)}</Text>:null}
      </TouchableOpacity>
      <TouchableOpacity style={[bk.swapBtn,{borderColor:color+"44",backgroundColor:color+"11"}]} onPress={onSwap}>
        <Ionicons name="swap-horizontal" size={15} color={color}/>
      </TouchableOpacity>
      <TouchableOpacity style={bk.routeBox} onPress={onTo}>
        <Text style={bk.rLabel}>{toLabel}</Text>
        <Text style={bk.rCity} numberOfLines={1}>{shortCity(to)}</Text>
        {cityCode(to)?<Text style={bk.rCode}>{cityCode(to)}</Text>:null}
      </TouchableOpacity>
    </View>
  );
}

function DateField({ label, value, color, onPress }: {
  label:string; value:string; color:string; onPress:()=>void;
}) {
  return (
    <TouchableOpacity style={bk.dateBox} onPress={onPress} activeOpacity={0.75}>
      <Ionicons name="calendar-outline" size={13} color={color} style={{marginBottom:4}}/>
      <Text style={bk.dLabel}>{label}</Text>
      <Text style={bk.dValue}>{value}</Text>
    </TouchableOpacity>
  );
}

function SearchBtn({ label, color, onPress }: { label:string; color:string; onPress:()=>void }) {
  return (
    <TouchableOpacity style={[bk.searchBtn,{backgroundColor:color}]} onPress={onPress} activeOpacity={0.85}>
      <Ionicons name="search" size={16} color="#fff"/>
      <Text style={bk.searchBtnTxt}>{label}</Text>
      <Ionicons name="arrow-forward" size={14} color="rgba(255,255,255,0.7)"/>
    </TouchableOpacity>
  );
}

function PanelHeader({ color, icon, title, onBack }: {
  color:string; icon:string; title:string; onBack:()=>void;
}) {
  return (
    <View style={[ps.topBar,{borderBottomColor:color+"22"}]}>
      <TouchableOpacity onPress={onBack} style={ps.backBtn}>
        <Ionicons name="arrow-back" size={20} color={DARK}/>
      </TouchableOpacity>
      <View style={[ps.titleWrap,{backgroundColor:color+"12"}]}>
        <Ionicons name={icon as any} size={16} color={color}/>
        <Text style={[ps.panelTitle,{color}]}>{title}</Text>
      </View>
      <View style={{width:36}}/>
    </View>
  );
}

function useSlide(onBack: ()=>void) {
  const slideAnim = useRef(new Animated.Value(width)).current;
  useEffect(()=>{ Animated.spring(slideAnim,{toValue:0,friction:7,useNativeDriver:true}).start(); },[]);
  const handleBack = () =>
    Animated.timing(slideAnim,{toValue:width,duration:220,useNativeDriver:true}).start(onBack);
  return { slideAnim, handleBack };
}

// ─── Flight Panel ─────────────────────────────────────────────────────────────
function FlightPanel({ color, openCity, onBack }: { color:string; openCity:Function; onBack:()=>void }) {
  const today = new Date();
  const [from,  setFrom]  = useState("Bangalore (BLR)");
  const [to,    setTo]    = useState("Delhi (DEL)");
  const [dep,   setDep]   = useState(addDays(today,1));
  const [ret,   setRet]   = useState<Date|null>(null);
  const [pax,   setPax]   = useState(1);
  const [cls,   setCls]   = useState("Economy");
  const [trip,  setTrip]  = useState<"one"|"round">("one");
  const [calTarget, setCalTarget] = useState<"dep"|"ret">("dep");
  const [calOpen,   setCalOpen]   = useState(false);
  const { slideAnim, handleBack } = useSlide(onBack);

  return (
    <Animated.View style={[ps.container,{transform:[{translateX:slideAnim}]}]}>
      <CalendarModal visible={calOpen} title={calTarget==="dep"?"Departure Date":"Return Date"}
        minDate={calTarget==="ret"&&dep?dep:today}
        onSelect={d=>{ calTarget==="dep"?setDep(d):setRet(d); }}
        onClose={()=>setCalOpen(false)}/>
      <PanelHeader color={color} icon="airplane" title="Book Flights" onBack={handleBack}/>
      <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}>
        <View style={bk.tripRow}>
          {(["one","round"] as const).map(t=>(
            <TouchableOpacity key={t} style={[bk.tripBtn,trip===t&&{backgroundColor:color,borderColor:color}]}
              onPress={()=>setTrip(t)}>
              <Ionicons name={t==="one"?"arrow-forward":"repeat"} size={11} color={trip===t?"#fff":"#888"}/>
              <Text style={[bk.tripTxt,trip===t&&{color:"#fff"}]}>{t==="one"?"One Way":"Round Trip"}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <RouteRow from={from} to={to} color={color} fromLabel="FROM" toLabel="TO"
          onFrom={()=>openCity("From City",CITIES,setFrom)}
          onTo={()=>openCity("To City",CITIES,setTo)}
          onSwap={()=>{const t=from;setFrom(to);setTo(t);}}/>
        <View style={bk.dateRow}>
          <DateField label="DEPARTURE" value={fmtDate(dep)} color={color}
            onPress={()=>{setCalTarget("dep");setCalOpen(true);}}/>
          {trip==="round"&&
            <DateField label="RETURN" value={ret?fmtDate(ret):"Tap to select"} color={color}
              onPress={()=>{setCalTarget("ret");setCalOpen(true);}}/>}
        </View>
        <View style={bk.row2}>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>TRAVELLERS</Text>
            <View style={bk.counterRow}>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setPax(Math.max(1,pax-1))}>
                <Ionicons name="remove" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cVal}>{pax}</Text>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setPax(Math.min(9,pax+1))}>
                <Ionicons name="add" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cLabel}>{pax===1?"Adult":"Adults"}</Text>
            </View>
          </View>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>CLASS</Text>
            <View style={{flexDirection:"row",gap:5,flexWrap:"wrap"}}>
              {["Economy","Business"].map(c=>(
                <TouchableOpacity key={c} style={[bk.badge,cls===c&&{backgroundColor:color,borderColor:color}]}
                  onPress={()=>setCls(c)}>
                  <Text style={[bk.badgeTxt,cls===c&&{color:"#fff"}]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
        <SearchBtn label="Search Flights" color={color} onPress={()=>
          router.push({pathname:"/screens/flight-results" as any,
            params:{from,to,date:fmtDate(dep),pax:String(pax),cls}})}/>
      </ScrollView>
    </Animated.View>
  );
}

// ─── Train Panel ──────────────────────────────────────────────────────────────
function TrainPanel({ color, openCity, onBack }: { color:string; openCity:Function; onBack:()=>void }) {
  const today = new Date();
  const [from, setFrom] = useState("Bangalore (BLR)");
  const [to,   setTo]   = useState("Mumbai (BOM)");
  const [date, setDate] = useState(addDays(today,1));
  const [cls,  setCls]  = useState("All Classes");
  const [pax,  setPax]  = useState(1);
  const [calOpen, setCalOpen] = useState(false);
  const { slideAnim, handleBack } = useSlide(onBack);

  return (
    <Animated.View style={[ps.container,{transform:[{translateX:slideAnim}]}]}>
      <CalendarModal visible={calOpen} title="Date of Journey" minDate={today}
        onSelect={d=>setDate(d)} onClose={()=>setCalOpen(false)}/>
      <PanelHeader color={color} icon="train" title="Book Trains" onBack={handleBack}/>
      <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}>
        <RouteRow from={from} to={to} color={color} fromLabel="FROM STATION" toLabel="TO STATION"
          onFrom={()=>openCity("From Station",CITIES,setFrom)}
          onTo={()=>openCity("To Station",CITIES,setTo)}
          onSwap={()=>{const t=from;setFrom(to);setTo(t);}}/>
        <View style={bk.dateRow}>
          <DateField label="DATE OF JOURNEY" value={fmtDate(date)} color={color}
            onPress={()=>setCalOpen(true)}/>
        </View>
        <View style={bk.row2}>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>TRAVELLERS</Text>
            <View style={bk.counterRow}>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]}
                onPress={()=>setPax(prev=>Math.max(1,prev-1))}>
                <Ionicons name="remove" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cVal}>{pax}</Text>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]}
                onPress={()=>setPax(prev=>Math.min(6,prev+1))}>
                <Ionicons name="add" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cLabel}>{pax===1?"Passenger":"Passengers"}</Text>
            </View>
          </View>
        </View>
        <Text style={[bk.dLabel,{marginBottom:8}]}>TRAVEL CLASS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:16}}>
          <View style={{flexDirection:"row",gap:7}}>
            {["All Classes","Sleeper","3A","2A","1A","CC"].map(c=>(
              <TouchableOpacity key={c} style={[bk.badge,cls===c&&{backgroundColor:color,borderColor:color}]}
                onPress={()=>setCls(c)}>
                <Text style={[bk.badgeTxt,cls===c&&{color:"#fff"}]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <SearchBtn label="Search Trains" color={color} onPress={()=>
          router.push({pathname:"/screens/train-results" as any,
            params:{from,to,date:fmtDate(date),cls,pax:String(pax)}})}/>
      </ScrollView>
    </Animated.View>
  );
}

// ─── Bus Panel ────────────────────────────────────────────────────────────────
function BusPanel({ color, openCity, onBack }: { color:string; openCity:Function; onBack:()=>void }) {
  const today = new Date();
  const [from,    setFrom]    = useState("Bangalore (BLR)");
  const [to,      setTo]      = useState("Chennai (MAA)");
  const [date,    setDate]    = useState(addDays(today,1));
  const [seats,   setSeats]   = useState(1);
  const [calOpen, setCalOpen] = useState(false);
  const { slideAnim, handleBack } = useSlide(onBack);

  return (
    <Animated.View style={[ps.container,{transform:[{translateX:slideAnim}]}]}>
      <CalendarModal visible={calOpen} title="Date of Travel" minDate={today}
        onSelect={d=>setDate(d)} onClose={()=>setCalOpen(false)}/>
      <PanelHeader color={color} icon="bus" title="Book Buses" onBack={handleBack}/>
      <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}>
        <RouteRow from={from} to={to} color={color} fromLabel="FROM CITY" toLabel="TO CITY"
          onFrom={()=>openCity("From City",CITIES,setFrom)}
          onTo={()=>openCity("To City",CITIES,setTo)}
          onSwap={()=>{const t=from;setFrom(to);setTo(t);}}/>
        <View style={bk.dateRow}>
          <DateField label="DATE OF TRAVEL" value={fmtDate(date)} color={color}
            onPress={()=>setCalOpen(true)}/>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>SEATS</Text>
            <View style={bk.counterRow}>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setSeats(Math.max(1,seats-1))}>
                <Ionicons name="remove" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cVal}>{seats}</Text>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setSeats(Math.min(6,seats+1))}>
                <Ionicons name="add" size={13} color={color}/>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <View style={[bk.infoStrip,{backgroundColor:color+"12",borderColor:color+"25"}]}>
          {[{icon:"shield-checkmark-outline",txt:"5000+ operators"},
            {icon:"star-outline",txt:"Live seat map"},
            {icon:"card-outline",txt:"Easy cancellation"}].map((item,i)=>(
            <View key={i} style={bk.infoItem}>
              <Ionicons name={item.icon as any} size={12} color={color}/>
              <Text style={[bk.infoTxt,{color}]}>{item.txt}</Text>
            </View>
          ))}
        </View>
        <SearchBtn label="Search Buses" color={color} onPress={()=>
          router.push({pathname:"/screens/bus-results" as any,
            params:{from,to,date:fmtDate(date),seats:String(seats)}})}/>
      </ScrollView>
    </Animated.View>
  );
}

// ─── Cab Panel ────────────────────────────────────────────────────────────────
const CAB_VEHICLES = [
  { key:"Auto", icon:"🛺", label:"Auto",  desc:"Upto 3" },
  { key:"Bike", icon:"🏍️", label:"Bike",  desc:"1 pax"  },
  { key:"Car",  icon:"🚗", label:"Car",   desc:"Upto 4" },
  { key:"SUV",  icon:"🚐", label:"SUV",   desc:"Upto 6" },
];

function CabPanel({ color, openCity, onBack }: { color:string; openCity:Function; onBack:()=>void }) {
  const today = new Date();
  const [from,    setCFrom]   = useState("Bangalore (BLR)");
  const [to,      setCTo]     = useState("Mysore");
  const [date,    setDate]    = useState(addDays(today,1));
  const [trip,    setTrip]    = useState<"one"|"round"|"local">("one");
  const [vehicle, setVehicle] = useState("Car");
  const [calOpen, setCalOpen] = useState(false);
  const { slideAnim, handleBack } = useSlide(onBack);

  return (
    <Animated.View style={[ps.container,{transform:[{translateX:slideAnim}]}]}>
      <CalendarModal visible={calOpen} title="Pickup Date" minDate={today}
        onSelect={d=>setDate(d)} onClose={()=>setCalOpen(false)}/>
      <PanelHeader color={color} icon="car" title="Book Cabs" onBack={handleBack}/>
      <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}>
        <View style={bk.tripRow}>
          {([["one","One Way"],["round","Round Trip"],["local","Local"]] as [string,string][]).map(([t,l])=>(
            <TouchableOpacity key={t}
              style={[bk.tripBtn,trip===t&&{backgroundColor:color,borderColor:color}]}
              onPress={()=>setTrip(t as any)}>
              <Text style={[bk.tripTxt,trip===t&&{color:"#fff"}]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[bk.dLabel,{marginBottom:10}]}>VEHICLE TYPE</Text>
        <View style={cab.grid}>
          {CAB_VEHICLES.map(v=>(
            <TouchableOpacity key={v.key}
              style={[cab.card, vehicle===v.key&&{borderColor:color,backgroundColor:color+"0D"}]}
              onPress={()=>setVehicle(v.key)}>
              <Text style={cab.emoji}>{v.icon}</Text>
              <Text style={[cab.label, vehicle===v.key&&{color}]}>{v.label}</Text>
              <Text style={cab.desc}>{v.desc}</Text>
              {vehicle===v.key&&(
                <View style={[cab.check,{backgroundColor:color}]}>
                  <Ionicons name="checkmark" size={10} color="#fff"/>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
        {trip!=="local"
          ?<RouteRow from={from} to={to} color={color} fromLabel="PICKUP" toLabel="DROP"
              onFrom={()=>openCity("Pickup",CITIES,setCFrom)}
              onTo={()=>openCity("Drop",CITIES,setCTo)}
              onSwap={()=>{const t=from;setCFrom(to);setCTo(t);}}/>
          :<TouchableOpacity style={[bk.routeWrap,{borderColor:color+"22"}]}
              onPress={()=>openCity("Pickup City",CITIES,setCFrom)}>
              <View style={bk.routeBox}>
                <Text style={bk.rLabel}>PICKUP CITY</Text>
                <Text style={bk.rCity}>{shortCity(from)}</Text>
              </View>
            </TouchableOpacity>
        }
        <View style={bk.dateRow}>
          <DateField label="PICKUP DATE" value={fmtDate(date)} color={color}
            onPress={()=>setCalOpen(true)}/>
        </View>
        <SearchBtn label="Search Cabs" color={color} onPress={()=>
          router.push({pathname:"/screens/cab-booking" as any,
            params:{from,to,date:fmtDate(date),trip,vehicle}})}/>
      </ScrollView>
    </Animated.View>
  );
}

// ─── Hotel Panel ──────────────────────────────────────────────────────────────
function HotelPanel({ color, openCity, onBack }: { color:string; openCity:Function; onBack:()=>void }) {
  const today = new Date();
  const [city,     setCity]    = useState("Goa");
  const [checkIn,  setCheckIn] = useState(addDays(today,1));
  const [checkOut, setCheckOut]= useState(addDays(today,3));
  const [rooms,    setRooms]   = useState(1);
  const [guests,   setGuests]  = useState(2);
  const [calTarget,  setCalTarget]  = useState<"in"|"out">("in");
  const [calOpen,    setCalOpen]    = useState(false);
  const { slideAnim, handleBack }   = useSlide(onBack);

  const nights = Math.max(1,Math.round((checkOut.getTime()-checkIn.getTime())/86400000));
  const openCal = (t:"in"|"out") => { setCalTarget(t); setCalOpen(true); };

  return (
    <Animated.View style={[ps.container,{transform:[{translateX:slideAnim}]}]}>
      <CalendarModal visible={calOpen} title={calTarget==="in"?"Check-In Date":"Check-Out Date"}
        minDate={calTarget==="out"?checkIn:today}
        onSelect={d=>{
          if(calTarget==="in"){setCheckIn(d);if(d>=checkOut)setCheckOut(addDays(d,1));}
          else setCheckOut(d);
        }}
        onClose={()=>setCalOpen(false)}/>
      <PanelHeader color={color} icon="bed" title="Book Hotels" onBack={handleBack}/>
      <ScrollView contentContainerStyle={ps.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={[bk.routeWrap,{borderColor:color+"22"}]}
          onPress={()=>openCity("Select City",HOTEL_CITIES,setCity)}>
          <View style={bk.routeBox}>
            <Text style={bk.rLabel}>CITY / DESTINATION</Text>
            <Text style={[bk.rCity,{fontSize:20}]}>{city}</Text>
            <Text style={bk.rCode}>Hotels, resorts and homestays</Text>
          </View>
          <Ionicons name="location" size={18} color={color} style={{paddingRight:14}}/>
        </TouchableOpacity>
        <View style={bk.dateRow}>
          <DateField label="CHECK-IN"  value={fmtDate(checkIn)}  color={color} onPress={()=>openCal("in")}/>
          <DateField label="CHECK-OUT" value={fmtDate(checkOut)} color={color} onPress={()=>openCal("out")}/>
        </View>
        <View style={[bk.infoStrip,{backgroundColor:color+"12",borderColor:color+"25",marginBottom:14}]}>
          <View style={bk.infoItem}>
            <Ionicons name="moon-outline" size={13} color={color}/>
            <Text style={[bk.infoTxt,{color}]}>{nights} {nights===1?"Night":"Nights"}</Text>
          </View>
          <View style={bk.infoItem}>
            <Ionicons name="people-outline" size={13} color={color}/>
            <Text style={[bk.infoTxt,{color}]}>{guests} {guests===1?"Guest":"Guests"}</Text>
          </View>
          <View style={bk.infoItem}>
            <Ionicons name="bed-outline" size={13} color={color}/>
            <Text style={[bk.infoTxt,{color}]}>{rooms} {rooms===1?"Room":"Rooms"}</Text>
          </View>
        </View>
        <View style={bk.row2}>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>ROOMS</Text>
            <View style={bk.counterRow}>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setRooms(Math.max(1,rooms-1))}>
                <Ionicons name="remove" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cVal}>{rooms}</Text>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setRooms(Math.min(5,rooms+1))}>
                <Ionicons name="add" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cLabel}>{rooms===1?"Room":"Rooms"}</Text>
            </View>
          </View>
          <View style={bk.halfBox}>
            <Text style={bk.dLabel}>GUESTS</Text>
            <View style={bk.counterRow}>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setGuests(Math.max(1,guests-1))}>
                <Ionicons name="remove" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cVal}>{guests}</Text>
              <TouchableOpacity style={[bk.cBtn,{borderColor:color}]} onPress={()=>setGuests(Math.min(10,guests+1))}>
                <Ionicons name="add" size={13} color={color}/>
              </TouchableOpacity>
              <Text style={bk.cLabel}>{guests===1?"Guest":"Guests"}</Text>
            </View>
          </View>
        </View>
        <SearchBtn label="Search Hotels" color={color} onPress={()=>
          router.push({pathname:"/screens/hotel-results" as any,
            params:{city,checkIn:fmtDate(checkIn),checkOut:fmtDate(checkOut),
              rooms:String(rooms),guests:String(guests),nights:String(nights)}})}/>
      </ScrollView>
    </Animated.View>
  );
}

// ─── Cards config ─────────────────────────────────────────────────────────────
const CARDS = [
  { key:"flights", label:"Flights", icon:"airplane", bg:"#EEF0FF", color:"#3F51B5", tag:"180+ Airlines",   desc:"Domestic and International" },
  { key:"trains",  label:"Trains",  icon:"train",    bg:"#F3E5F5", color:"#7B1FA2", tag:"IRCTC Connected", desc:"All classes and quotas"      },
  { key:"buses",   label:"Buses",   icon:"bus",      bg:"#FFF8E1", color:"#E65100", tag:"5000+ Operators", desc:"AC and Non-AC routes"        },
  { key:"cabs",    label:"Cabs",    icon:"car",      bg:"#E8F5E9", color:"#2E7D32", tag:"Instant Booking", desc:"Auto, Bike, Car and SUV"     },
  { key:"hotels",  label:"Hotels",  icon:"bed",      bg:"#FCE4EC", color:"#C2185B", tag:"50K+ Properties", desc:"Budget to luxury stays"      },
];

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function SearchScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    setQuery("");
    setActiveCard(null);
    setModal(null);
    setFocused(false);
    setTimeout(() => setRefreshing(false), 1000);
  };
  const [query,      setQuery]      = useState("");
  const [focused,    setFocused]    = useState(false);
  const [activeCard, setActiveCard] = useState<string|null>(null);
  const [modal, setModal] = useState<{title:string;cities:string[];onSelect:(c:string)=>void}|null>(null);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const searchAnim = useRef(new Animated.Value(0)).current;
  const listAnim   = useRef(new Animated.Value(0)).current;
  const glowAnim   = useRef(new Animated.Value(0)).current;
  const dot1       = useRef(new Animated.Value(0)).current;
  const dot2       = useRef(new Animated.Value(0)).current;

  useEffect(()=>{
    Animated.stagger(80,[
      Animated.spring(headerAnim,{toValue:1,friction:7,useNativeDriver:true}),
      Animated.spring(searchAnim,{toValue:1,friction:7,useNativeDriver:true}),
      Animated.spring(listAnim,  {toValue:1,friction:6,useNativeDriver:true}),
    ]).start();
    Animated.loop(Animated.sequence([
      Animated.timing(glowAnim,{toValue:1,duration:1800,useNativeDriver:false}),
      Animated.timing(glowAnim,{toValue:0,duration:1800,useNativeDriver:false}),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(dot1,{toValue:-10,duration:2200,useNativeDriver:true}),
      Animated.timing(dot1,{toValue:0,  duration:2200,useNativeDriver:true}),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(dot2,{toValue:10, duration:2800,useNativeDriver:true}),
      Animated.timing(dot2,{toValue:0,  duration:2800,useNativeDriver:true}),
    ])).start();
  },[]);

  const glowBorderColor = glowAnim.interpolate({inputRange:[0,1],outputRange:["rgba(232,76,13,0.15)","rgba(232,76,13,0.55)"]});
  const glowShadow      = glowAnim.interpolate({inputRange:[0,1],outputRange:[4,14]});

  const openCity = (title:string, cities:string[], onSelect:(c:string)=>void) =>
    setModal({title,cities,onSelect});

  const filteredCards = query.trim()
    ? CARDS.filter(c=>c.label.toLowerCase().includes(query.toLowerCase())||c.desc.toLowerCase().includes(query.toLowerCase()))
    : CARDS;

  const activeCardData = CARDS.find(c=>c.key===activeCard);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F4F2"/>
      <Animated.View style={[styles.blob1,{transform:[{translateY:dot1}]}]}/>
      <Animated.View style={[styles.blob2,{transform:[{translateY:dot2}]}]}/>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{paddingBottom:40}}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh}
            tintColor={PRIMARY} colors={[PRIMARY]} progressBackgroundColor="#fff"/>
        }>

        <Animated.View style={[styles.header,{
          opacity:headerAnim,
          transform:[{translateY:headerAnim.interpolate({inputRange:[0,1],outputRange:[-24,0]})}],
        }]}>
          <View>
            <Text style={styles.eyebrow}>EXPLORE</Text>
            <Text style={styles.title}>Search Travel</Text>
          </View>
          <TouchableOpacity style={styles.filterBtn}>
            <Ionicons name="options-outline" size={20} color={PRIMARY}/>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View style={[styles.searchWrap,{
          opacity:searchAnim,
          transform:[{scale:searchAnim.interpolate({inputRange:[0,1],outputRange:[0.92,1]})}],
        }]}>
          <Animated.View style={[styles.searchBar,{
            borderColor:focused?PRIMARY:glowBorderColor,
            shadowRadius:focused?16:glowShadow, shadowColor:PRIMARY,
            shadowOpacity:focused?0.3:0.15,
          }]}>
            <View style={styles.searchIconLeft}>
              <Ionicons name="search" size={18} color={focused ? PRIMARY : "#999"}/>
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Where do you want to go?"
              placeholderTextColor="#BBB"
              value={query}
              onChangeText={setQuery}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              returnKeyType="search"
              onSubmitEditing={() => {
  if (query.trim()) {
    const q = query.trim().toLowerCase();

    // Check if user typed a transport type
    if (q.includes("flight") || q.includes("fly")) {
      setActiveCard("flights"); setQuery(""); setFocused(false); return;
    }
    if (q.includes("train") || q.includes("rail")) {
      setActiveCard("trains"); setQuery(""); setFocused(false); return;
    }
    if (q.includes("bus")) {
      setActiveCard("buses"); setQuery(""); setFocused(false); return;
    }
    if (q.includes("cab") || q.includes("taxi") || q.includes("car")) {
      setActiveCard("cabs"); setQuery(""); setFocused(false); return;
    }
    if (q.includes("hotel") || q.includes("stay") || q.includes("room")) {
      setActiveCard("hotels"); setQuery(""); setFocused(false); return;
    }

    // Otherwise treat as destination → go to AI Planner
    router.push({
      pathname: "/(tabs)/ai-planner" as any,
      params: { preDestination: query.trim() },
    });
    setQuery("");
    setFocused(false);
  }
}}
            />
            {query.length > 0
              ? <TouchableOpacity onPress={() => setQuery("")} style={styles.searchIconRight}>
                  <Ionicons name="close-circle" size={18} color="#CCC"/>
                </TouchableOpacity>
              : <TouchableOpacity style={styles.searchIconRight}>
                  <Ionicons name="mic" size={18} color={PRIMARY}/>
                </TouchableOpacity>
            }
            <View style={styles.searchDivider}/>
            <TouchableOpacity style={styles.searchAiBtn}
              onPress={() => router.push("/(tabs)/ai-planner" as any)}>
              <Ionicons name="sparkles" size={14} color="#fff"/>
              <Text style={styles.searchAiBtnText}>AI</Text>
            </TouchableOpacity>
          </Animated.View>

          {!focused && query.length === 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}>
              {SUGGESTIONS.map((s, i) => (
                <TouchableOpacity key={i} style={styles.chip}
                  onPress={() => {
                    router.push({
                      pathname: "/(tabs)/ai-planner" as any,
                      params: { preDestination: s },
                    });
                  }}>
                  <Ionicons name="trending-up" size={11} color={PRIMARY}/>
                  <Text style={styles.chipText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </Animated.View>

        <Animated.View style={[styles.sectionRow,{
          opacity:listAnim,
          transform:[{translateX:listAnim.interpolate({inputRange:[0,1],outputRange:[-20,0]})}],
        }]}>
          <View style={styles.sectionDot}/>
          <Text style={styles.sectionLabel}>{query ? "Results for " + query : "Tap any option to book"}</Text>
        </Animated.View>

        <Animated.View style={[styles.cardList,{
          opacity:listAnim,
          transform:[{translateY:listAnim.interpolate({inputRange:[0,1],outputRange:[24,0]})}],
        }]}>
          {filteredCards.length>0
            ?filteredCards.map((card,i)=>(
                <React.Fragment key={card.key}>
                  <TouchableOpacity style={styles.cardRow} onPress={()=>{
  if (card.key === "cabs") {
    router.push("/screens/cab-booking" as any);
  } else {
    setActiveCard(card.key);
  }
}} activeOpacity={0.75}>
                    <View style={[styles.cardIcon,{backgroundColor:card.bg}]}>
                      <Ionicons name={card.icon as any} size={24} color={card.color}/>
                    </View>
                    <View style={styles.cardText}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.cardLabel}>{"Book " + card.label}</Text>
                        <View style={[styles.cardTag,{backgroundColor:card.bg}]}>
                          <Text style={[styles.cardTagTxt,{color:card.color}]}>{card.tag}</Text>
                        </View>
                      </View>
                      <Text style={styles.cardDesc}>{card.desc}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={card.color} style={{paddingRight:4}}/>
                  </TouchableOpacity>
                  {i<filteredCards.length-1&&<View style={styles.separator}/>}
                </React.Fragment>
              ))
            :<View style={styles.emptyWrap}>
                <Text style={{fontSize:40,marginBottom:12}}>🔍</Text>
                <Text style={styles.emptyTitle}>{"No results for " + query}</Text>
                <Text style={styles.emptySubtitle}>Try flights, trains, buses, cabs or hotels</Text>
              </View>
          }
        </Animated.View>

        <Animated.View style={{opacity:listAnim,marginHorizontal:16,marginTop:20}}>
          <TouchableOpacity style={styles.promoCard}
            onPress={()=>router.push("/(tabs)/ai-planner" as any)} activeOpacity={0.88}>
            <View style={styles.promoLeft}>
              <Text style={styles.promoEyebrow}>NEW</Text>
              <Text style={styles.promoTitle}>{"Let AI plan\nyour whole trip"}</Text>
              <View style={styles.promoBtn}>
                <Text style={styles.promoBtnText}>Try AI Planner</Text>
              </View>
            </View>
            <Text style={styles.promoEmoji}>🤖</Text>
            <View style={[styles.promoCircle,{width:90,height:90,top:-20,right:60}]}/>
            <View style={[styles.promoCircle,{width:55,height:55,bottom:-10,right:20}]}/>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {activeCard&&activeCardData&&(
        <>
          {activeCard==="flights"&&<FlightPanel color={activeCardData.color} openCity={openCity} onBack={()=>setActiveCard(null)}/>}
          {activeCard==="trains" &&<TrainPanel  color={activeCardData.color} openCity={openCity} onBack={()=>setActiveCard(null)}/>}
          {activeCard==="buses"  &&<BusPanel    color={activeCardData.color} openCity={openCity} onBack={()=>setActiveCard(null)}/>}
          {activeCard==="cabs"   &&<CabPanel    color={activeCardData.color} openCity={openCity} onBack={()=>setActiveCard(null)}/>}
          {activeCard==="hotels" &&<HotelPanel  color={activeCardData.color} openCity={openCity} onBack={()=>setActiveCard(null)}/>}
        </>
      )}

      {modal&&(
        <CityModal visible title={modal.title} cities={modal.cities}
          onSelect={modal.onSelect} onClose={()=>setModal(null)}/>
      )}
    </SafeAreaView>
  );
}

const cal = StyleSheet.create({
  overlay:{flex:1,backgroundColor:"rgba(0,0,0,0.5)",justifyContent:"flex-end"},
  sheet:{backgroundColor:"#fff",borderTopLeftRadius:24,borderTopRightRadius:24,paddingBottom:32},
  header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:20,paddingBottom:12},
  title:{fontSize:18,fontWeight:"800",color:DARK},
  monthRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:20,marginBottom:12},
  navBtn:{width:36,height:36,borderRadius:18,backgroundColor:"#F5F5F5",alignItems:"center",justifyContent:"center"},
  monthLabel:{fontSize:16,fontWeight:"800",color:DARK},
  dayLabels:{flexDirection:"row",paddingHorizontal:12,marginBottom:6},
  dayLabel:{flex:1,textAlign:"center",fontSize:11,fontWeight:"700",color:"#AAA"},
  grid:{flexDirection:"row",flexWrap:"wrap",paddingHorizontal:12,marginBottom:16},
  cell:{width:"14.28%",alignItems:"center",paddingVertical:4},
  dayCircle:{width:34,height:34,borderRadius:17,alignItems:"center",justifyContent:"center"},
  dayNum:{fontSize:14,fontWeight:"600",color:DARK},
  confirmBtn:{backgroundColor:PRIMARY,marginHorizontal:20,borderRadius:16,paddingVertical:14,alignItems:"center"},
  confirmTxt:{color:"#fff",fontSize:15,fontWeight:"800"},
});

const ps = StyleSheet.create({
  container:{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundColor:"#F4F4F2",zIndex:99},
  topBar:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:16,paddingTop:52,paddingBottom:14,backgroundColor:"#fff",borderBottomWidth:1},
  backBtn:{width:36,height:36,borderRadius:12,backgroundColor:"#F5F5F5",alignItems:"center",justifyContent:"center"},
  titleWrap:{flexDirection:"row",alignItems:"center",gap:8,paddingHorizontal:14,paddingVertical:7,borderRadius:20},
  panelTitle:{fontSize:15,fontWeight:"800"},
  scroll:{padding:16,paddingBottom:40},
});

const cab = StyleSheet.create({
  grid:{flexDirection:"row",gap:10,marginBottom:16},
  card:{flex:1,backgroundColor:"#F8F8F8",borderRadius:14,padding:12,alignItems:"center",borderWidth:1.5,borderColor:"#EEE",position:"relative"},
  emoji:{fontSize:26,marginBottom:5},
  label:{fontSize:12,fontWeight:"800",color:DARK,marginBottom:2},
  desc:{fontSize:10,color:"#999",textAlign:"center"},
  check:{position:"absolute",top:6,right:6,width:16,height:16,borderRadius:8,alignItems:"center",justifyContent:"center"},
});

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#F4F4F2"},
  blob1:{position:"absolute",top:-40,right:-40,width:180,height:180,borderRadius:90,backgroundColor:"rgba(232,76,13,0.05)"},
  blob2:{position:"absolute",top:200,left:-60,width:140,height:140,borderRadius:70,backgroundColor:"rgba(63,81,181,0.05)"},
  header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:20,paddingTop:14,paddingBottom:8},
  eyebrow:{fontSize:10,fontWeight:"800",color:PRIMARY,letterSpacing:2,marginBottom:4},
  title:{fontSize:28,fontWeight:"900",color:DARK,letterSpacing:-0.5},
  filterBtn:{width:42,height:42,borderRadius:14,backgroundColor:"#FFF3EE",alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#FFE0D0"},
  searchWrap:{paddingHorizontal:16,marginTop:6},
  searchBar:{flexDirection:"row",alignItems:"center",backgroundColor:"#fff",borderRadius:18,borderWidth:1.5,paddingVertical:4,shadowOffset:{width:0,height:4},elevation:6},
  searchIconLeft:{paddingHorizontal:14},
  searchInput:{flex:1,fontSize:14,color:DARK,paddingVertical:12,paddingRight:4},
  searchIconRight:{paddingHorizontal:10},
  searchDivider:{width:1,height:24,backgroundColor:"#EEE",marginHorizontal:4},
  searchAiBtn:{flexDirection:"row",alignItems:"center",gap:4,backgroundColor:PRIMARY,borderRadius:12,paddingHorizontal:12,paddingVertical:8,marginRight:6},
  searchAiBtnText:{color:"#fff",fontSize:12,fontWeight:"800"},
  chipsRow:{paddingTop:10,gap:8},
  chip:{flexDirection:"row",alignItems:"center",gap:5,backgroundColor:"#fff",borderRadius:20,paddingHorizontal:12,paddingVertical:7,borderWidth:1,borderColor:"#EEE",shadowColor:"#000",shadowOpacity:0.04,shadowRadius:4,elevation:1},
  chipText:{fontSize:12,fontWeight:"600",color:"#555"},
  sectionRow:{flexDirection:"row",alignItems:"center",gap:8,marginHorizontal:20,marginTop:24,marginBottom:14},
  sectionDot:{width:8,height:8,borderRadius:4,backgroundColor:PRIMARY},
  sectionLabel:{fontSize:13,fontWeight:"700",color:"#888"},
  cardList:{marginHorizontal:16,backgroundColor:"#fff",borderRadius:24,overflow:"hidden",shadowColor:"#000",shadowOpacity:0.06,shadowRadius:16,elevation:4},
  cardRow:{flexDirection:"row",alignItems:"center",paddingVertical:16,paddingHorizontal:16,gap:14},
  cardIcon:{width:54,height:54,borderRadius:16,alignItems:"center",justifyContent:"center"},
  cardText:{flex:1},
  cardTitleRow:{flexDirection:"row",alignItems:"center",gap:8,marginBottom:4},
  cardLabel:{fontSize:15,fontWeight:"800",color:DARK},
  cardTag:{borderRadius:20,paddingHorizontal:8,paddingVertical:3},
  cardTagTxt:{fontSize:10,fontWeight:"700"},
  cardDesc:{fontSize:12,color:"#999",fontWeight:"500"},
  separator:{height:1,backgroundColor:"#F5F5F5",marginHorizontal:16},
  emptyWrap:{paddingVertical:48,alignItems:"center"},
  emptyTitle:{fontSize:16,fontWeight:"700",color:"#555"},
  emptySubtitle:{fontSize:13,color:"#aaa",marginTop:6},
  promoCard:{backgroundColor:DARK,borderRadius:22,padding:22,flexDirection:"row",alignItems:"center",justifyContent:"space-between",overflow:"hidden",position:"relative"},
  promoLeft:{zIndex:2},
  promoEyebrow:{fontSize:10,fontWeight:"800",color:PRIMARY,letterSpacing:1.5,marginBottom:6},
  promoTitle:{fontSize:18,fontWeight:"900",color:"#fff",lineHeight:24,marginBottom:16},
  promoBtn:{backgroundColor:PRIMARY,borderRadius:20,paddingHorizontal:18,paddingVertical:9,alignSelf:"flex-start"},
  promoBtnText:{color:"#fff",fontWeight:"800",fontSize:13},
  promoEmoji:{fontSize:52,zIndex:2},
  promoCircle:{position:"absolute",borderRadius:999,backgroundColor:"rgba(255,255,255,0.05)"},
});

const bk = StyleSheet.create({
  tripRow:{flexDirection:"row",gap:8,marginBottom:14},
  tripBtn:{flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,paddingVertical:8,borderRadius:20,backgroundColor:"#F5F5F5",borderWidth:1,borderColor:"#EEE"},
  tripTxt:{fontSize:12,fontWeight:"700",color:"#666"},
  routeWrap:{flexDirection:"row",alignItems:"center",backgroundColor:"#F8F8F8",borderRadius:14,padding:4,marginBottom:12,borderWidth:1},
  routeBox:{flex:1,padding:10,borderRadius:12},
  rLabel:{fontSize:9,fontWeight:"800",color:"#AAA",letterSpacing:1.2,marginBottom:4},
  rCity:{fontSize:16,fontWeight:"900",color:DARK,marginBottom:2},
  rCode:{fontSize:11,fontWeight:"600",color:"#999"},
  swapBtn:{width:34,height:34,borderRadius:17,borderWidth:1,alignItems:"center",justifyContent:"center",shadowColor:"#000",shadowOpacity:0.06,shadowRadius:4,elevation:2},
  dateRow:{flexDirection:"row",gap:10,marginBottom:12},
  dateBox:{flex:1,backgroundColor:"#F8F8F8",borderRadius:12,padding:12},
  dLabel:{fontSize:9,fontWeight:"800",color:"#AAA",letterSpacing:1.2,marginBottom:4},
  dValue:{fontSize:13,fontWeight:"700",color:DARK},
  row2:{flexDirection:"row",gap:10,marginBottom:12},
  halfBox:{flex:1,backgroundColor:"#F8F8F8",borderRadius:12,padding:12},
  counterRow:{flexDirection:"row",alignItems:"center",gap:8,marginTop:4},
  cBtn:{width:26,height:26,borderRadius:13,borderWidth:1.5,alignItems:"center",justifyContent:"center",backgroundColor:"#fff"},
  cVal:{fontSize:15,fontWeight:"900",color:DARK,minWidth:20,textAlign:"center"},
  cLabel:{fontSize:11,color:"#888",fontWeight:"600"},
  badge:{paddingHorizontal:10,paddingVertical:6,borderRadius:20,backgroundColor:"#F0F0F0",borderWidth:1,borderColor:"#E0E0E0"},
  badgeTxt:{fontSize:11,fontWeight:"700",color:"#555"},
  infoStrip:{flexDirection:"row",justifyContent:"space-between",borderRadius:10,borderWidth:1,paddingHorizontal:12,paddingVertical:8,marginBottom:12},
  infoItem:{flexDirection:"row",alignItems:"center",gap:4},
  infoTxt:{fontSize:10,fontWeight:"600"},
  searchBtn:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,borderRadius:16,paddingVertical:14,marginBottom:8},
  searchBtnTxt:{color:"#fff",fontSize:15,fontWeight:"900",flex:1,textAlign:"center"},
});

const ms = StyleSheet.create({
  overlay:{flex:1,backgroundColor:"rgba(0,0,0,0.5)",justifyContent:"flex-end"},
  sheet:{backgroundColor:"#fff",borderTopLeftRadius:24,borderTopRightRadius:24,maxHeight:"75%",paddingBottom:32},
  sheetHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:20,paddingBottom:12},
  sheetTitle:{fontSize:18,fontWeight:"800",color:DARK},
  searchWrap:{flexDirection:"row",alignItems:"center",gap:10,backgroundColor:"#F5F5F5",borderRadius:14,marginHorizontal:16,paddingHorizontal:14,paddingVertical:10,marginBottom:12},
  searchIn:{flex:1,fontSize:14,color:DARK},
  popularLabel:{fontSize:10,fontWeight:"800",color:"#AAA",letterSpacing:1.5,marginHorizontal:16,marginBottom:8},
  cityRow:{flexDirection:"row",alignItems:"center",paddingVertical:14,paddingHorizontal:16,gap:12},
  cityIcon:{width:32,height:32,borderRadius:16,backgroundColor:"#FFF3EE",alignItems:"center",justifyContent:"center"},
  cityName:{fontSize:15,fontWeight:"700",color:DARK},
  cityCode:{fontSize:11,color:"#999",fontWeight:"500",marginTop:2},
  sep:{height:1,backgroundColor:"#F5F5F5",marginHorizontal:16},
});
