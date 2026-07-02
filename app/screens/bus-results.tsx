import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet,
  Modal, Dimensions, Animated, Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";


const { width } = Dimensions.get("window");

type BusType   = "Sleeper" | "AC Sleeper" | "Seater" | "Non-AC";
type SeatState = "available" | "sold" | "ladies" | "selected";
interface Seat { id: string; state: SeatState }

const THEME: Record<BusType, {
  primary: string; dark: string; light: string; mid: string;
  emoji: string; label: string; icon: string;
}> = {
  "Sleeper":    { primary:"#E84C0D", dark:"#B83A08", light:"#FFF0EB", mid:"#FFCDB8", emoji:"🛏",  label:"Sleeper Bus",    icon:"bed-outline"           },
  "AC Sleeper": { primary:"#1565C0", dark:"#0D47A1", light:"#E3F2FD", mid:"#BBDEFB", emoji:"❄️",  label:"AC Sleeper Bus", icon:"snow-outline"          },
  "Seater":     { primary:"#6A1B9A", dark:"#4A148C", light:"#F3E5F5", mid:"#E1BEE7", emoji:"💺",  label:"AC Seater Bus",  icon:"accessibility-outline" },
  "Non-AC":     { primary:"#2E7D32", dark:"#1B5E20", light:"#E8F5E9", mid:"#C8E6C9", emoji:"🚌",  label:"Non-AC Bus",     icon:"bus-outline"           },
};

const BUSES = [
  { id:1, operator:"SRS Travels",  type:"Sleeper"    as BusType, dep:"21:00", arr:"06:00", dur:"9h",     price:850,  rating:4.5, amenities:["AC","Blanket","Water"]  },
  { id:2, operator:"KSRTC",        type:"Non-AC"     as BusType, dep:"22:30", arr:"08:00", dur:"9h 30m", price:380,  rating:4.1, amenities:["Water","Charging"]      },
  { id:3, operator:"VRL Travels",  type:"Seater"     as BusType, dep:"20:00", arr:"05:30", dur:"9h 30m", price:650,  rating:4.3, amenities:["AC","Charging","Snack"] },
  { id:4, operator:"Orange Tours", type:"AC Sleeper" as BusType, dep:"19:00", arr:"05:00", dur:"10h",    price:750,  rating:4.6, amenities:["AC","Blanket","Pillow"] },
];

type FilterType = "All Buses" | BusType | "Volvo" | "Electric";

const FILTERS: { key: FilterType; label: string; emoji: string }[] = [
  { key:"All Buses",  label:"All Buses",  emoji:"🚌" },
  { key:"Sleeper",    label:"Sleeper",    emoji:"🛏"  },
  { key:"AC Sleeper", label:"AC Sleeper", emoji:"❄️"  },
  { key:"Seater",     label:"AC Seater",  emoji:"💺"  },
  { key:"Non-AC",     label:"Non-AC",     emoji:"🚍"  },
  { key:"Volvo",      label:"Volvo",      emoji:"⭐"  },
  { key:"Electric",   label:"Electric",   emoji:"⚡"  },
];

function makeSeats(busId: number, type: BusType): { lower: Seat[]; upper: Seat[]; seater: Seat[] } {
  const soldPct   = [0.3, 0.25, 0.35, 0.2][busId - 1] ?? 0.3;
  const ladiesIds = [1, 2];
  const make = (count: number, offset = 0): Seat[] =>
    Array.from({ length: count }, (_, i) => {
      const n    = i + 1 + offset;
      const rand = ((n * 7 + busId * 13) % 100) / 100;
      const state: SeatState =
        ladiesIds.includes(n - offset) ? "ladies"
        : rand < soldPct               ? "sold"
        : "available";
      return { id: String(n), state };
    });
  const isSleeper = type === "Sleeper" || type === "AC Sleeper";
  if (isSleeper) return { lower: make(14, 0), upper: make(14, 14), seater: [] };
  return { lower: [], upper: [], seater: make(40, 0) };
}

function BedIcon({ color, size = 13 }: { color: string; size?: number }) {
  const w = size * 1.6; const h = size;
  return (
    <View style={{ width:w, height:h, position:"relative" }}>
      <View style={{ position:"absolute", left:0, top:0, bottom:0, width:h*0.35, borderRadius:2, backgroundColor:color }}/>
      <View style={{ position:"absolute", left:h*0.4, right:0, bottom:0, height:h*0.5, borderRadius:2, backgroundColor:color, opacity:0.75 }}/>
      <View style={{ position:"absolute", left:h*0.4, top:0, width:h*0.55, height:h*0.5, borderRadius:2, backgroundColor:color }}/>
      <View style={{ position:"absolute", left:h*1.05, top:h*0.15, right:h*0.1, height:1, backgroundColor:color, opacity:0.4 }}/>
      <View style={{ position:"absolute", left:h*1.05, top:h*0.4,  right:h*0.1, height:1, backgroundColor:color, opacity:0.3 }}/>
    </View>
  );
}

