import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,Share, Linking, StyleSheet,
  Animated, Dimensions, RefreshControl, TextInput,
  ImageBackground, Image, Alert, Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";


const { width } = Dimensions.get("window");
const PRIMARY = "#E84C0D";
const OFFER_W = width - 48;

const WHATS_NEW = [
  { id:"1", label:"Single\nCurrency",  image:"https://images.unsplash.com/photo-1580519542036-c47de6196ba5?w=600&q=80",  fullTitle:"Single Currency Card",   fullDesc:"Load multiple currencies in one card. No forex charges. Use at 150+ countries with zero hidden fees.", fullBg:"#E8EAF6" },
  { id:"2", label:"Sell Extra\nForex", image:"https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&q=80",  fullTitle:"Sell Extra Forex",       fullDesc:"Got leftover foreign currency? Sell it back instantly at best rates. INR to your bank in 24 hours.", fullBg:"#FFF8E1" },
  { id:"3", label:"Food on\nTrain",    image:"https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80",  fullTitle:"Food on Train Service",  fullDesc:"Order hot meals to your seat on 450+ trains. 1000+ restaurants across all major stations.", fullBg:"#E8F5E9" },
  { id:"4", label:"Multi-Trip\nInsure",image:"https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600&q=80",  fullTitle:"Multi-Trip Insurance",  fullDesc:"One annual plan covers all trips. Medical, cancellation, lost baggage — from ₹1,999/year.", fullBg:"#FCE4EC" },
  { id:"5", label:"Flight\nTracking",  image:"https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=600&q=80",  fullTitle:"Flight Tracking",        fullDesc:"Real-time flight status, gate changes, delay alerts. Track any flight worldwide.", fullBg:"#F3E5F5" },
  { id:"6", label:"Hotel\nDeals",      image:"https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80",  fullTitle:"Exclusive Hotel Deals",  fullDesc:"Members-only deals up to 60% off. Free breakfast & upgrades at 5000+ partner hotels.", fullBg:"#E0F7FA" },
  { id:"7", label:"Bus\nBooking",      image:"https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&q=80",     fullTitle:"Bus Booking",            fullDesc:"Book AC & non-AC buses across 10,000+ routes. Live seat availability & GPS tracking.", fullBg:"#FBE9E7" },
];

const OFFER_TABS = ["Trending","Flights","Hotels","Rails","Holidays","Cabs"];
const ALL_OFFERS: Record<string, Array<{ image:string; badge:string; title:string; subtitle:string; bank?:string; bankColor:string; code:string }>> = {
  Trending: [
    { image:"https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=700&q=80", badge:"OFFERS",      title:"AH-MAZING DEAL FOR YOU!",  subtitle:"Up to 15% OFF on Hotels & Holidays",   bank:"HDFC BANK", bankColor:"#003366", code:"HDFC15"   },
    { image:"https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=700&q=80", badge:"OFFERS",      title:"UP FOR GRABS!",            subtitle:"Up to ₹750 off on domestic flights",   bank:"SBI BANK",  bankColor:"#1a237e", code:"SBI750"   },
    { image:"https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700&q=80", badge:"HOT DEAL",    title:"HOTEL BONANZA",            subtitle:"Flat 40% off on 3★ & 4★ hotels",      bank:"AXIS BANK", bankColor:"#800000", code:"AXIS40"   },
    { image:"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&q=80", badge:"SUMMER",      title:"HOLIDAY SEASON SAVINGS",   subtitle:"Package deals from ₹8,999 per person", bank:"KOTAK",     bankColor:"#e31837", code:"SUMMER10" },
    { image:"https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=700&q=80", badge:"RAIL DEAL",   title:"RAIL SUPER SAVER",         subtitle:"₹200 off on premium train bookings",   bank:"AMEX",      bankColor:"#016FD0", code:"RAIL200"  },
  ],
  Flights: [
    { image:"https://images.unsplash.com/photo-1569629743817-70d8db6c323b?w=700&q=80", badge:"FLIGHT DEAL", title:"FLY FOR LESS",             subtitle:"₹500 cashback on first flight booking", bank:"PAYTM",     bankColor:"#002970", code:"FLY500"    },
    { image:"https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=700&q=80", badge:"LIMITED",     title:"ROUND TRIP SAVINGS",       subtitle:"Up to ₹1200 off on round trips",        bank:"ICICI",     bankColor:"#c8102e", code:"ROUND1200" },
    { image:"https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=700&q=80",    badge:"EXCLUSIVE",   title:"WEEKEND FLYER",            subtitle:"Extra 10% off on weekend flights",       bank:"HDFC",      bankColor:"#003366", code:"WKND10"    },
  ],
  Hotels: [
    { image:"https://images.unsplash.com/photo-1566073771259-6a8506099945?w=700&q=80", badge:"HOTEL DEAL",  title:"STAY MORE SAVE MORE",      subtitle:"Book 3 nights, get 1 night free",       bank:"KOTAK",     bankColor:"#e31837", code:"STAY3GET1" },
    { image:"https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=700&q=80",    badge:"EXCLUSIVE",   title:"GOA SPECIAL",              subtitle:"Up to 40% off on Goa beach resorts",    bank:"YES BANK",  bankColor:"#00338d", code:"GOA40"     },
  ],
  Rails: [
    { image:"https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=700&q=80", badge:"TRAIN OFFER", title:"RAIL SAVINGS",             subtitle:"₹200 off on Rajdhani & Shatabdi",       bank:"BOB",       bankColor:"#f26522", code:"RAIL200"   },
    { image:"https://images.unsplash.com/photo-1527684651001-731c474bbb5a?w=700&q=80", badge:"TATKAL",      title:"TATKAL SAVER",             subtitle:"Tatkal tickets with flat ₹100 off",     bank:"SBI",       bankColor:"#1a237e", code:"TATKAL100" },
  ],
  Holidays: [
    { image:"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=700&q=80", badge:"HOLIDAY",     title:"DREAM HOLIDAYS",           subtitle:"Packages starting ₹8,999 per person",   bank:"AMEX",      bankColor:"#016FD0", code:"HOLIDAY10" },
    { image:"https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=700&q=80", badge:"SUMMER",      title:"KERALA CALLING",           subtitle:"5N/6D Kerala package at ₹14,999",       bank:"HDFC",      bankColor:"#003366", code:"KERALA15"  },
  ],
  Cabs: [
    { image:"https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=700&q=80",    badge:"CAB OFFER",   title:"RIDE & SAVE",              subtitle:"First 3 airport rides at flat ₹299",    bank:"PhonePe",   bankColor:"#5f259f", code:"CAB299"    },
    { image:"https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=700&q=80", badge:"OUTSTATION",  title:"OUTSTATION DEAL",          subtitle:"Flat 15% off on outstation cabs",        bank:"GPay",      bankColor:"#1a73e8", code:"OUT15"     },
  ],
};

const DESTINATIONS = [
  { name:"Goa",       type:"beach",    tag:"Beach paradise",    temp:"33°C", rating:4.8, badge:"🔥 Trending",    badgeColor:"#E84C0D", image:"https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=400&q=80" },
  { name:"Manali",    type:"mountain", tag:"Snow escape",       temp:"4°C",  rating:4.9, badge:"❄️ Cool",        badgeColor:"#185FA5", image:"https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=400&q=80" },
  { name:"Jaipur",    type:"heritage", tag:"Pink city",         temp:"38°C", rating:4.7, badge:"🏰 Heritage",    badgeColor:"#854F0B", image:"https://images.unsplash.com/photo-1477587458883-47145ed94245?w=400&q=80" },
  { name:"Kerala",    type:"beach",    tag:"God's own country", temp:"29°C", rating:4.8, badge:"🌴 Tropical",    badgeColor:"#0F6E56", image:"https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=400&q=80" },
  { name:"Mumbai",    type:"city",     tag:"Maximum city",      temp:"32°C", rating:4.6, badge:"🌆 City",        badgeColor:"#333",    image:"https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=400&q=80" },
  { name:"Rishikesh", type:"adventure",tag:"Yoga capital",      temp:"28°C", rating:4.9, badge:"🧗 Adventure",   badgeColor:"#2c5f4a", image:"https://images.unsplash.com/photo-1599661046289-e31897846e41?w=400&q=80" },
  { name:"Ladakh",    type:"adventure",tag:"Last shangri-la",   temp:"2°C",  rating:5.0, badge:"🏔️ Epic",        badgeColor:"#3d3d3d", image:"https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=80" },
  { name:"Shimla",    type:"mountain", tag:"Queen of hills",    temp:"8°C",  rating:4.7, badge:"❄️ Hill station",badgeColor:"#3d5a80", image:"https://images.unsplash.com/photo-1610647752706-3bb12232b3ab?w=400&q=80" },
];

const CATEGORIES = [
  { id:"all", label:"All", emoji:"🌍" },{ id:"beach", label:"Beach", emoji:"🏖️" },
  { id:"mountain", label:"Mountain", emoji:"⛰️" },{ id:"heritage", label:"Heritage", emoji:"🏛️" },
  { id:"city", label:"City", emoji:"🌆" },{ id:"adventure", label:"Adventure", emoji:"🧗" },
];

const PACKAGES = [
  { name:"Goa 3N/4D",    price:"₹8,999",  original:"₹12,000", discount:"25% off", emoji:"🏖️", rating:4.8 },
  { name:"Manali 4N/5D", price:"₹11,499", original:"₹15,000", discount:"23% off", emoji:"⛰️", rating:4.9 },
  { name:"Kerala 5N/6D", price:"₹14,999", original:"₹20,000", discount:"25% off", emoji:"🌴", rating:4.8 },
  { name:"Jaipur 2N/3D", price:"₹6,499",  original:"₹9,000",  discount:"28% off", emoji:"🏰", rating:4.7 },
];

const ADVENTURE_STATS = [
  { value:"10,000+", label:"Destinations", emoji:"🗺️" },
  { value:"2M+",     label:"Happy Travellers", emoji:"😊" },
  { value:"₹5,000",  label:"Avg. Savings", emoji:"💰" },
];

const MOOD_TRIPS = [
  { mood:"Solo",     emoji:"🧍", color:"#667eea", desc:"Find yourself",     bg:"#EEF0FF" },
  { mood:"Couple",   emoji:"💑", color:"#f093fb", desc:"Create memories",   bg:"#FEF0FF" },
  { mood:"Family",   emoji:"👨‍👩‍👧‍👦", color:"#4facfe", desc:"Bond together",    bg:"#EEF8FF" },
  { mood:"Friends",  emoji:"🎉", color:"#43e97b", desc:"Epic adventures",   bg:"#EEFFF5" },
  { mood:"Weekend",  emoji:"⚡", color:"#fa709a", desc:"Quick getaway",     bg:"#FFF0F5" },
  { mood:"Budget",   emoji:"💸", color:"#f6d365", desc:"Travel smart",      bg:"#FFFBEE" },
];

const TRENDING_SEARCHES = ["Maldives 🐚", "Bali 🌺", "Dubai ✈️", "Singapore 🎡", "Thailand 🐘", "Europe 🗼"];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const [userName, setUserName]             = useState("Traveller");
  const [savedCount, setSavedCount]         = useState(0);
  const [search, setSearch]                 = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeOfferTab, setActiveOfferTab] = useState("Trending");
  const [refreshing, setRefreshing]         = useState(false);
  const [copiedCode, setCopiedCode]         = useState("");
  const [currentOfferIdx, setCurrentOfferIdx] = useState(0);

  const [wnModal, setWnModal] = useState<typeof WHATS_NEW[0] | null>(null);

  const [photos, setPhotos]               = useState<{ id:string; uri:string; caption:string }[]>([]);
  const [photoModalUri, setPhotoModalUri] = useState("");
  const [photoCaption, setPhotoCaption]   = useState("");
  const [showPhotoModal, setShowPhotoModal] = useState(false);

const [showSearchDropdown, setShowSearchDropdown] = useState(false);
const [searchFocused, setSearchFocused]           = useState(false);
const dropdownAnim  = useRef(new Animated.Value(0)).current;
const searchBarAnim = useRef(new Animated.Value(1)).current;
const [placeholder, setPlaceholder] = useState("Search destinations...");
const placeholderIdx = useRef(0);

const SEARCH_PLACEHOLDERS = [
  "Search destinations...",
  "Try 'Goa beach hotels'...",
  "Try 'Manali in December'...",
  "Try 'Budget trip to Kerala'...",
  "Try 'Flights to Delhi'...",
];

const QUICK_SEARCHES = [
  { label:"🏖️ Goa",        dest:"Goa"         },
  { label:"🏔️ Manali",      dest:"Manali"      },
  { label:"🏛️ Jaipur",      dest:"Jaipur"      },
  { label:"🌴 Kerala",      dest:"Kerala"      },
  { label:"🌆 Mumbai",      dest:"Mumbai"      },
  { label:"🧗 Rishikesh",   dest:"Rishikesh"   },
  { label:"🏔️ Ladakh",      dest:"Ladakh"      },
  { label:"🌿 Coorg",       dest:"Coorg"       },
  { label:"🕌 Delhi",       dest:"Delhi"       },
  { label:"🌊 Pondicherry", dest:"Pondicherry" },
];

const TRENDING = ["Maldives 🐚","Bali 🌺","Dubai ✈️","Singapore 🎡","Thailand 🐘"];

  // ✅ FIX: Start all opacity at 1 and translate at 0 — content visible immediately
  const heroFade    = useRef(new Animated.Value(1)).current;
  const heroSlide   = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(1)).current;
  const contentSlide= useRef(new Animated.Value(0)).current;
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const wnScale     = useRef(new Animated.Value(0.9)).current;
  const wnFade      = useRef(new Animated.Value(0)).current;

  const adventureFade  = useRef(new Animated.Value(1)).current;
  const adventureSlide = useRef(new Animated.Value(0)).current;
  const floatAnim      = useRef(new Animated.Value(0)).current;
  const shimmerAnim    = useRef(new Animated.Value(0)).current;

  const offerScrollRef = useRef<ScrollView>(null);
  const offerIdxRef    = useRef(0);
  const offerAutoTimer = useRef<any>(null);

  useFocusEffect(useCallback(() => {
    AsyncStorage.getItem("user_profile").then(d => { if (d) setUserName(JSON.parse(d).name || "Traveller"); });
    AsyncStorage.getItem("saved_trips").then(d => setSavedCount(d ? JSON.parse(d).length : 0));
    AsyncStorage.getItem("travel_photos").then(d => { if (d) setPhotos(JSON.parse(d)); });
  }, []));

  useEffect(() => {
  const interval = setInterval(() => {
    if (!searchFocused && search.length === 0) {
      placeholderIdx.current = (placeholderIdx.current + 1) % SEARCH_PLACEHOLDERS.length;
      setPlaceholder(SEARCH_PLACEHOLDERS[placeholderIdx.current]);
    }
  }, 2500);
  return () => clearInterval(interval);
}, [searchFocused, search]);

const openSearchDropdown = () => {
  setShowSearchDropdown(true);
  setSearchFocused(true);
  Animated.parallel([
    Animated.spring(dropdownAnim,  { toValue:1,    friction:7, useNativeDriver:true }),
    Animated.spring(searchBarAnim, { toValue:1.02, friction:8, useNativeDriver:true }),
  ]).start();
};

const closeSearchDropdown = () => {
  Animated.parallel([
    Animated.timing(dropdownAnim,  { toValue:0, duration:180, useNativeDriver:true }),
    Animated.spring(searchBarAnim, { toValue:1, friction:8,   useNativeDriver:true }),
  ]).start(() => { setShowSearchDropdown(false); setSearchFocused(false); });
};