function SeatIcon({ color, size = 13 }: { color: string; size?: number }) {
  return (
    <View style={{ width:size, height:size*1.3, position:"relative" }}>
      <View style={{ position:"absolute", top:0, left:size*0.1, right:size*0.1, height:size*0.6, borderTopLeftRadius:3, borderTopRightRadius:3, backgroundColor:color }}/>
      <View style={{ position:"absolute", top:size*0.55, left:0, width:size*0.18, height:size*0.22, borderRadius:2, backgroundColor:color, opacity:0.7 }}/>
      <View style={{ position:"absolute", top:size*0.55, right:0, width:size*0.18, height:size*0.22, borderRadius:2, backgroundColor:color, opacity:0.7 }}/>
      <View style={{ position:"absolute", top:size*0.62, left:size*0.05, right:size*0.05, height:size*0.3, borderRadius:2, backgroundColor:color, opacity:0.85 }}/>
      <View style={{ position:"absolute", bottom:0, left:size*0.1, width:size*0.15, height:size*0.2, backgroundColor:color, opacity:0.6 }}/>
      <View style={{ position:"absolute", bottom:0, right:size*0.1, width:size*0.15, height:size*0.2, backgroundColor:color, opacity:0.6 }}/>
    </View>
  );
}

function BerthCell({ seat, label, theme, onToggle, delay = 0 }: {
  seat: Seat; label: string; theme: typeof THEME[BusType]; onToggle:(id:string)=>void; delay?: number;
}) {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacAnim  = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue:1, duration:280, delay, easing:Easing.out(Easing.back(1.2)), useNativeDriver:true }),
      Animated.timing(opacAnim,  { toValue:1, duration:240, delay, useNativeDriver:true }),
    ]).start();
  }, []);
  const onPressIn  = () => Animated.spring(pressAnim, { toValue:0.92, useNativeDriver:true }).start();
  const onPressOut = () => Animated.spring(pressAnim, { toValue:1,    useNativeDriver:true }).start();
  const isSel = seat.state==="selected"; const isSold = seat.state==="sold"; const isLady = seat.state==="ladies";
  const bg     = isSold?"#F2F2F2":isLady?"#FDECEA":isSel?theme.primary:"#fff";
  const border = isSold?"#E0E0E0":isLady?"#EF9A9A":isSel?theme.dark:"#DEDEDE";
  const txtClr = isSold?"#C5C5C5":isLady?"#C62828":isSel?"#fff":"#555";
  const icClr  = isSold?"#D5D5D5":isLady?"#EF9A9A":isSel?"rgba(255,255,255,0.9)":"#BBBBBB";
  return (
    <Animated.View style={{ transform:[{scale:Animated.multiply(scaleAnim, pressAnim)}], opacity:opacAnim }}>
      <TouchableOpacity disabled={isSold} onPress={()=>onToggle(seat.id)} onPressIn={onPressIn} onPressOut={onPressOut}
        style={[bc.cell, { backgroundColor:bg, borderColor:border, shadowColor:isSel?theme.primary:"#000", shadowOpacity:isSel?0.3:0.06, shadowRadius:isSel?6:2, elevation:isSel?6:1 }]}
        activeOpacity={1}>
        <BedIcon color={icClr} size={13}/>
        <Text style={[bc.label, { color:txtClr }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function SeatCellComp({ seat, label, theme, onToggle, delay = 0 }: {
  seat: Seat; label: string; theme: typeof THEME[BusType]; onToggle:(id:string)=>void; delay?: number;
}) {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacAnim  = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue:1, duration:260, delay, easing:Easing.out(Easing.back(1.2)), useNativeDriver:true }),
      Animated.timing(opacAnim,  { toValue:1, duration:220, delay, useNativeDriver:true }),
    ]).start();
  }, []);
  const onPressIn  = () => Animated.spring(pressAnim, { toValue:0.9, useNativeDriver:true }).start();
  const onPressOut = () => Animated.spring(pressAnim, { toValue:1,   useNativeDriver:true }).start();
  const isSel = seat.state==="selected"; const isSold = seat.state==="sold"; const isLady = seat.state==="ladies";
  const bg     = isSold?"#F2F2F2":isLady?"#FDECEA":isSel?theme.primary:"#fff";
  const border = isSold?"#E0E0E0":isLady?"#EF9A9A":isSel?theme.dark:"#DEDEDE";
  const txtClr = isSold?"#C5C5C5":isLady?"#C62828":isSel?"#fff":"#555";
  const icClr  = isSold?"#D5D5D5":isLady?"#EF9A9A":isSel?"rgba(255,255,255,0.9)":"#BBBBBB";
  return (
    <Animated.View style={{ transform:[{scale:Animated.multiply(scaleAnim, pressAnim)}], opacity:opacAnim }}>
      <TouchableOpacity disabled={isSold} onPress={()=>onToggle(seat.id)} onPressIn={onPressIn} onPressOut={onPressOut}
        style={[sc.cell, { backgroundColor:bg, borderColor:border, shadowColor:isSel?theme.primary:"#000", shadowOpacity:isSel?0.3:0.06, shadowRadius:isSel?6:2, elevation:isSel?6:1 }]}
        activeOpacity={1}>
        <SeatIcon color={icClr} size={13}/>
        <Text style={[sc.label, { color:txtClr }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function DeckLabel({ title, color, light }: { title:string; color:string; light:string }) {
  return (
    <View style={dk.row}>
      <View style={[dk.line, { backgroundColor:color+"40" }]}/>
      <View style={[dk.pill, { backgroundColor:light }]}>
        <Ionicons name="bed-outline" size={12} color={color}/>
        <Text style={[dk.txt, { color }]}>{title}</Text>
      </View>
      <View style={[dk.line, { backgroundColor:color+"40" }]}/>
    </View>
  );
}

// ─── Seat Map Modal ───────────────────────────────────────────────────────────
function SeatMapModal({ bus, visible, onClose, reqSeats, from, to, date }: {
  bus: typeof BUSES[0]; visible:boolean; onClose:()=>void; reqSeats:number;
  from: string; to: string; date: string;
}) {
  const theme     = THEME[bus.type];
  const isSleeper = bus.type === "Sleeper" || bus.type === "AC Sleeper";
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  const init = makeSeats(bus.id, bus.type);
  const [lowerSeats,  setLower]  = useState<Seat[]>(init.lower);
  const [upperSeats,  setUpper]  = useState<Seat[]>(init.upper);
  const [seaterSeats, setSeater] = useState<Seat[]>(init.seater);



  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue:0, duration:320, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
        Animated.timing(fadeAnim,  { toValue:1, duration:280, useNativeDriver:true }),
      ]).start();
    }
  }, [visible]);

  const allSeats  = isSleeper ? [...lowerSeats, ...upperSeats] : seaterSeats;
  const selCount  = allSeats.filter(s => s.state === "selected").length;
  const totalFare = selCount * bus.price;

  const toggleSeat = (deck: "L"|"U"|"S", id: string) => {
    const update = (prev: Seat[]) => prev.map(s => {
      if (s.id !== id) return s;
      if (s.state === "selected") return { ...s, state: "available" as SeatState };
      if (selCount >= reqSeats)   return s;
      return { ...s, state: "selected" as SeatState };
    });
    if (deck === "L") setLower(update);
    else if (deck === "U") setUpper(update);
    else setSeater(update);
  };

  const selLabels = [
    ...lowerSeats.filter(s=>s.state==="selected").map(s=>`L${s.id}`),
    ...upperSeats.filter(s=>s.state==="selected").map(s=>`U${parseInt(s.id)-14}`),
    ...seaterSeats.filter(s=>s.state==="selected").map(s=>`S${s.id}`),
  ];

  const renderSleeperDeck = (seats: Seat[], prefix: "L"|"U", deckOffset = 0) => {
    const COLS = 4;
    const rows = Math.ceil(seats.length / COLS);
    return Array.from({ length: rows }, (_, row) => {
      const base = row * COLS;
      const s0 = seats[base]; const s1 = seats[base+1]; const s2 = seats[base+2]; const s3 = seats[base+3];
      const delay = row * 40;
      const makeLabel = (s: Seat) => `${prefix}${parseInt(s.id) - deckOffset}`;
      return (
        <View key={row} style={grid.row}>
          <View style={grid.col2}>
            {s0?<BerthCell seat={s0} label={makeLabel(s0)} theme={theme} onToggle={id=>toggleSeat(prefix,id)} delay={delay}/>:<View style={bc.cell}/>}
            {s1?<BerthCell seat={s1} label={makeLabel(s1)} theme={theme} onToggle={id=>toggleSeat(prefix,id)} delay={delay+20}/>:<View style={bc.cell}/>}
          </View>
          <View style={grid.aisle}/>
          <View style={grid.col2}>
            {s2?<BerthCell seat={s2} label={makeLabel(s2)} theme={theme} onToggle={id=>toggleSeat(prefix,id)} delay={delay+30}/>:<View style={bc.cell}/>}
            {s3?<BerthCell seat={s3} label={makeLabel(s3)} theme={theme} onToggle={id=>toggleSeat(prefix,id)} delay={delay+50}/>:<View style={bc.cell}/>}
          </View>
        </View>
      );
    });
  };

  const renderSeater = () => {
    const COLS = 5;
    const rows = Math.ceil(seaterSeats.length / COLS);
    return Array.from({ length: rows }, (_, row) => {
      const base = row * COLS;
      const s    = seaterSeats.slice(base, base + COLS);
      const delay = row * 35;
      return (
        <View key={row} style={grid.row}>
          <View style={grid.col2}>
            {s[0]?<SeatCellComp seat={s[0]} label={`S${base+1}`} theme={theme} onToggle={id=>toggleSeat("S",id)} delay={delay}/>:<View style={sc.cell}/>}
            {s[1]?<SeatCellComp seat={s[1]} label={`S${base+2}`} theme={theme} onToggle={id=>toggleSeat("S",id)} delay={delay+15}/>:<View style={sc.cell}/>}
          </View>
          <View style={grid.aisle}/>
          <View style={grid.col3}>
            {s[2]?<SeatCellComp seat={s[2]} label={`S${base+3}`} theme={theme} onToggle={id=>toggleSeat("S",id)} delay={delay+25}/>:<View style={sc.cell}/>}
            {s[3]?<SeatCellComp seat={s[3]} label={`S${base+4}`} theme={theme} onToggle={id=>toggleSeat("S",id)} delay={delay+35}/>:<View style={sc.cell}/>}
            {s[4]?<SeatCellComp seat={s[4]} label={`S${base+5}`} theme={theme} onToggle={id=>toggleSeat("S",id)} delay={delay+45}/>:<View style={sc.cell}/>}
          </View>
        </View>
      );
    });
  };

  return (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={{ flex:1, backgroundColor:"#F5F5F5" }} edges={["top"]}>
        <View style={[mod.header, { backgroundColor:theme.primary }]}>
          <TouchableOpacity onPress={onClose} style={mod.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={mod.hTitle}>{bus.operator}</Text>
            <Text style={mod.hSub}>{bus.dep} → {bus.arr} · ₹{bus.price}/seat</Text>
          </View>
          <View style={[mod.hBadge, { backgroundColor:"rgba(255,255,255,0.22)" }]}>
            <Text style={mod.hBadgeTxt}>{bus.type}</Text>
          </View>
        </View>

        <View style={[mod.typeBar, { borderBottomColor:theme.mid }]}>
          <Text style={[mod.typeBarLabel, { color:theme.primary }]}>BUS TYPE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:8, paddingTop:6 }}>
            {(["Sleeper","AC Sleeper","Seater","Non-AC"] as BusType[]).map(t => {
              const active = bus.type === t; const tt = THEME[t];
              return (
                <View key={t} style={[mod.typeTab, active?{backgroundColor:tt.primary,borderColor:tt.primary}:{backgroundColor:"#fff",borderColor:"#E0E0E0"}]}>
                  <Text style={{ fontSize:13 }}>{tt.emoji}</Text>
                  <Text style={[mod.typeTabTxt, { color:active?"#fff":"#888" }]}>{t}</Text>
                </View>
              );
            })}
          </ScrollView>
        </View>

        <Animated.ScrollView style={{ flex:1, opacity:fadeAnim, transform:[{translateY:slideAnim}] }}
          contentContainerStyle={{ padding:14, paddingBottom:24 }} showsVerticalScrollIndicator={false}>
          <View style={[mod.card, { borderColor:theme.light }]}>
            <View style={[mod.cardHead, { backgroundColor:theme.light }]}>
              <View style={{ flexDirection:"row", alignItems:"center", gap:8 }}>
                <View style={[mod.cardIconBox, { backgroundColor:theme.primary+"22" }]}>
                  <Ionicons name={theme.icon as any} size={17} color={theme.primary}/>
                </View>
                <Text style={[mod.cardTitle, { color:theme.primary }]}>{theme.label}</Text>
              </View>
              <Text style={{ fontSize:24 }}>🚌</Text>
            </View>

            {isSleeper ? (
              <>
                <DeckLabel title="LOWER BERTH" color={theme.primary} light={theme.light}/>
                <View style={grid.wrap}>{renderSleeperDeck(lowerSeats,"L",0)}</View>
                <View style={{ height:16 }}/>
                <DeckLabel title="UPPER BERTH" color={theme.primary} light={theme.light}/>
                <View style={grid.wrap}>{renderSleeperDeck(upperSeats,"U",14)}</View>
              </>
            ) : (
              <>
                <View style={[dk.row, { marginTop:14 }]}>
                  <View style={[dk.line, { backgroundColor:theme.primary+"40" }]}/>
                  <View style={[dk.pill, { backgroundColor:theme.light }]}>
                    <SeatIcon color={theme.primary} size={12}/>
                    <Text style={[dk.txt, { color:theme.primary }]}>SEATS</Text>
                  </View>
                  <View style={[dk.line, { backgroundColor:theme.primary+"40" }]}/>
                </View>
                <View style={grid.wrap}>{renderSeater()}</View>
              </>
            )}

            <View style={[mod.legend, { borderTopColor:theme.light }]}>
              {[
                { bg:"#fff",        border:"#DDD",     label:"Available" },
                { bg:theme.primary, border:theme.dark, label:"Selected"  },
                { bg:"#FDECEA",     border:"#EF9A9A",  label:"Ladies"    },
                { bg:"#F2F2F2",     border:"#E0E0E0",  label:"Sold"      },
              ].map((l, i) => (
                <View key={i} style={mod.legendItem}>
                  <View style={[mod.legendBox, { backgroundColor:l.bg, borderColor:l.border }]}/>
                  <Text style={mod.legendTxt}>{l.label}</Text>
                </View>
              ))}
            </View>

            <View style={[mod.hint, { backgroundColor:theme.light, borderColor:theme.primary+"30" }]}>
              <Text style={{ fontSize:15 }}>👆</Text>
              <Text style={[mod.hintTxt, { color:theme.primary }]}>Tap a seat to select it</Text>
            </View>
          </View>
        </Animated.ScrollView>

        {/* ── Bottom bar ── */}
        <View style={mod.bar}>
          {selCount > 0 ? (
            <>
              <View style={{ flexDirection:"row", alignItems:"center", marginBottom:10, gap:8 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap:6 }} style={{ flex:1 }}>
                  {selLabels.map((l, i) => (
                    <View key={i} style={[mod.selChip, { backgroundColor:theme.primary }]}>
                      <Text style={mod.selChipTxt}>{l}</Text>
                    </View>
                  ))}
                </ScrollView>
                <View>
                  <Text style={mod.fareLbl}>₹{bus.price} × {selCount} seat{selCount>1?"s":""}</Text>
                  <Text style={[mod.fareAmt, { color:theme.primary }]}>₹{totalFare.toLocaleString()}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[mod.confirmBtn, { backgroundColor:theme.primary }]}
                activeOpacity={0.88}
                onPress={() => {
                  const navParams = {
                    type:           "bus",
                    icon:           "bus",
                    color:          theme.primary,
                    title:          `${bus.operator} · ${bus.type}`,
                    subtitle:       `${from} → ${to}`,
                    price:          String(totalFare),
                    pricePerPerson: String(bus.price),
                    pax:            String(selCount),
                    seatNumbers:    selLabels.join(", "),
                    from, to, date,
                  };

                  

                  router.push({ pathname:"/screens/booking-confirm" as any, params: navParams });
                  setTimeout(() => onClose(), 80);
                }}>
                <Ionicons name="checkmark-circle" size={18} color="#fff"/>
                <Text style={mod.confirmTxt}>
                  Confirm {selCount} Seat{selCount>1?"s":""} · ₹{totalFare.toLocaleString()}
                </Text>
                <Ionicons name="arrow-forward" size={16} color="rgba(255,255,255,0.7)"/>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={[mod.confirmBtn, { backgroundColor:"#BBBBBB" }]} disabled>
              <Text style={mod.confirmTxt}>Select {reqSeats} seat{reqSeats>1?"s":""} to continue</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

// ─── Bus card ─────────────────────────────────────────────────────────────────
function BusCard({ bus, from, to, seats, index, onViewSeats }: {
  bus: typeof BUSES[0]; from:string; to:string; seats:number; index:number; onViewSeats:()=>void;
}) {
  const theme     = THEME[bus.type];
  const slideAnim = useRef(new Animated.Value(40)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue:0, duration:350, delay:index*80, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
      Animated.timing(fadeAnim,  { toValue:1, duration:300, delay:index*80, useNativeDriver:true }),
    ]).start();
  }, []);
  const amenityIcon = (a:string) =>
    a==="AC"?"snow-outline":a==="Blanket"?"bed-outline":a==="Pillow"?"partly-sunny-outline":
    a==="Water"?"water-outline":a==="Charging"?"flash-outline":"restaurant-outline";
  return (
    <Animated.View style={{ opacity:fadeAnim, transform:[{translateY:slideAnim}] }}>
      <View style={[card.wrap, { borderLeftWidth:4, borderLeftColor:theme.primary }]}>
        <View style={card.topRow}>
          <View>
            <Text style={card.operator}>{bus.operator}</Text>
            <View style={[card.typePill, { backgroundColor:theme.light }]}>
              <Text style={{ fontSize:12 }}>{theme.emoji}</Text>
              <Text style={[card.typeText, { color:theme.primary }]}>{bus.type}</Text>
            </View>
          </View>
          <View style={{ alignItems:"flex-end", gap:6 }}>
            <View style={[card.rating, { backgroundColor:theme.light }]}>
              <Ionicons name="star" size={11} color={theme.primary}/>
              <Text style={[card.ratingTxt, { color:theme.primary }]}>{bus.rating}</Text>
            </View>
            <View style={{ flexDirection:"row", gap:4 }}>
              {bus.amenities.slice(0,3).map((a,i) => (
                <View key={i} style={[card.amenityDot, { backgroundColor:theme.light }]}>
                  <Ionicons name={amenityIcon(a) as any} size={9} color={theme.primary}/>
                </View>
              ))}
            </View>
          </View>
        </View>
        <View style={card.timeRow}>
          <View style={{ alignItems:"center" }}>
            <Text style={card.time}>{bus.dep}</Text>
            <Text style={card.city}>{from}</Text>
          </View>
          <View style={{ flex:1, alignItems:"center" }}>
            <Text style={card.dur}>{bus.dur}</Text>
            <View style={card.lineWrap}>
              <View style={[card.dot, { backgroundColor:theme.primary }]}/>
              <View style={[card.line, { backgroundColor:theme.primary+"44" }]}/>
              <View style={[card.midBubble, { backgroundColor:theme.light, borderColor:theme.primary }]}>
                <Ionicons name="bus" size={10} color={theme.primary}/>
              </View>
              <View style={[card.line, { backgroundColor:theme.primary+"44" }]}/>
              <View style={[card.dot, { backgroundColor:theme.primary }]}/>
            </View>
          </View>
          <View style={{ alignItems:"center" }}>
            <Text style={card.time}>{bus.arr}</Text>
            <Text style={card.city}>{to}</Text>
          </View>
        </View>
        <View style={[card.bottomRow, { borderTopColor:theme.light }]}>
          <View>
            <Text style={[card.price, { color:theme.primary }]}>₹{bus.price}</Text>
            <Text style={card.perSeat}>per seat</Text>
          </View>
          <TouchableOpacity style={[card.viewBtn, { backgroundColor:theme.primary }]} onPress={onViewSeats} activeOpacity={0.85}>
            <Ionicons name="grid-outline" size={13} color="#fff"/>
            <Text style={card.viewBtnTxt}>View Seats</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BusResultsScreen() {
  const p    = useLocalSearchParams<{ from?:string; to?:string; date?:string; seats?:string; busType?:string }>();
  const from = (p.from ?? "Bangalore").split(" (")[0];
  const to   = (p.to   ?? "Goa").split(" (")[0];
  const date = p.date  ?? "Tomorrow";
  const seats = parseInt(p.seats ?? "1");

  const initFilter: FilterType = (() => {
    const bt = p.busType ?? "All Buses";
    if (bt === "AC Seater") return "Seater";
    return bt as FilterType;
  })();

  const [activeFilter, setActiveFilter] = useState<FilterType>(initFilter);
  const [openBus,      setOpenBus]      = useState<typeof BUSES[0]|null>(null);
  const [refreshing,   setRefreshing]   = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setActiveFilter(initFilter);
    setOpenBus(null);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const filteredBuses = BUSES.filter(bus => {
    if (activeFilter === "All Buses") return true;
    if (activeFilter === "Volvo" || activeFilter === "Electric") return false;
    return bus.type === activeFilter;
  });

  const headerAnim = useRef(new Animated.Value(-20)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerAnim, { toValue:0, duration:350, easing:Easing.out(Easing.cubic), useNativeDriver:true }),
      Animated.timing(headerFade, { toValue:1, duration:300, useNativeDriver:true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:"#F5F5F5" }} edges={["top"]}>
      <Animated.View style={[{ opacity:headerFade, transform:[{translateY:headerAnim}] }]}>
        <View style={scr.header}>
          <TouchableOpacity onPress={()=>router.back()} style={scr.backBtn}>
            <Ionicons name="chevron-back" size={22} color="#fff"/>
          </TouchableOpacity>
          <View style={{ flex:1 }}>
            <Text style={scr.hTitle}>{from} → {to}</Text>
            <Text style={scr.hSub}>{date} · {seats} {seats===1?"Seat":"Seats"}</Text>
          </View>
          <View style={scr.countBadge}>
            <Text style={scr.countTxt}>{filteredBuses.length} buses</Text>
          </View>
        </View>
      </Animated.View>

      <View style={scr.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap:8, paddingHorizontal:14, paddingVertical:10 }}>
          {FILTERS.map(f => {
            const active = activeFilter === f.key;
            return (
              <TouchableOpacity key={f.key} onPress={()=>setActiveFilter(f.key)}
                style={[scr.filterChip, active && scr.filterChipActive]} activeOpacity={0.8}>
                <Text style={{ fontSize:12 }}>{f.emoji}</Text>
                <Text style={[scr.filterChipTxt, active && scr.filterChipTxtActive]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding:14, paddingBottom:32 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E84C0D" colors={["#E84C0D"]} progressBackgroundColor="#fff"/>}>
        {filteredBuses.length > 0
          ? filteredBuses.map((bus, i) => (
              <BusCard key={bus.id} bus={bus} from={from} to={to} seats={seats} index={i} onViewSeats={()=>setOpenBus(bus)}/>
            ))
          : (
            <View style={scr.emptyWrap}>
              <Text style={{ fontSize:44, marginBottom:12 }}>🔍</Text>
              <Text style={scr.emptyTitle}>No buses found</Text>
              <Text style={scr.emptySub}>Try a different filter</Text>
            </View>
          )
        }
      </ScrollView>

      {openBus && (
        <SeatMapModal bus={openBus} visible={!!openBus} reqSeats={seats}
          from={from} to={to} date={date} onClose={()=>setOpenBus(null)}/>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const grid = StyleSheet.create({
  wrap:  { alignItems:"center" },
  row:   { flexDirection:"row", alignItems:"flex-start", marginBottom:8, gap:6 },
  col2:  { flexDirection:"row", gap:5 },
  col3:  { flexDirection:"row", gap:5 },
  aisle: { width:22, alignSelf:"center" },
});
const bc = StyleSheet.create({
  cell:  { width:66, height:42, borderRadius:10, borderWidth:1.5, alignItems:"center", justifyContent:"center", gap:4, backgroundColor:"#fff", borderColor:"#DEDEDE" },
  label: { fontSize:10, fontWeight:"800" },
});
const sc = StyleSheet.create({
  cell:  { width:50, height:56, borderRadius:10, borderWidth:1.5, alignItems:"center", justifyContent:"center", gap:3, backgroundColor:"#fff", borderColor:"#DEDEDE" },
  label: { fontSize:9, fontWeight:"800" },
});
const dk = StyleSheet.create({
  row:  { flexDirection:"row", alignItems:"center", gap:8, marginTop:14, marginBottom:12 },
  line: { flex:1, height:1 },
  pill: { flexDirection:"row", alignItems:"center", gap:5, paddingHorizontal:12, paddingVertical:5, borderRadius:20 },
  txt:  { fontSize:10, fontWeight:"900", letterSpacing:1.5 },
});
const mod = StyleSheet.create({
  header:       { flexDirection:"row", alignItems:"center", gap:12, padding:16 },
  backBtn:      { width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.25)", alignItems:"center", justifyContent:"center" },
  hTitle:       { color:"#fff", fontSize:16, fontWeight:"900" },
  hSub:         { color:"rgba(255,255,255,0.85)", fontSize:12, marginTop:2 },
  hBadge:       { paddingHorizontal:10, paddingVertical:5, borderRadius:20 },
  hBadgeTxt:    { color:"#fff", fontSize:11, fontWeight:"800" },
  typeBar:      { backgroundColor:"#fff", paddingHorizontal:16, paddingTop:10, paddingBottom:10, borderBottomWidth:1 },
  typeBarLabel: { fontSize:10, fontWeight:"900", letterSpacing:1.2, marginBottom:4 },
  typeTab:      { flexDirection:"row", alignItems:"center", gap:6, paddingHorizontal:13, paddingVertical:7, borderRadius:22, borderWidth:1.5 },
  typeTabTxt:   { fontSize:12, fontWeight:"700" },
  card:         { backgroundColor:"#fff", borderRadius:20, padding:14, borderWidth:1.5, shadowColor:"#000", shadowOpacity:0.04, shadowRadius:6, elevation:2 },
  cardHead:     { flexDirection:"row", justifyContent:"space-between", alignItems:"center", padding:12, borderRadius:12, marginBottom:4 },
  cardIconBox:  { width:32, height:32, borderRadius:10, alignItems:"center", justifyContent:"center" },
  cardTitle:    { fontSize:15, fontWeight:"800" },
  legend:       { flexDirection:"row", justifyContent:"space-around", paddingTop:14, marginTop:14, borderTopWidth:1 },
  legendItem:   { flexDirection:"row", alignItems:"center", gap:5 },
  legendBox:    { width:16, height:16, borderRadius:4, borderWidth:1.5 },
  legendTxt:    { fontSize:10, fontWeight:"600", color:"#666" },
  hint:         { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:8, borderRadius:12, padding:12, marginTop:12, borderWidth:1 },
  hintTxt:      { fontSize:13, fontWeight:"800" },
  bar:          { backgroundColor:"#fff", padding:16, paddingBottom:22, borderTopWidth:1, borderTopColor:"#EEE", shadowColor:"#000", shadowOpacity:0.08, shadowRadius:10, elevation:10 },
  selChip:      { paddingHorizontal:11, paddingVertical:5, borderRadius:20 },
  selChipTxt:   { color:"#fff", fontSize:11, fontWeight:"800" },
  fareLbl:      { fontSize:10, color:"#999", fontWeight:"600", textAlign:"right" },
  fareAmt:      { fontSize:18, fontWeight:"900" },
  confirmBtn:   { flexDirection:"row", alignItems:"center", justifyContent:"center", gap:8, borderRadius:16, paddingVertical:15, width:"100%" },
  confirmTxt:   { color:"#fff", fontWeight:"900", fontSize:14, flex:1, textAlign:"center" },
});
const card = StyleSheet.create({
  wrap:      { backgroundColor:"#fff", borderRadius:16, padding:16, marginBottom:12, shadowColor:"#000", shadowOpacity:0.05, shadowRadius:8, elevation:2 },
  topRow:    { flexDirection:"row", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 },
  operator:  { fontSize:15, fontWeight:"900", color:"#1C1C1E", marginBottom:6 },
  typePill:  { flexDirection:"row", alignItems:"center", gap:5, alignSelf:"flex-start", paddingHorizontal:10, paddingVertical:4, borderRadius:10 },
  typeText:  { fontSize:11, fontWeight:"800" },
  rating:    { flexDirection:"row", alignItems:"center", gap:4, paddingHorizontal:8, paddingVertical:4, borderRadius:20 },
  ratingTxt: { fontSize:12, fontWeight:"800" },
  amenityDot:{ width:20, height:20, borderRadius:10, alignItems:"center", justifyContent:"center" },
  timeRow:   { flexDirection:"row", alignItems:"center", marginBottom:14 },
  time:      { fontSize:22, fontWeight:"900", color:"#1C1C1E" },
  city:      { fontSize:11, color:"#888", marginTop:2 },
  dur:       { fontSize:10, color:"#AAA", marginBottom:5 },
  lineWrap:  { flexDirection:"row", alignItems:"center", width:"82%", gap:4 },
  dot:       { width:7, height:7, borderRadius:4 },
  line:      { flex:1, height:2, borderRadius:1 },
  midBubble: { width:22, height:22, borderRadius:11, borderWidth:1.5, alignItems:"center", justifyContent:"center" },
  bottomRow: { flexDirection:"row", justifyContent:"space-between", alignItems:"center", borderTopWidth:1, paddingTop:12 },
  price:     { fontSize:24, fontWeight:"900" },
  perSeat:   { fontSize:11, color:"#AAA" },
  viewBtn:   { flexDirection:"row", alignItems:"center", gap:6, paddingHorizontal:18, paddingVertical:10, borderRadius:22 },
  viewBtnTxt:{ color:"#fff", fontWeight:"800", fontSize:13 },
});
const scr = StyleSheet.create({
  header:          { backgroundColor:"#E84C0D", padding:16, flexDirection:"row", alignItems:"center", gap:12 },
  backBtn:         { width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" },
  hTitle:          { color:"#fff", fontSize:17, fontWeight:"900", flex:1 },
  hSub:            { color:"rgba(255,255,255,0.85)", fontSize:12, marginTop:2 },
  countBadge:      { backgroundColor:"rgba(255,255,255,0.22)", paddingHorizontal:10, paddingVertical:5, borderRadius:20 },
  countTxt:        { color:"#fff", fontSize:12, fontWeight:"700" },
  filterBar:       { backgroundColor:"#fff", borderBottomWidth:1, borderBottomColor:"#F0F0F0", shadowColor:"#000", shadowOpacity:0.04, shadowRadius:4, elevation:2 },
  filterChip:      { flexDirection:"row", alignItems:"center", gap:5, paddingHorizontal:13, paddingVertical:7, borderRadius:22, borderWidth:1.5, borderColor:"#E0E0E0", backgroundColor:"#fff" },
  filterChipActive:{ backgroundColor:"#E84C0D", borderColor:"#E84C0D" },
  filterChipTxt:   { fontSize:12, fontWeight:"700", color:"#666" },
  filterChipTxtActive:{ color:"#fff" },
  emptyWrap:       { flex:1, alignItems:"center", justifyContent:"center", paddingTop:80 },
  emptyTitle:      { fontSize:17, fontWeight:"800", color:"#555", marginBottom:6 },
  emptySub:        { fontSize:13, color:"#AAA" },
});