const handleSearchSelect = (dest: string) => {
  setSearch(dest);
  closeSearchDropdown();
  router.push({ pathname:"/(tabs)/ai-planner" as any, params:{ preDestination:dest } });
};

  // ✅ FIX: runEntrance now animates FROM visible state (nice subtle effect)
  const runEntrance = useCallback(() => {
    heroFade.setValue(0); heroSlide.setValue(-20);
    contentFade.setValue(0); contentSlide.setValue(30);
    adventureFade.setValue(0); adventureSlide.setValue(40);
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(heroFade,  { toValue:1, duration:600, useNativeDriver:true }),
        Animated.timing(heroSlide, { toValue:0, duration:500, useNativeDriver:true }),
      ]),
      Animated.parallel([
        Animated.timing(contentFade,  { toValue:1, duration:700, useNativeDriver:true }),
        Animated.timing(contentSlide, { toValue:0, duration:600, useNativeDriver:true }),
      ]),
      Animated.parallel([
        Animated.timing(adventureFade,  { toValue:1, duration:800, useNativeDriver:true }),
        Animated.timing(adventureSlide, { toValue:0, duration:700, useNativeDriver:true }),
      ]),
    ]).start();
  }, []);

  const startOfferAutoScroll = useCallback((tab: string) => {
    if (offerAutoTimer.current) clearInterval(offerAutoTimer.current);
    offerIdxRef.current = 0;
    offerAutoTimer.current = setInterval(() => {
      const offers = ALL_OFFERS[tab] || [];
      if (offers.length < 2) return;
      offerIdxRef.current = (offerIdxRef.current + 1) % offers.length;
      setCurrentOfferIdx(offerIdxRef.current);
      offerScrollRef.current?.scrollTo({
        x: offerIdxRef.current * (OFFER_W + 12),
        animated: true,
      });
    }, 3000);
  }, []);

  useEffect(() => {
    // ✅ FIX: Small delay so layout is ready before animation starts
    const timer = setTimeout(() => {
      runEntrance();
    }, 100);

    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue:1.06, duration:900, useNativeDriver:true }),
      Animated.timing(pulseAnim, { toValue:1,    duration:900, useNativeDriver:true }),
    ])).start();

    Animated.loop(Animated.sequence([
      Animated.timing(floatAnim, { toValue:-8, duration:2000, useNativeDriver:true }),
      Animated.timing(floatAnim, { toValue:0,  duration:2000, useNativeDriver:true }),
    ])).start();

    Animated.loop(Animated.timing(shimmerAnim, { toValue:1, duration:2400, useNativeDriver:true })).start();

    startOfferAutoScroll("Trending");

    return () => {
      clearTimeout(timer);
      if (offerAutoTimer.current) clearInterval(offerAutoTimer.current);
    };
  }, []);

  const handleOfferTabChange = (tab: string) => {
    setActiveOfferTab(tab);
    setCurrentOfferIdx(0);
    offerScrollRef.current?.scrollTo({ x:0, animated:false });
    startOfferAutoScroll(tab);
  };

  const openWn = (item: typeof WHATS_NEW[0]) => {
    setWnModal(item);
    wnScale.setValue(0.88); wnFade.setValue(0);
    Animated.parallel([
      Animated.spring(wnScale, { toValue:1, friction:7, useNativeDriver:true }),
      Animated.timing(wnFade, { toValue:1, duration:220, useNativeDriver:true }),
    ]).start();
  };
  const closeWn = () => {
    Animated.parallel([
      Animated.timing(wnScale, { toValue:0.9, duration:180, useNativeDriver:true }),
      Animated.timing(wnFade,  { toValue:0,   duration:180, useNativeDriver:true }),
    ]).start(() => setWnModal(null));
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => { setRefreshing(false); runEntrance(); }, 1000);
  }, []);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert("Permission needed","Please allow photo access"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes:ImagePicker.MediaTypeOptions.Images, quality:0.7, allowsEditing:true, aspect:[4,3] });
    if (!result.canceled && result.assets[0]) {
      setPhotoModalUri(result.assets[0].uri);
      setPhotoCaption(""); setShowPhotoModal(true);
    }
  };
  const savePhoto = async () => {
    const newPhoto = { id:Date.now().toString(), uri:photoModalUri, caption:photoCaption };
    const updated = [newPhoto, ...photos];
    setPhotos(updated);
    await AsyncStorage.setItem("travel_photos", JSON.stringify(updated));
    setShowPhotoModal(false);
  };
  const deletePhoto = (id:string) => {
    Alert.alert("Delete Photo","Remove this photo?", [
      { text:"Cancel", style:"cancel" },
      { text:"Delete", style:"destructive", onPress: async () => {
        const updated = photos.filter(p => p.id !== id);
        setPhotos(updated); await AsyncStorage.setItem("travel_photos", JSON.stringify(updated));
      }},
    ]);
  };
  const handleShareApp = async () => {
  try {
    await Share.share({
      message:
        "✈️ I'm using AI Travel App to plan my trips!\n\n" +
        "🌍 AI itineraries, hotels, flights & trains in one place.\n\n" +
        "📲 Download: https://play.google.com/store/apps/details?id=com.aitravelapp",
      title: "Check out AI Travel App!",
    });
  } catch (error) {
    Alert.alert("Oops!", "Could not open share sheet.");
  }
};

const handleRateUs = () => {
  Alert.alert(
    "⭐ Rate Us",
    "Enjoying the app? Leave us a review!",
    [
      {
        text: "⭐ Play Store",
        onPress: () => Linking.openURL("https://play.google.com/store/apps/details?id=com.aitravelapp"),
      },
      {
        text: "🍎 App Store",
        onPress: () => Linking.openURL("https://apps.apple.com/app/id123456789"),
      },
      { text: "Maybe Later", style: "cancel" },
    ]
  );
};

  const filteredDests = DESTINATIONS.filter(d =>
    (activeCategory==="all" || d.type===activeCategory) &&
    (search==="" || d.name.toLowerCase().includes(search.toLowerCase()))
  );

  const currentOffers = ALL_OFFERS[activeOfferTab] || [];
  const CARD_W = (width - 48) / 2;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PRIMARY} colors={[PRIMARY]} />}>

      {/* HERO */}
<Animated.View style={[styles.hero, { opacity:heroFade, transform:[{translateY:heroSlide}] }]}>
  <View style={styles.heroTop}>
    <View>
      <Text style={styles.heroGreeting}>{getGreeting()} 👋</Text>
      <Text style={styles.heroName}>{userName}</Text>
    </View>
    <View style={{ flexDirection:"row", gap:8, alignItems:"center" }}>
      {savedCount > 0 && (
        <TouchableOpacity style={styles.tripsBadge} onPress={() => router.push("/(tabs)/my-trips")}>
          <Text style={styles.tripsBadgeText}>✈️ {savedCount}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.notifBtn}
        onPress={() => router.push("/screens/notifications" as any)}>
        <Ionicons name="notifications-outline" size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  </View>

  <Text style={styles.heroHeadline}>Where do you{"\n"}want to go? 🌍</Text>

  {/* Search Row */}
  <Animated.View style={[styles.searchRow, { transform:[{scale:searchBarAnim}] }]}>
    <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
      <Ionicons name="search" size={17}
        color={searchFocused ? "#E84C0D" : "#999"} style={{ marginRight:8 }} />
      <TextInput
        style={styles.searchInput}
        placeholder={placeholder}
        placeholderTextColor="#bbb"
        value={search}
        onChangeText={(text) => {
          setSearch(text);
          if (text.length > 0) openSearchDropdown();
          else closeSearchDropdown();
        }}
        onFocus={openSearchDropdown}
        onBlur={() => { if (search.length === 0) closeSearchDropdown(); }}
        returnKeyType="search"
        onSubmitEditing={() => { if (search.trim()) handleSearchSelect(search.trim()); }}
      />
      {search.length > 0 && (
        <TouchableOpacity onPress={() => { setSearch(""); closeSearchDropdown(); }}>
          <Ionicons name="close-circle" size={17} color="#ccc" />
        </TouchableOpacity>
      )}
    </View>
    <TouchableOpacity style={styles.aiSearchBtn} onPress={() => router.push("/(tabs)/ai-planner")}>
      <Ionicons name="sparkles" size={18} color="#fff" />
    </TouchableOpacity>
  </Animated.View>

  {/* Dropdown */}
  {showSearchDropdown && (
    <Animated.View style={[styles.searchDropdown, {
      opacity: dropdownAnim,
      transform:[{ translateY: dropdownAnim.interpolate({
        inputRange:[0,1], outputRange:[-10,0]
      })}],
    }]}>
      {search.length > 0 ? (
        <>
          <Text style={styles.dropdownLabel}>🔍 Results</Text>
          {QUICK_SEARCHES
            .filter(q => q.dest.toLowerCase().includes(search.toLowerCase()))
            .map((item, i) => (
              <TouchableOpacity key={i} style={styles.dropdownItem}
                onPress={() => handleSearchSelect(item.dest)}>
                <Ionicons name="location-outline" size={14} color="#E84C0D" />
                <Text style={styles.dropdownItemText}>{item.label}</Text>
                <Ionicons name="arrow-forward-outline" size={13} color="#ccc" />
              </TouchableOpacity>
            ))
          }
          <TouchableOpacity style={styles.dropdownAiItem}
            onPress={() => {
              closeSearchDropdown();
              router.push({ pathname:"/(tabs)/ai-planner" as any, params:{ preDestination:search } });
            }}>
            <Ionicons name="sparkles" size={14} color="#fff" />
            <Text style={styles.dropdownAiText}>✨ Plan "{search}" with AI</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.dropdownLabel}>🔥 Popular Destinations</Text>
          <View style={styles.dropdownChips}>
            {QUICK_SEARCHES.map((item, i) => (
              <TouchableOpacity key={i} style={styles.dropdownChip}
                onPress={() => handleSearchSelect(item.dest)}>
                <Text style={styles.dropdownChipText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.dropdownLabel,{marginTop:10}]}>✈️ Trending</Text>
          {TRENDING.map((t, i) => (
            <TouchableOpacity key={i} style={styles.dropdownItem}
              onPress={() => handleSearchSelect(t.split(" ")[0])}>
              <Ionicons name="trending-up-outline" size={14} color="#E84C0D" />
              <Text style={styles.dropdownItemText}>{t}</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
    </Animated.View>
  )}

  <View style={styles.weatherPill}>
    <Text style={{ fontSize:18 }}>⛅</Text>
    <Text style={styles.weatherPillText}>Bengaluru · 27°C · Partly cloudy</Text>
    <View style={styles.weatherGoodBadge}>
      <Text style={styles.weatherGoodText}>Great day!</Text>
    </View>
  </View>
</Animated.View>

{/* ✅ THIS contentFade wrapper was MISSING — wraps everything below hero */}
<Animated.View style={{ opacity:contentFade, transform:[{translateY:contentSlide}] }}>

  {/* BOOK TRAVEL */}
  <Text style={styles.sectionTitle}>Book Travel</Text>
  <ScrollView horizontal showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ paddingHorizontal:16, gap:14, paddingBottom:4 }}>
    {[
      { label:"Flights", icon:"airplane",  bg:"#E8EAF6", ic:"#3F51B5", panel:"flights" },
      { label:"Trains",  icon:"train",     bg:"#F3E5F5", ic:"#9C27B0", panel:"trains"  },
      { label:"Buses",   icon:"bus",       bg:"#FFF8E1", ic:"#FF8F00", panel:"buses"   },
      { label:"Cabs", icon:"car", bg:"#E8F5E9", ic:"#2E7D32", panel:"direct-cab" },
      { label:"Hotels",  icon:"bed",       bg:"#FCE4EC", ic:"#C2185B", panel:"hotels"  },
      { label:"Packing", icon:"bag-handle",bg:"#E0F7FA", ic:"#006064", panel:"packing" },
    ].map(a => (
      <TouchableOpacity key={a.label} style={styles.bookItem}
       onPress={() => {
  if (a.panel === "packing") {
    router.push("/screens/packing-list" as any);
  } else if (a.panel === "direct-cab") {
    router.push("/screens/cab-booking" as any);
  } else {
    router.push({
      pathname: "/(tabs)/search" as any,
      params: { panel: a.panel },
    });
  }
}}
        activeOpacity={0.75}>
        <View style={[styles.bookIcon, { backgroundColor:a.bg }]}>
          <Ionicons name={a.icon as any} size={24} color={a.ic} />
        </View>
        <Text style={styles.bookLabel}>{a.label}</Text>
      </TouchableOpacity>
    ))}
  </ScrollView>

  {/* WHAT'S NEW */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>What's New</Text>
            <TouchableOpacity style={styles.viewAllBtn} onPress={() => {
  Alert.alert(
    "What's New 🚀",
    "• Single Currency Card\n• Sell Extra Forex\n• Food on Train\n• Multi-Trip Insurance\n• Flight Tracking\n• Exclusive Hotel Deals\n• Bus Booking",
    [{ text: "Got it!", style: "default" }]
  );
}}>
  <Text style={styles.viewAllText}>View All</Text>
  <Ionicons name="chevron-forward" size={13} color={PRIMARY} />
</TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.wnRow}>
            {WHATS_NEW.map(item => (
              <TouchableOpacity key={item.id} style={styles.wnItem}
                onPress={() => openWn(item)} activeOpacity={0.8}>
                <View style={styles.wnCircleOuter}>
                  <View style={styles.wnCircleBorder}>
                    <Image source={{ uri:item.image }} style={styles.wnCircleImg} />
                  </View>
                </View>
                <Text style={styles.wnLabel} numberOfLines={2}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* OFFERS */}
         <View style={styles.offerHeaderRow}>
  <Text style={styles.sectionTitle}>Offers</Text>
  <TouchableOpacity style={styles.viewAllBtn} onPress={() => {
    Alert.alert(
      "All Offers 🎉",
      "• HDFC15 — 15% off Hotels\n• SBI750 — ₹750 off Flights\n• AXIS40 — 40% off Hotels\n• SUMMER10 — Holiday deals\n• RAIL200 — ₹200 off Trains\n• FLY500 — ₹500 Flight cashback\n• STAY3GET1 — Buy 3 nights get 1 free",
      [{ text: "Awesome!", style: "default" }]
    );
  }}>
    <Text style={styles.viewAllText}>View All</Text>
    <Ionicons name="chevron-forward" size={13} color={PRIMARY} />
  </TouchableOpacity>
</View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal:16, paddingBottom:12, gap:8 }}>
            {OFFER_TABS.map(tab => (
              <TouchableOpacity key={tab}
                style={[styles.offerTab, activeOfferTab===tab && styles.offerTabActive]}
                onPress={() => handleOfferTabChange(tab)}>
                <Text style={[styles.offerTabText, activeOfferTab===tab && styles.offerTabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView
            ref={offerScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            scrollEnabled={true}
            contentContainerStyle={{ paddingHorizontal:16, gap:12, paddingBottom:4 }}
            snapToInterval={OFFER_W + 12}
            decelerationRate="fast"
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / (OFFER_W + 12));
              offerIdxRef.current = idx;
              setCurrentOfferIdx(idx);
            }}
          >
            {currentOffers.map((offer, i) => (
              <TouchableOpacity key={i} activeOpacity={0.92} style={{ width:OFFER_W }}>
                <ImageBackground source={{ uri:offer.image }} style={styles.offerBanner} imageStyle={{ borderRadius:14 }}>
                  <View style={styles.offerOverlay} />
                  <View style={styles.offerBadgeWrap}><Text style={styles.offerBadgeText}>{offer.badge}</Text></View>
                  <View style={styles.offerBottom}>
                    <Text style={styles.offerTitle}>{offer.title}</Text>
                    <Text style={styles.offerSub}>{offer.subtitle}</Text>
                    <View style={{ flexDirection:"row", gap:8, marginTop:10, alignItems:"center" }}>
                      {offer.bank && (
                        <View style={[styles.bankChip, { backgroundColor:offer.bankColor }]}>
                          <Text style={styles.bankChipText}>{offer.bank}</Text>
                        </View>
                      )}
                      <TouchableOpacity style={styles.codeChip}
                        onPress={() => { setCopiedCode(offer.code); setTimeout(()=>setCopiedCode(""),2000); }}>
                        <Text style={styles.codeChipText}>{copiedCode===offer.code ? "✓ Copied!" : offer.code}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.offerDotsRow}>
            {currentOffers.map((_,i) => (
              <TouchableOpacity key={i} onPress={() => {
                offerIdxRef.current = i;
                setCurrentOfferIdx(i);
                offerScrollRef.current?.scrollTo({ x: i * (OFFER_W + 12), animated:true });
              }}>
                <View style={[styles.offerDot, i===currentOfferIdx && styles.offerDotActive]} />
              </TouchableOpacity>
            ))}
          </View>

          {/* PACKAGES */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>📦 Best Packages</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/ai-planner")}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal:16, gap:12, paddingBottom:4 }}>
            {PACKAGES.map(pkg => (
              <TouchableOpacity key={pkg.name} style={styles.pkgCard}
                onPress={() => router.push("/(tabs)/ai-planner")} activeOpacity={0.85}>
                <Text style={styles.pkgEmoji}>{pkg.emoji}</Text>
                <Text style={styles.pkgName}>{pkg.name}</Text>
                <View style={{ flexDirection:"row", alignItems:"center", gap:3, marginBottom:6 }}>
                  <Ionicons name="star" size={11} color="#FF8C00" />
                  <Text style={styles.pkgRating}>{pkg.rating}</Text>
                </View>
                <View style={styles.pkgDiscBadge}><Text style={styles.pkgDisc}>{pkg.discount}</Text></View>
                <Text style={styles.pkgOriginal}>{pkg.original}</Text>
                <Text style={styles.pkgPrice}>{pkg.price}</Text>
                <TouchableOpacity style={styles.pkgBtn} onPress={() => router.push("/(tabs)/ai-planner")}>
                  <Text style={styles.pkgBtnText}>Book →</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* WHERE TO GO */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Where to go?</Text>
            <Text style={{ fontSize:13, color:"#999" }}>{filteredDests.length} places</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal:16, paddingBottom:14, gap:8 }}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity key={cat.id}
                style={[styles.catChip, activeCategory===cat.id && styles.catChipActive]}
                onPress={() => setActiveCategory(cat.id)}>
                <Text style={{ fontSize:14 }}>{cat.emoji}</Text>
                <Text style={[styles.catLabel, activeCategory===cat.id && styles.catLabelActive]}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={styles.destGrid}>
            {filteredDests.map(d => (
              <TouchableOpacity key={d.name}
                style={{ width:CARD_W, height:200, borderRadius:18, overflow:"hidden" }}
                onPress={() => router.push({ pathname:"/(tabs)/ai-planner", params:{ preDestination:d.name, preType:d.type } })}
                activeOpacity={0.88}>
                <ImageBackground source={{ uri:d.image }}
                  style={{ width:"100%", height:"100%", justifyContent:"space-between" }}
                  imageStyle={{ borderRadius:18 }}>
                  <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor:"rgba(0,0,0,0.3)", borderRadius:18 }} />
                  <View style={[styles.destBadge, { backgroundColor:d.badgeColor }]}>
                    <Text style={styles.destBadgeText}>{d.badge}</Text>
                  </View>
                  <View style={{ padding:10 }}>
                    <Text style={{ color:"#fff", fontSize:15, fontWeight:"800", marginBottom:2 }}>{d.name}</Text>
                    <Text style={{ color:"rgba(255,255,255,0.75)", fontSize:10, marginBottom:6 }}>{d.tag}</Text>
                    <View style={{ flexDirection:"row", alignItems:"center", gap:6 }}>
                      <Ionicons name="star" size={10} color="#FFD700" />
                      <Text style={{ color:"#FFD700", fontSize:10, fontWeight:"700" }}>{d.rating}</Text>
                      <Text style={{ color:"rgba(255,255,255,0.85)", fontSize:10, fontWeight:"600", flex:1 }}>{d.temp}</Text>
                      <View style={{ flexDirection:"row", alignItems:"center", gap:2, backgroundColor:"rgba(255,255,255,0.25)", borderRadius:20, paddingHorizontal:7, paddingVertical:2 }}>
                        <Ionicons name="sparkles" size={9} color="#fff" />
                        <Text style={{ color:"#fff", fontSize:9, fontWeight:"700" }}>Plan</Text>
                      </View>
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            ))}
          </View>

          {/* PHOTOS */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>📷 My Travel Photos</Text>
            <TouchableOpacity style={styles.uploadBtn} onPress={pickPhoto}>
              <Ionicons name="add" size={14} color="#fff" />
              <Text style={styles.uploadBtnText}>Upload</Text>
            </TouchableOpacity>
          </View>
          {photos.length === 0 ? (
            <TouchableOpacity style={styles.photoEmptyCard} onPress={pickPhoto}>
              <Ionicons name="camera-outline" size={36} color="#ccc" />
              <Text style={styles.photoEmptyTitle}>Add your travel photos</Text>
              <Text style={styles.photoEmptySubtitle}>Tap to upload from your gallery</Text>
            </TouchableOpacity>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal:16, gap:10, paddingBottom:4 }}>
              <TouchableOpacity style={styles.photoAddCard} onPress={pickPhoto}>
                <Ionicons name="add" size={28} color={PRIMARY} />
                <Text style={styles.photoAddText}>Add</Text>
              </TouchableOpacity>
              {photos.map(photo => (
                <View key={photo.id} style={styles.photoCard}>
                  <Image source={{ uri:photo.uri }} style={styles.photoImg} />
                  {photo.caption ? <Text style={styles.photoCaption} numberOfLines={1}>{photo.caption}</Text> : null}
                  <TouchableOpacity style={styles.photoDeleteBtn} onPress={() => deletePhoto(photo.id)}>
                    <Ionicons name="trash" size={12} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {/* AI CTA */}
          <TouchableOpacity style={styles.aiCta} onPress={() => router.push("/(tabs)/ai-planner")} activeOpacity={0.9}>
            <View>
              <Text style={styles.aiCtaTitle}>✨ AI Trip Planner</Text>
              <Text style={styles.aiCtaSub}>Full itinerary + weather + packing list</Text>
              <Animated.View style={[styles.aiCtaBtn, { transform:[{scale:pulseAnim}] }]}>
                <Text style={styles.aiCtaBtnText}>Plan My Trip →</Text>
              </Animated.View>
            </View>
            <Text style={{ fontSize:56 }}>🗺️</Text>
          </TouchableOpacity>

          {/* ADVENTURE SECTION */}
          <Animated.View style={[styles.adventureSection, { opacity:adventureFade, transform:[{translateY:adventureSlide}] }]}>
            <View style={styles.adventureHeaderWrap}>
              <View style={styles.adventureHeaderLeft}>
                <Text style={styles.adventureEyebrow}>✦ DREAM BIG</Text>
                <Text style={styles.adventureHeadline}>Where can your{"\n"}next adventure{"\n"}<Text style={styles.adventureHeadlineAccent}>take you?</Text></Text>
              </View>
              <Animated.View style={[styles.illustrationWrap, { transform:[{translateY:floatAnim}] }]}>
                <View style={styles.illustrationCircle}>
                  <Text style={styles.illustrationEmoji}>🧳</Text>
                  <Text style={[styles.illustrationEmoji, { fontSize:44, marginTop:-8 }]}>🧑‍💻</Text>
                </View>
                <View style={[styles.floatBubble, { top:-10, right:-5, backgroundColor:"#FFF3EE" }]}><Text style={{ fontSize:16 }}>✈️</Text></View>
                <View style={[styles.floatBubble, { bottom:0, left:-8, backgroundColor:"#E8F5E9" }]}><Text style={{ fontSize:14 }}>🗺️</Text></View>
                <View style={[styles.floatBubble, { top:28, left:-14, backgroundColor:"#E8EAF6" }]}><Text style={{ fontSize:13 }}>🌟</Text></View>
              </Animated.View>
            </View>

            <View style={styles.statsRow}>
              {ADVENTURE_STATS.map((s, i) => (
                <View key={i} style={styles.statItem}>
                  <Text style={styles.statEmoji}>{s.emoji}</Text>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.adventureSubTitle}>Plan by Mood 🎯</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal:16, gap:10, paddingBottom:4 }}>
              {MOOD_TRIPS.map((m, i) => (
                <TouchableOpacity key={i}
                  style={[styles.moodCard, { backgroundColor:m.bg, borderColor:m.color + "33" }]}
                  onPress={() => router.push("/(tabs)/ai-planner")} activeOpacity={0.8}>
                  <Text style={styles.moodEmoji}>{m.emoji}</Text>
                  <Text style={[styles.moodLabel, { color:m.color }]}>{m.mood}</Text>
                  <Text style={styles.moodDesc}>{m.desc}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.adventureSubTitle}>🔥 Trending Searches</Text>
            <View style={styles.trendingWrap}>
              {TRENDING_SEARCHES.map((t, i) => (
                <TouchableOpacity key={i} style={styles.trendingChip}
                  onPress={() => router.push("/(tabs)/ai-planner")} activeOpacity={0.75}>
                  <Text style={styles.trendingChipText}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.adventureCta}
              onPress={() => router.push("/(tabs)/ai-planner")} activeOpacity={0.9}>
              <View style={styles.adventureCtaInner}>
                <View style={styles.adventureCtaDotRow}>
                  {[0,1,2].map(i => <View key={i} style={styles.adventureCtaDot} />)}
                </View>
                <Text style={styles.adventureCtaTitle}>Start Your Journey Today</Text>
                <Text style={styles.adventureCtaSub}>Tell us your dream — we'll plan every detail for you</Text>
                <View style={styles.adventureCtaBtn}>
                  <Ionicons name="sparkles" size={16} color="#fff" style={{ marginRight:6 }} />
                  <Text style={styles.adventureCtaBtnText}>Explore Now</Text>
                  <Ionicons name="arrow-forward" size={16} color="#fff" style={{ marginLeft:4 }} />
                </View>
              </View>
              <View style={[styles.decCircle, { width:110, height:110, top:-30, right:-20, backgroundColor:"rgba(255,255,255,0.08)" }]} />
              <View style={[styles.decCircle, { width:70,  height:70,  bottom:-10, right:40, backgroundColor:"rgba(255,255,255,0.06)" }]} />
              <View style={[styles.decCircle, { width:50,  height:50,  top:10,    right:50, backgroundColor:"rgba(255,255,255,0.05)" }]} />
            </TouchableOpacity>

            <View style={styles.trustRow}>
              {[
                { icon:"shield-checkmark", label:"100% Safe Payments", color:"#2E7D32" },
                { icon:"headset",          label:"24/7 Support",        color:"#1565C0" },
                { icon:"star",             label:"4.8★ Rated App",      color:"#F57F17" },
              ].map((b, i) => (
                <View key={i} style={styles.trustBadge}>
                  <Ionicons name={b.icon as any} size={16} color={b.color} />
                  <Text style={styles.trustText}>{b.label}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* THANK YOU SECTION */}
          <Animated.View style={[styles.thankYouSection, { opacity:adventureFade }]}>
            <View style={styles.tyWaveRow}>
              {["🌍","✈️","🏖️","⛰️","🌴","🏰","🎒","🗺️"].map((e, i) => (
                <Text key={i} style={styles.tyWaveEmoji}>{e}</Text>
              ))}
            </View>
            <View style={styles.tyCard}>
              <View style={styles.tyHeartWrap}>
                <Text style={styles.tyHeartEmoji}>🙏</Text>
              </View>
              <Text style={styles.tyTitle}>Thank You!</Text>
              <Text style={styles.tySubtitle}>for choosing us as your travel companion</Text>
              <Text style={styles.tyMessage}>
                Every journey you take with us is a story we're proud to be part of.
                Safe travels, beautiful memories, and a lifetime of adventures ahead! 🌟
              </Text>
              <View style={styles.tyStarRow}>
                {[1,2,3,4,5].map(i => <Ionicons key={i} name="star" size={16} color="#FFD700" />)}
              </View>
              <Text style={styles.tyRatingText}>Loved by 2M+ travellers across India</Text>
              <View style={styles.tyActionRow}>
                <TouchableOpacity style={styles.tyActionBtn} onPress={handleShareApp}>
  <Ionicons name="share-social-outline" size={18} color={PRIMARY} />
  <Text style={styles.tyActionBtnText}>Share App</Text>
</TouchableOpacity>
                <View style={styles.tyActionDivider} />
                <TouchableOpacity style={styles.tyActionBtn} onPress={handleRateUs}>
  <Ionicons name="star-outline" size={18} color={PRIMARY} />
  <Text style={styles.tyActionBtnText}>Rate Us</Text>
</TouchableOpacity>
              </View>
            </View>
            <Text style={styles.tyTagline}>Made with ❤️ for every traveller</Text>
            <Text style={styles.tyCopyright}>© 2025 · Happy Journeys Always 🌈</Text>
          </Animated.View>

          <View style={{ height:40 }} />
        </Animated.View>
      </ScrollView>

      {/* WHAT'S NEW MODAL */}
      {wnModal && (
        <Modal transparent animationType="none" visible>
          <View style={styles.wnOverlay}>
            <Animated.View style={[styles.wnModalCard, { opacity:wnFade, transform:[{scale:wnScale}] }]}>
              <Image source={{ uri:wnModal.image }} style={styles.wnModalImg} resizeMode="cover" />
              <TouchableOpacity style={styles.wnModalClose} onPress={closeWn}>
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
              <View style={[styles.wnModalContent, { backgroundColor:wnModal.fullBg }]}>
                <Text style={styles.wnModalTitle}>{wnModal.fullTitle}</Text>
                <Text style={styles.wnModalDesc}>{wnModal.fullDesc}</Text>
                <TouchableOpacity style={styles.wnModalBtn}
                  onPress={() => { closeWn(); router.push("/(tabs)/ai-planner"); }}>
                  <Text style={styles.wnModalBtnText}>Explore Now →</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
        </Modal>
      )}

      {/* PHOTO CAPTION MODAL */}
      <Modal visible={showPhotoModal} animationType="slide" transparent>
        <View style={styles.bottomOverlay}>
          <View style={styles.bottomCard}>
            <Text style={styles.modalTitle}>Add a caption</Text>
            {photoModalUri ? <Image source={{ uri:photoModalUri }} style={styles.photoPreview} resizeMode="cover" /> : null}
            <TextInput style={styles.modalInput} placeholder="e.g. Sunset at Goa beach 🌅"
              placeholderTextColor="#bbb" value={photoCaption} onChangeText={setPhotoCaption} maxLength={60} />
            <View style={{ flexDirection:"row", gap:10, marginTop:14 }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowPhotoModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={savePhoto}>
                <Text style={styles.submitBtnText}>Save Photo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex:1, backgroundColor:"#F4F4F2" },
  hero: { backgroundColor:PRIMARY, paddingHorizontal:20, paddingTop:10, paddingBottom:26, borderBottomLeftRadius:28, borderBottomRightRadius:28 },
  heroTop: { flexDirection:"row", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 },
  heroGreeting: { color:"rgba(255,255,255,0.78)", fontSize:13, fontWeight:"500" },
  heroName: { color:"#fff", fontSize:22, fontWeight:"800", marginTop:2 },
  tripsBadge: { backgroundColor:"rgba(255,255,255,0.22)", borderRadius:20, paddingHorizontal:10, paddingVertical:5 },
  tripsBadgeText: { color:"#fff", fontSize:12, fontWeight:"700" },
  notifBtn: { width:36, height:36, borderRadius:18, backgroundColor:"rgba(255,255,255,0.2)", alignItems:"center", justifyContent:"center" },
  heroHeadline: { color:"#fff", fontSize:28, fontWeight:"800", lineHeight:35, marginBottom:16 },
  searchRow: { flexDirection:"row", gap:10, marginBottom:12 },
  searchBar: { flex:1, flexDirection:"row", alignItems:"center", backgroundColor:"#fff", borderRadius:14, paddingHorizontal:14, paddingVertical:11 },
  searchInput: { flex:1, fontSize:14, color:"#333", paddingVertical:0 },
  aiSearchBtn: { width:46, height:46, borderRadius:14, backgroundColor:"rgba(255,255,255,0.25)", alignItems:"center", justifyContent:"center" },
  weatherPill: { flexDirection:"row", alignItems:"center", gap:8, backgroundColor:"rgba(255,255,255,0.15)", borderRadius:24, paddingHorizontal:14, paddingVertical:8 },
  weatherPillText: { color:"rgba(255,255,255,0.85)", fontSize:12, fontWeight:"500", flex:1 },
  weatherGoodBadge: { backgroundColor:"rgba(255,255,255,0.25)", borderRadius:20, paddingHorizontal:8, paddingVertical:2 },
  weatherGoodText: { color:"#fff", fontSize:10, fontWeight:"700" },
  sectionTitle: { fontSize:18, fontWeight:"800", color:"#1C1C1E", marginHorizontal:16, marginTop:22, marginBottom:12 },
  sectionRow: { flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginHorizontal:16, marginTop:22, marginBottom:10 },
  seeAll: { fontSize:13, color:PRIMARY, fontWeight:"600" },
  viewAllBtn: { flexDirection:"row", alignItems:"center", gap:2, backgroundColor:"#FFF3EE", paddingHorizontal:10, paddingVertical:5, borderRadius:20 },
  viewAllText: { color:PRIMARY, fontSize:12, fontWeight:"700" },
  bookItem: { alignItems:"center", gap:6, width:68 },
  bookIcon: { width:60, height:60, borderRadius:18, alignItems:"center", justifyContent:"center" },
  bookLabel: { fontSize:11, fontWeight:"600", color:"#555" },
  wnRow: { paddingHorizontal:16, paddingTop:8, paddingBottom:12, gap:16 },
  wnItem: { alignItems:"center", width:80 },
  wnCircleOuter: { width:76, height:76, marginBottom:8, alignItems:"center", justifyContent:"center" },
  wnCircleBorder: { width:72, height:72, borderRadius:36, borderWidth:2.5, borderColor:PRIMARY, padding:3, overflow:"hidden" },
  wnCircleImg: { width:"100%", height:"100%", borderRadius:30 },
  wnLabel: { fontSize:10, fontWeight:"600", color:"#444", textAlign:"center", lineHeight:14 },
  offerHeaderRow: { flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginRight:16 },
  offerTab: { paddingHorizontal:16, paddingVertical:7, borderRadius:20, borderWidth:1, borderColor:"#E5E5E5", backgroundColor:"#fff" },
  offerTabActive: { backgroundColor:PRIMARY, borderColor:PRIMARY },
  offerTabText: { fontSize:13, fontWeight:"600", color:"#666" },
  offerTabTextActive: { color:"#fff" },
  offerBanner: { width:"100%", height:172, justifyContent:"space-between" },
  offerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor:"rgba(0,0,0,0.4)", borderRadius:14 },
  offerBadgeWrap: { alignSelf:"flex-end", margin:10, backgroundColor:"rgba(255,255,255,0.22)", borderRadius:20, paddingHorizontal:10, paddingVertical:3 },
  offerBadgeText: { color:"#fff", fontSize:10, fontWeight:"800" },
  offerBottom: { padding:14 },
  offerTitle: { color:"#fff", fontSize:14, fontWeight:"800", marginBottom:3 },
  offerSub: { color:"rgba(255,255,255,0.85)", fontSize:12, lineHeight:17 },
  bankChip: { borderRadius:6, paddingHorizontal:8, paddingVertical:4 },
  bankChipText: { color:"#fff", fontSize:10, fontWeight:"800" },
  codeChip: { backgroundColor:"rgba(255,255,255,0.92)", borderRadius:6, paddingHorizontal:10, paddingVertical:4 },
  codeChipText: { color:"#1C1C1E", fontSize:11, fontWeight:"800" },
  offerDotsRow: { flexDirection:"row", justifyContent:"center", gap:6, marginTop:10 },
  offerDot: { width:6, height:6, borderRadius:3, backgroundColor:"#D0D0D0" },
  offerDotActive: { width:18, backgroundColor:PRIMARY },
  pkgCard: { width:148, backgroundColor:"#fff", borderRadius:18, padding:14, shadowColor:"#000", shadowOpacity:0.07, shadowRadius:8, elevation:3 },
  pkgEmoji: { fontSize:30, marginBottom:6 },
  pkgName: { fontSize:13, fontWeight:"700", color:"#1C1C1E", marginBottom:4 },
  pkgRating: { fontSize:11, fontWeight:"600", color:"#555" },
  pkgDiscBadge: { backgroundColor:"#E8F5E9", borderRadius:20, paddingHorizontal:8, paddingVertical:2, alignSelf:"flex-start", marginBottom:4 },
  pkgDisc: { color:"#2E7D32", fontSize:11, fontWeight:"700" },
  pkgOriginal: { color:"#bbb", fontSize:11, textDecorationLine:"line-through" },
  pkgPrice: { color:PRIMARY, fontSize:16, fontWeight:"800", marginTop:2, marginBottom:10 },
  pkgBtn: { backgroundColor:PRIMARY, borderRadius:20, paddingVertical:7, alignItems:"center" },
  pkgBtnText: { color:"#fff", fontSize:12, fontWeight:"700" },
  catChip: { flexDirection:"row", alignItems:"center", gap:5, paddingHorizontal:14, paddingVertical:8, borderRadius:24, backgroundColor:"#fff", borderWidth:1, borderColor:"#E5E5E5" },
  catChipActive: { backgroundColor:PRIMARY, borderColor:PRIMARY },
  catLabel: { fontSize:13, fontWeight:"600", color:"#555" },
  catLabelActive: { color:"#fff" },
  destGrid: { flexDirection:"row", flexWrap:"wrap", paddingHorizontal:12, gap:12 },
  destBadge: { margin:10, alignSelf:"flex-start", borderRadius:20, paddingHorizontal:8, paddingVertical:3 },
  destBadgeText: { color:"#fff", fontSize:9, fontWeight:"800" },
  uploadBtn: { flexDirection:"row", alignItems:"center", gap:4, backgroundColor:PRIMARY, borderRadius:20, paddingHorizontal:12, paddingVertical:6 },
  uploadBtnText: { color:"#fff", fontSize:12, fontWeight:"700" },
  photoEmptyCard: { marginHorizontal:16, backgroundColor:"#fff", borderRadius:16, padding:24, alignItems:"center", gap:8, borderWidth:1.5, borderColor:"#E5E5E5", borderStyle:"dashed" },
  photoEmptyTitle: { fontSize:15, fontWeight:"700", color:"#555" },
  photoEmptySubtitle: { fontSize:13, color:"#aaa", textAlign:"center" },
  photoAddCard: { width:110, height:110, borderRadius:14, backgroundColor:"#FFF3EE", borderWidth:1.5, borderColor:PRIMARY, borderStyle:"dashed", alignItems:"center", justifyContent:"center", gap:4 },
  photoAddText: { color:PRIMARY, fontSize:12, fontWeight:"700" },
  photoCard: { width:110, height:110, borderRadius:14, overflow:"hidden", position:"relative" },
  photoImg: { width:"100%", height:"100%", borderRadius:14 },
  photoCaption: { position:"absolute", bottom:0, left:0, right:0, backgroundColor:"rgba(0,0,0,0.5)", color:"#fff", fontSize:9, padding:4, fontWeight:"600" },
  photoDeleteBtn: { position:"absolute", top:6, right:6, width:24, height:24, borderRadius:12, backgroundColor:"rgba(220,50,50,0.85)", alignItems:"center", justifyContent:"center" },
  aiCta: { backgroundColor:"#1C1C1E", marginHorizontal:16, marginTop:22, borderRadius:22, padding:22, flexDirection:"row", alignItems:"center", justifyContent:"space-between" },
  aiCtaTitle: { color:"#fff", fontSize:18, fontWeight:"800", marginBottom:4 },
  aiCtaSub: { color:"#aaa", fontSize:12, marginBottom:16 },
  aiCtaBtn: { backgroundColor:PRIMARY, borderRadius:22, paddingHorizontal:20, paddingVertical:10, alignSelf:"flex-start" },
  aiCtaBtnText: { color:"#fff", fontWeight:"700", fontSize:14 },
  adventureSection: { marginTop:24, marginHorizontal:16, backgroundColor:"#fff", borderRadius:28, overflow:"hidden", shadowColor:"#000", shadowOpacity:0.06, shadowRadius:20, elevation:4, paddingBottom:20 },
  adventureHeaderWrap: { flexDirection:"row", alignItems:"flex-start", justifyContent:"space-between", padding:22, paddingBottom:0, backgroundColor:"#FAFAFA" },
  adventureHeaderLeft: { flex:1, paddingRight:10 },
  adventureEyebrow: { fontSize:10, fontWeight:"800", color:PRIMARY, letterSpacing:1.5, marginBottom:8 },
  adventureHeadline: { fontSize:24, fontWeight:"900", color:"#1C1C1E", lineHeight:30 },
  adventureHeadlineAccent: { color:PRIMARY },
  illustrationWrap: { width:110, height:120, alignItems:"center", justifyContent:"center", position:"relative" },
  illustrationCircle: { width:90, height:90, borderRadius:45, backgroundColor:"#FFF3EE", alignItems:"center", justifyContent:"center", borderWidth:2, borderColor:"#FFDDD0" },
  illustrationEmoji: { fontSize:28, lineHeight:34 },
  floatBubble: { position:"absolute", width:34, height:34, borderRadius:17, alignItems:"center", justifyContent:"center", shadowColor:"#000", shadowOpacity:0.08, shadowRadius:6, elevation:3 },
  statsRow: { flexDirection:"row", marginHorizontal:16, marginTop:18, backgroundColor:"#F8F8F8", borderRadius:18, padding:14, gap:0 },
  statItem: { flex:1, alignItems:"center" },
  statEmoji: { fontSize:20, marginBottom:4 },
  statValue: { fontSize:15, fontWeight:"900", color:"#1C1C1E" },
  statLabel: { fontSize:10, color:"#888", fontWeight:"500", marginTop:2, textAlign:"center" },
  adventureSubTitle: { fontSize:15, fontWeight:"800", color:"#1C1C1E", marginHorizontal:16, marginTop:20, marginBottom:12 },
  moodCard: { width:90, paddingVertical:14, paddingHorizontal:10, borderRadius:18, alignItems:"center", borderWidth:1.5, shadowColor:"#000", shadowOpacity:0.04, shadowRadius:6, elevation:2 },
  moodEmoji: { fontSize:26, marginBottom:6 },
  moodLabel: { fontSize:12, fontWeight:"800", marginBottom:2 },
  moodDesc: { fontSize:9, color:"#888", textAlign:"center", fontWeight:"500" },
  trendingWrap: { flexDirection:"row", flexWrap:"wrap", paddingHorizontal:16, gap:8, marginTop:0 },
  trendingChip: { backgroundColor:"#F4F4F2", borderRadius:20, paddingHorizontal:14, paddingVertical:8, borderWidth:1, borderColor:"#E8E8E8" },
  trendingChipText: { fontSize:13, fontWeight:"600", color:"#333" },
  adventureCta: { marginHorizontal:16, marginTop:20, backgroundColor:"#1C1C1E", borderRadius:22, padding:22, overflow:"hidden", position:"relative" },
  adventureCtaInner: { zIndex:2 },
  adventureCtaDotRow: { flexDirection:"row", gap:5, marginBottom:10 },
  adventureCtaDot: { width:6, height:6, borderRadius:3, backgroundColor:"rgba(255,255,255,0.3)" },
  adventureCtaTitle: { color:"#fff", fontSize:18, fontWeight:"900", marginBottom:6 },
  adventureCtaSub: { color:"rgba(255,255,255,0.6)", fontSize:12, lineHeight:18, marginBottom:18 },
  adventureCtaBtn: { flexDirection:"row", alignItems:"center", alignSelf:"flex-start", backgroundColor:PRIMARY, borderRadius:22, paddingHorizontal:20, paddingVertical:12 },
  adventureCtaBtnText: { color:"#fff", fontWeight:"800", fontSize:14 },
  decCircle: { position:"absolute", borderRadius:999 },
  trustRow: { flexDirection:"row", justifyContent:"space-between", marginHorizontal:16, marginTop:18, flexWrap:"wrap", gap:8 },
  trustBadge: { flexDirection:"row", alignItems:"center", gap:5, backgroundColor:"#F8F8F8", borderRadius:20, paddingHorizontal:10, paddingVertical:6 },
  trustText: { fontSize:10, fontWeight:"600", color:"#555" },
  wnOverlay: { flex:1, backgroundColor:"rgba(0,0,0,0.65)", justifyContent:"center", alignItems:"center", padding:20 },
  wnModalCard: { width:"100%", borderRadius:24, overflow:"hidden", backgroundColor:"#fff" },
  wnModalImg: { width:"100%", height:230 },
  wnModalClose: { position:"absolute", top:14, right:14, width:34, height:34, borderRadius:17, backgroundColor:"rgba(0,0,0,0.55)", alignItems:"center", justifyContent:"center" },
  wnModalContent: { padding:22 },
  wnModalTitle: { fontSize:20, fontWeight:"800", color:"#1C1C1E", marginBottom:8 },
  wnModalDesc: { fontSize:14, color:"#555", lineHeight:22, marginBottom:18 },
  wnModalBtn: { backgroundColor:PRIMARY, borderRadius:22, paddingVertical:14, alignItems:"center" },
  wnModalBtnText: { color:"#fff", fontWeight:"800", fontSize:15 },
  bottomOverlay: { flex:1, backgroundColor:"rgba(0,0,0,0.5)", justifyContent:"flex-end" },
  bottomCard: { backgroundColor:"#fff", borderTopLeftRadius:24, borderTopRightRadius:24, padding:24, paddingBottom:44 },
  modalTitle: { fontSize:20, fontWeight:"800", color:"#1C1C1E", marginBottom:6 },
  photoPreview: { width:"100%", height:160, borderRadius:14, marginBottom:14 },
  modalInput: { backgroundColor:"#F7F7F5", borderRadius:12, paddingHorizontal:16, paddingVertical:12, fontSize:14, color:"#333", marginBottom:0, borderWidth:1, borderColor:"#E5E5E5" },
  cancelBtn: { flex:1, backgroundColor:"#F0F0F0", borderRadius:14, paddingVertical:15, alignItems:"center", justifyContent:"center" },
  cancelBtnText: { fontSize:15, fontWeight:"700", color:"#555" },
  submitBtn: { flex:1, flexDirection:"row", alignItems:"center", justifyContent:"center", gap:8, backgroundColor:PRIMARY, borderRadius:14, paddingVertical:15 },
  submitBtnText: { color:"#fff", fontSize:15, fontWeight:"800" },
  thankYouSection: { marginTop:28, paddingBottom:8, alignItems:"center" },
  tyWaveRow: { flexDirection:"row", justifyContent:"center", gap:6, marginBottom:20, flexWrap:"wrap", paddingHorizontal:16 },
  tyWaveEmoji: { fontSize:22 },
  tyCard: { marginHorizontal:16, backgroundColor:"#fff", borderRadius:28, padding:26, alignItems:"center", shadowColor:"#E84C0D", shadowOpacity:0.1, shadowRadius:24, elevation:6, borderWidth:1, borderColor:"#FFE8E0", width:width - 32 },
  tyHeartWrap: { width:72, height:72, borderRadius:36, backgroundColor:"#FFF3EE", alignItems:"center", justifyContent:"center", marginBottom:14, borderWidth:2, borderColor:"#FFDDD0" },
  tyHeartEmoji: { fontSize:34 },
  tyTitle: { fontSize:30, fontWeight:"900", color:"#1C1C1E", marginBottom:6, letterSpacing:-0.5 },
  tySubtitle: { fontSize:14, color:"#888", fontWeight:"500", marginBottom:16, textAlign:"center" },
  tyMessage: { fontSize:13, color:"#555", lineHeight:21, textAlign:"center", marginBottom:20, paddingHorizontal:8 },
  tyStarRow: { flexDirection:"row", gap:4, marginBottom:8 },
  tyRatingText: { fontSize:12, color:"#999", fontWeight:"600", marginBottom:22 },
  tyActionRow: { flexDirection:"row", alignItems:"center", backgroundColor:"#FFF3EE", borderRadius:18, paddingVertical:6, paddingHorizontal:10, borderWidth:1, borderColor:"#FFE0D0", width:"100%" },
  tyActionBtn: { flex:1, flexDirection:"row", alignItems:"center", justifyContent:"center", gap:6, paddingVertical:10 },
  tyActionBtnText: { fontSize:13, fontWeight:"700", color:"#E84C0D" },
  tyActionDivider: { width:1, height:28, backgroundColor:"#FFD0C0" },
  tyTagline: { marginTop:22, fontSize:13, color:"#999", fontWeight:"500" },
  tyCopyright: { marginTop:6, fontSize:11, color:"#bbb", fontWeight:"400" },
});
