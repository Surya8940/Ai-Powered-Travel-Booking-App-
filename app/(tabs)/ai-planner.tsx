import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Colors } from "../../constants/colors";
import { planTrip, chat } from "../../services/api";
import { useTripsStore } from "../../store/tripsStore";
import type { AITrip, ItineraryDay, ChatMessage } from "../../store/tripsStore";

type Step = "destination"|"traveler"|"triptype"|"interests"|"budget"|"days"|"generating"|"done";
interface Message { id:string; role:"ai"|"user"; text:string; type?:string; choices?:string[]; }
interface WeatherInfo { temp:number; feels_like:number; humidity:number; description:string; wind_speed:number; high:number; low:number; emoji:string; }

const TRAVELERS  = ["Solo","Couple","Family","Friends"];
const TRIP_TYPES = [
  {label:"Adventure",icon:"🧗",desc:"Trekking, sports, outdoor"},
  {label:"Relaxation",icon:"🧘",desc:"Spa, beaches, slow travel"},
  {label:"Culture",icon:"🏛️",desc:"History, art, heritage"},
  {label:"Food Tour",icon:"🍜",desc:"Local cuisine, street food"},
  {label:"Road Trip",icon:"🚗",desc:"Drive, explore, freedom"},
  {label:"Party",icon:"🎉",desc:"Nightlife, events, fun"},
];
const INTERESTS = [
  "Photography 📸","Nature 🌿","Temples ⛩️","Shopping 🛍️",
  "Wildlife 🦁","Waterfalls 💦","Forts 🏰","Street Food 🌮",
  "Beaches 🏖️","Trekking 🥾","Museums 🏛️","Nightlife 🎵",
];
const BUDGETS = [
  {label:"Budget",icon:"💚",desc:"Under ₹5k/day"},
  {label:"Moderate",icon:"💛",desc:"₹5k–₹15k/day"},
  {label:"Luxury",icon:"💎",desc:"₹15k+/day"},
];
const WEATHER_MOCK: Record<string,WeatherInfo> = {
  goa:{temp:33,feels_like:38,humidity:82,description:"Clear sky",wind_speed:14,high:35,low:27,emoji:"☀️"},
  manali:{temp:4,feels_like:-2,humidity:65,description:"Light snow",wind_speed:22,high:6,low:-2,emoji:"❄️"},
  jaipur:{temp:38,feels_like:42,humidity:30,description:"Sunny & hot",wind_speed:8,high:40,low:28,emoji:"🔥"},
  kerala:{temp:29,feels_like:33,humidity:88,description:"Humid & cloudy",wind_speed:10,high:31,low:25,emoji:"🌫️"},
  shimla:{temp:8,feels_like:4,humidity:70,description:"Cold & clear",wind_speed:15,high:10,low:2,emoji:"🥶"},
  bangalore:{temp:24,feels_like:26,humidity:60,description:"Pleasant",wind_speed:9,high:27,low:19,emoji:"⛅"},
  bengaluru:{temp:24,feels_like:26,humidity:60,description:"Pleasant",wind_speed:9,high:27,low:19,emoji:"⛅"},
  mumbai:{temp:32,feels_like:36,humidity:78,description:"Humid & warm",wind_speed:18,high:34,low:28,emoji:"🌤️"},
  delhi:{temp:35,feels_like:40,humidity:40,description:"Hot & dry",wind_speed:12,high:38,low:26,emoji:"☀️"},
  chennai:{temp:34,feels_like:38,humidity:75,description:"Hot & humid",wind_speed:12,high:36,low:28,emoji:"🌤️"},
  hyderabad:{temp:32,feels_like:35,humidity:55,description:"Warm & sunny",wind_speed:10,high:34,low:24,emoji:"☀️"},
  kolkata:{temp:33,feels_like:37,humidity:72,description:"Humid & warm",wind_speed:11,high:35,low:27,emoji:"🌤️"},
  ooty:{temp:16,feels_like:13,humidity:75,description:"Cool & misty",wind_speed:8,high:19,low:12,emoji:"🌫️"},
  darjeeling:{temp:12,feels_like:9,humidity:80,description:"Cloudy & cool",wind_speed:11,high:15,low:9,emoji:"⛅"},
  varanasi:{temp:34,feels_like:38,humidity:45,description:"Warm & sunny",wind_speed:7,high:36,low:26,emoji:"☀️"},
  rishikesh:{temp:28,feels_like:31,humidity:55,description:"Warm & clear",wind_speed:10,high:32,low:22,emoji:"🌤️"},
  leh:{temp:2,feels_like:-4,humidity:35,description:"Cold & dry",wind_speed:20,high:10,low:-5,emoji:"❄️"},
  ladakh:{temp:2,feels_like:-4,humidity:35,description:"Cold & dry",wind_speed:20,high:10,low:-5,emoji:"❄️"},
  pune:{temp:28,feels_like:30,humidity:58,description:"Pleasant",wind_speed:9,high:31,low:22,emoji:"⛅"},
  agra:{temp:36,feels_like:40,humidity:35,description:"Hot & dry",wind_speed:8,high:38,low:26,emoji:"☀️"},
};

function getWeatherAlert(w:WeatherInfo,dest:string):string|null{
  if(w.temp>=38)return`🔥 Extreme heat in ${dest} (${w.temp}°C) — carry water & sunscreen!`;
  if(w.temp<=5)return`🧊 Very cold in ${dest} (${w.temp}°C) — pack heavy thermals!`;
  if(w.humidity>85)return`💧 Very humid in ${dest} — light cotton clothes recommended.`;
  if(w.description.toLowerCase().includes("rain"))return`🌧️ Rain expected in ${dest} — pack an umbrella!`;
  return null;
}
async function fetchWeather(city:string):Promise<WeatherInfo>{
  await new Promise(r=>setTimeout(r,900));
  return WEATHER_MOCK[city.toLowerCase().trim()]||{temp:28,feels_like:30,humidity:60,description:"Partly cloudy",wind_speed:10,high:32,low:22,emoji:"⛅"};
}

// ── Build simplified ItineraryDay[] for card display from raw API data ────────
function buildSimplifiedItinerary(raw:any, destination:string, days:number): ItineraryDay[] {
  try {
    const arr = Array.isArray(raw) ? raw
      : Array.isArray(raw?.itinerary) ? raw.itinerary
      : Array.isArray(raw?.days)      ? raw.days
      : null;

    if (arr && arr.length > 0) {
      return arr.map((d:any, i:number) => {
        const acts = Array.isArray(d.activities) ? d.activities : Array.isArray(d.acts) ? d.acts : [];
        return {
          day: `Day ${i+1} — ${destination}`,
          acts: acts.slice(0,3).map((a:any) => ({
            icon:   "📍",
            name:   a.name || a.title || "Activity",
            detail: a.description || a.detail || "",
            time:   a.time || "",
          })),
        };
      });
    }
  } catch {}
  // Fallback placeholder
  return Array.from({length:days},(_,i)=>({
    day:`Day ${i+1} — ${destination}`,
    acts:[
      {icon:"📍",name:`Explore ${destination}`,detail:"Sightseeing & local experience",time:"Morning"},
      {icon:"🍽️",name:"Local Cuisine",detail:"Try authentic local food",time:"Afternoon"},
      {icon:"🌅",name:"Evening Leisure",detail:"Sunset views & relaxation",time:"Evening"},
    ],
  }));
}

export default function AiPlannerScreen() {
  const {preDestination} = useLocalSearchParams<{preDestination?:string;preType?:string}>();
  const [step,setStep]               = useState<Step>("destination");
  const [messages,setMessages]       = useState<Message[]>([{id:"1",role:"ai",text:"Let's build your perfect trip! 🌍\n\nWhere are you travelling to?"}]);
  const [inputText,setInputText]     = useState("");
  const [isLoading,setIsLoading]     = useState(false);
  const [isFetchingWeather,setIsFetchingWeather] = useState(false);
  const [days,setDays]               = useState(7);
  const [prefs,setPrefs]             = useState<any>({});
  const [destinationWeather,setDestinationWeather] = useState<WeatherInfo|null>(null);
  const [selectedInterests,setSelectedInterests]   = useState<string[]>([]);
  const [chatHistory,setChatHistory] = useState<any[]>([]);
  const scrollRef   = useRef<ScrollView>(null);
  const autoStarted = useRef(false);
  const addAITrip   = useTripsStore(s=>s.addAITrip);

  useEffect(()=>{
    if(preDestination&&!autoStarted.current){
      autoStarted.current=true;
      setTimeout(()=>handleDestination(preDestination),400);
    }
  },[preDestination]);

  const addMsg = useCallback((msg:Omit<Message,"id">)=>{
    const m={...msg,id:`${Date.now()}_${Math.random().toString(36).slice(2)}`};
    setMessages(prev=>[...prev,m]);
    setTimeout(()=>scrollRef.current?.scrollToEnd({animated:true}),100);
  },[]);

  const handleNewTrip=()=>{
    Alert.alert("Start New Trip?","This will clear the current plan.",[
      {text:"Cancel",style:"cancel"},
      {text:"Start New",style:"destructive",onPress:()=>{
        autoStarted.current=false;
        setStep("destination");
        setMessages([{id:`${Date.now()}`,role:"ai",text:"Let's build your perfect trip! 🌍\n\nWhere are you travelling to?"}]);
        setInputText("");setDays(7);setPrefs({});
        setDestinationWeather(null);setSelectedInterests([]);
        setChatHistory([]);setIsLoading(false);setIsFetchingWeather(false);
        setTimeout(()=>scrollRef.current?.scrollToEnd({animated:false}),100);
      }},
    ]);
  };

  const handleDestination=async(dest:string)=>{
    if(!dest.trim())return;
    const destination=dest.trim();
    setPrefs((p:any)=>({...p,destination}));
    addMsg({role:"user",text:destination});
    setInputText("");
    setIsFetchingWeather(true);
    addMsg({role:"ai",text:`${destination} — great choice! ✈️\n\nFetching weather...`,type:"weather_loading"});
    const weather=await fetchWeather(destination);
    setIsFetchingWeather(false);
    setDestinationWeather(weather);
    setMessages(prev=>{
      const updated=[...prev];
      updated[updated.length-1]={...updated[updated.length-1],text:`${destination} — great choice! ✈️`,type:"weather_card"};
      return updated;
    });
    setTimeout(()=>{addMsg({role:"ai",text:"Who's travelling with you?",type:"choices",choices:TRAVELERS});setStep("traveler");},600);
  };

  const handleTraveler=(t:string)=>{setPrefs((p:any)=>({...p,travelerType:t}));addMsg({role:"user",text:t});setTimeout(()=>{addMsg({role:"ai",text:"What kind of trip? 🗺️",type:"triptype"});setStep("triptype");},400);};
  const handleTripType=(type:string)=>{setPrefs((p:any)=>({...p,tripType:type}));addMsg({role:"user",text:type});setTimeout(()=>{addMsg({role:"ai",text:"Pick your interests! 🎯",type:"interests"});setStep("interests");},400);};
  const handleInterestsDone=()=>{setPrefs((p:any)=>({...p,interests:selectedInterests}));addMsg({role:"user",text:selectedInterests.length>0?selectedInterests.join(", "):"No specific interests"});setTimeout(()=>{addMsg({role:"ai",text:"What's your budget level? 💰",type:"budget"});setStep("budget");},400);};
  const handleBudget=(b:string)=>{setPrefs((p:any)=>({...p,budget:b}));addMsg({role:"user",text:b});setTimeout(()=>{addMsg({role:"ai",text:"How many days for your trip? 📅",type:"stepper"});setStep("days");},400);};

  // ── GENERATE + SAVE ───────────────────────────────────────────────────────
  const handleGenerate=async()=>{
    addMsg({role:"user",text:`${days} days`});
    addMsg({role:"ai",text:`Here's your ${days}-day ${prefs.destination} plan! 🎉`});
    setStep("generating");setIsLoading(true);
    try {
      // Call your API — this returns the FULL rich itinerary
      const itineraryRaw=await planTrip(prefs.destination,days,prefs.travelerType,prefs.budget);

      // Build SIMPLIFIED version just for card preview in My Trips
      const simplifiedItinerary:ItineraryDay[]=buildSimplifiedItinerary(
        itineraryRaw, prefs.destination, days
      );

      // Build chat history
      const tripChat:ChatMessage[]=messages
        .filter(m=>m.role==="user"||(m.role==="ai"&&!m.type)||(m.role==="ai"&&m.type==="weather_card"))
        .map(m=>({role:m.role as "ai"|"user",text:m.text}));
      tripChat.push({role:"user",text:`${days} days`});

      const emojiMap:Record<string,string>={
        Adventure:"🏕️",Relaxation:"🧘",Culture:"🏛️",
        "Food Tour":"🍜","Road Trip":"🚗",Party:"🎉",
      };

      // ── Save to store with BOTH simplified AND raw itinerary ──
      const storeTrip:AITrip={
        id:          Date.now().toString(),
        title:       `${days}-Day ${prefs.destination}`,
        emoji:       emojiMap[prefs.tripType??""??""]??"✈️",
        days,
        tags:        [prefs.travelerType??"Solo", prefs.budget??"Budget"],
        planned:     new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}),
        color:       "#E84C0D",
        itinerary:   simplifiedItinerary,  // for card preview
        rawItinerary:itineraryRaw,          // ← FULL API response for itinerary-detail screen
        chat:        tripChat,
      };
      addAITrip(storeTrip);

      // Also save to AsyncStorage
      const legacyTrip={
        id:Date.now(),destination:prefs.destination,days,
        travelerType:prefs.travelerType,tripType:prefs.tripType,
        interests:prefs.interests,budget:prefs.budget,
        itinerary:itineraryRaw,createdAt:new Date().toISOString(),
      };
      const existing=await AsyncStorage.getItem("saved_trips");
      const allTrips=existing?JSON.parse(existing):[];
      allTrips.unshift(legacyTrip);
      await AsyncStorage.setItem("saved_trips",JSON.stringify(allTrips));

      setIsLoading(false);setStep("done");
      router.push({pathname:"/screens/itinerary-detail",params:{data:JSON.stringify(itineraryRaw)}});
    } catch(err:any){
      setIsLoading(false);setStep("days");
      Alert.alert("Error",err.message||"Failed. Check your API key.");
    }
  };

  const handleChatSend=async()=>{
    if(!inputText.trim()||isLoading)return;
    const userMsg=inputText.trim();setInputText("");
    addMsg({role:"user",text:userMsg});setIsLoading(true);
    try{
      const newHistory=[...chatHistory,{role:"user",content:userMsg}];
      const reply=await chat(userMsg,newHistory);
      setChatHistory([...newHistory,{role:"assistant",content:reply}]);
      addMsg({role:"ai",text:reply});
    }catch{addMsg({role:"ai",text:"Sorry, something went wrong."});}
    finally{setIsLoading(false);}
  };

  const handleSend=()=>{if(step==="destination")handleDestination(inputText);else handleChatSend();};
  const isLatest=(msg:Message)=>msg.id===messages[messages.length-1]?.id;
  const toggleInterest=(i:string)=>setSelectedInterests(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i]);

  const WeatherCard=({weather,dest}:{weather:WeatherInfo;dest:string})=>{
    const alert=getWeatherAlert(weather,dest);
    return(
      <View style={styles.weatherCard}>
        <View style={styles.weatherCardTop}>
          <View><Text style={styles.weatherCardCity}>{dest}</Text><Text style={styles.weatherCardDesc}>{weather.emoji} {weather.description}</Text></View>
          <Text style={styles.weatherCardTemp}>{weather.temp}°C</Text>
        </View>
        <View style={styles.weatherCardStats}>
          {[["🌡️","Feels",`${weather.feels_like}°C`],["💧","Humidity",`${weather.humidity}%`],["💨","Wind",`${weather.wind_speed}km/h`],["📊","H/L",`${weather.high}°/${weather.low}°`]].map(([icon,label,val],i,arr)=>(
            <React.Fragment key={label}>
              <View style={styles.weatherStat}><Text style={styles.weatherStatIcon}>{icon}</Text><Text style={styles.weatherStatLabel}>{label}</Text><Text style={styles.weatherStatVal}>{val}</Text></View>
              {i<arr.length-1&&<View style={styles.weatherStatDivider}/>}
            </React.Fragment>
          ))}
        </View>
        {alert&&<View style={styles.weatherAlert}><Text style={styles.weatherAlertText}>{alert}</Text></View>}
        <Text style={styles.weatherPackingHint}>💡 We'll use this to personalise your packing list!</Text>
      </View>
    );
  };

  const STEPS_ORDER:Step[]=["destination","traveler","triptype","interests","budget","days"];
  const currentStepIndex=STEPS_ORDER.indexOf(step);

  return(
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}><Ionicons name="map" size={18} color={Colors.white}/></View>
          <View><Text style={styles.headerTitle}>Create New Trip</Text><Text style={styles.headerSub}>{preDestination&&step==="traveler"?`Planning ${preDestination}...`:"Let's build your itinerary"}</Text></View>
        </View>
        <View style={styles.headerRight}>
          {step!=="destination"&&(<TouchableOpacity style={styles.newTripBtn} onPress={handleNewTrip}><Ionicons name="refresh" size={14} color={Colors.primary}/><Text style={styles.newTripBtnText}>New Trip</Text></TouchableOpacity>)}
          <View style={styles.liveChip}><View style={styles.liveDot}/><Text style={styles.liveText}>Live</Text></View>
        </View>
      </View>
      <View style={styles.progressBar}>{STEPS_ORDER.map((s,i)=>(<View key={s} style={[styles.progressDot,currentStepIndex>=i&&styles.progressDotActive]}/>))}</View>
      {currentStepIndex>=0&&step!=="generating"&&step!=="done"&&(
        <View style={styles.stepLabelRow}><Text style={styles.stepLabelText}>Step {currentStepIndex+1} of {STEPS_ORDER.length}{step==="destination"&&" — Enter destination"}{step==="traveler"&&" — Who's coming?"}{step==="triptype"&&" — Trip type"}{step==="interests"&&" — Your interests"}{step==="budget"&&" — Budget"}{step==="days"&&" — Duration"}</Text></View>
      )}
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined}>
        <ScrollView ref={scrollRef} style={styles.messages} contentContainerStyle={{paddingVertical:16}} showsVerticalScrollIndicator={false}>
          {messages.map(msg=>(
            <View key={msg.id} style={msg.role==="user"?styles.userRow:styles.aiRow}>
              {msg.role==="ai"&&(
                <View style={styles.aiBubble}>
                  <Text style={styles.aiBubbleText}>{msg.text}</Text>
                  {msg.type==="weather_loading"&&isFetchingWeather&&(<View style={styles.weatherLoading}><ActivityIndicator size="small" color={Colors.primary}/><Text style={styles.weatherLoadingText}>Fetching live weather...</Text></View>)}
                  {msg.type==="weather_card"&&destinationWeather&&<WeatherCard weather={destinationWeather} dest={prefs.destination}/>}
                  {msg.type==="choices"&&isLatest(msg)&&(<View style={styles.choicesWrap}>{msg.choices?.map(c=><TouchableOpacity key={c} style={styles.choiceChip} onPress={()=>step==="traveler"?handleTraveler(c):null}><Text style={styles.choiceText}>{c}</Text></TouchableOpacity>)}</View>)}
                  {msg.type==="triptype"&&isLatest(msg)&&(<View style={styles.tripTypeGrid}>{TRIP_TYPES.map(t=><TouchableOpacity key={t.label} style={styles.tripTypeCard} onPress={()=>handleTripType(t.label)}><Text style={styles.tripTypeIcon}>{t.icon}</Text><Text style={styles.tripTypeLabel}>{t.label}</Text><Text style={styles.tripTypeDesc}>{t.desc}</Text></TouchableOpacity>)}</View>)}
                  {msg.type==="interests"&&isLatest(msg)&&(<View><View style={styles.interestsWrap}>{INTERESTS.map(interest=><TouchableOpacity key={interest} style={[styles.interestChip,selectedInterests.includes(interest)&&styles.interestChipActive]} onPress={()=>toggleInterest(interest)}><Text style={[styles.interestText,selectedInterests.includes(interest)&&styles.interestTextActive]}>{interest}</Text></TouchableOpacity>)}</View><TouchableOpacity style={styles.doneBtn} onPress={handleInterestsDone}><Text style={styles.doneBtnText}>{selectedInterests.length>0?`Continue with ${selectedInterests.length} interest${selectedInterests.length>1?"s":""} →`:"Skip →"}</Text></TouchableOpacity></View>)}
                  {msg.type==="budget"&&isLatest(msg)&&(<View style={styles.budgetRow}>{BUDGETS.map(b=><TouchableOpacity key={b.label} style={styles.budgetCard} onPress={()=>handleBudget(b.label)}><Text style={styles.budgetIcon}>{b.icon}</Text><Text style={styles.budgetLabel}>{b.label}</Text><Text style={styles.budgetDesc}>{b.desc}</Text></TouchableOpacity>)}</View>)}
                  {msg.type==="stepper"&&isLatest(msg)&&(
                    <View style={{marginTop:12}}>
                      <View style={styles.stepperRow}>
                        <TouchableOpacity style={styles.stepBtn} onPress={()=>setDays(d=>Math.max(1,d-1))}><Ionicons name="remove" size={20} color={Colors.primary}/></TouchableOpacity>
                        <View style={{alignItems:"center"}}><Text style={styles.daysNum}>{days}</Text><Text style={styles.daysLabel}>days</Text></View>
                        <TouchableOpacity style={styles.stepBtn} onPress={()=>setDays(d=>Math.min(30,d+1))}><Ionicons name="add" size={20} color={Colors.primary}/></TouchableOpacity>
                      </View>
                      <View style={styles.summaryBox}>
                        <Text style={styles.summaryTitle}>Trip Summary</Text>
                        <View style={styles.summaryRow}><Text style={styles.summaryItem}>📍 {prefs.destination}</Text><Text style={styles.summaryItem}>👥 {prefs.travelerType}</Text></View>
                        <View style={styles.summaryRow}><Text style={styles.summaryItem}>🗺️ {prefs.tripType}</Text><Text style={styles.summaryItem}>💰 {prefs.budget}</Text></View>
                        {destinationWeather&&<View style={styles.summaryWeather}><Text style={styles.summaryWeatherText}>{destinationWeather.emoji} {prefs.destination} is {destinationWeather.temp}°C — {destinationWeather.description}</Text></View>}
                        {prefs.interests?.length>0&&<Text style={styles.summaryInterests}>🎯 {prefs.interests.slice(0,3).join(", ")}{prefs.interests.length>3?` +${prefs.interests.length-3} more`:""}</Text>}
                      </View>
                      <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate} disabled={isLoading}>
                        {isLoading?<ActivityIndicator color={Colors.white}/>:<Text style={styles.generateBtnText}>✨ Generate My Itinerary</Text>}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
              {msg.role==="user"&&<View style={styles.userBubble}><Text style={styles.userBubbleText}>{msg.text}</Text></View>}
            </View>
          ))}
          {isLoading&&step==="generating"&&(<View style={styles.aiRow}><View style={styles.aiBubble}><View style={{flexDirection:"row",alignItems:"center",gap:10}}><ActivityIndicator color={Colors.primary} size="small"/><Text style={{color:Colors.textSecondary,fontSize:14}}>Building your perfect itinerary...</Text></View></View></View>)}
          {step==="done"&&(<View style={styles.planAnotherWrap}><TouchableOpacity style={styles.planAnotherBtn} onPress={handleNewTrip}><Ionicons name="add-circle-outline" size={20} color={Colors.white}/><Text style={styles.planAnotherBtnText}>Plan Another Trip</Text></TouchableOpacity></View>)}
        </ScrollView>
        <View style={styles.inputWrap}>
          <TextInput style={styles.input} placeholder="Type a message..." placeholderTextColor={Colors.gray} value={inputText} onChangeText={setInputText} onSubmitEditing={handleSend} multiline/>
          <TouchableOpacity style={[styles.sendBtn,(!inputText.trim()||isLoading)&&{opacity:0.4}]} onPress={handleSend} disabled={!inputText.trim()||isLoading}>
            <Ionicons name="send" size={18} color={Colors.white}/>
          </TouchableOpacity>
        </View>
        <Text style={styles.enterHint}>Enter to send</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles=StyleSheet.create({
  container:{flex:1,backgroundColor:Colors.background},
  header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",backgroundColor:Colors.white,paddingHorizontal:16,paddingVertical:14,borderBottomWidth:1,borderBottomColor:Colors.border},
  headerLeft:{flexDirection:"row",alignItems:"center",gap:10},
  headerRight:{flexDirection:"row",alignItems:"center",gap:8},
  headerIcon:{width:36,height:36,borderRadius:10,backgroundColor:Colors.primary,alignItems:"center",justifyContent:"center"},
  headerTitle:{fontSize:15,fontWeight:"700",color:Colors.text},
  headerSub:{fontSize:12,color:Colors.textSecondary},
  newTripBtn:{flexDirection:"row",alignItems:"center",gap:4,borderWidth:1.5,borderColor:Colors.primary,borderRadius:20,paddingHorizontal:10,paddingVertical:5,backgroundColor:"#FFF3F0"},
  newTripBtnText:{color:Colors.primary,fontSize:12,fontWeight:"700"},
  liveChip:{flexDirection:"row",alignItems:"center",gap:5,backgroundColor:"#E8F5E9",paddingHorizontal:10,paddingVertical:4,borderRadius:20},
  liveDot:{width:7,height:7,borderRadius:4,backgroundColor:Colors.success},
  liveText:{fontSize:12,color:Colors.success,fontWeight:"600"},
  progressBar:{flexDirection:"row",gap:6,paddingHorizontal:16,paddingVertical:10,backgroundColor:Colors.white,borderBottomWidth:1,borderBottomColor:Colors.border},
  progressDot:{flex:1,height:4,borderRadius:2,backgroundColor:"#E5E5E5"},
  progressDotActive:{backgroundColor:Colors.primary},
  stepLabelRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:16,paddingVertical:7,backgroundColor:"#FFF8F6",borderBottomWidth:1,borderBottomColor:"#FFE0D6"},
  stepLabelText:{fontSize:12,color:Colors.primary,fontWeight:"600"},
  messages:{flex:1,paddingHorizontal:16},
  aiRow:{alignItems:"flex-start",marginBottom:12},
  userRow:{alignItems:"flex-end",marginBottom:12},
  aiBubble:{backgroundColor:Colors.white,borderRadius:16,borderTopLeftRadius:4,padding:14,maxWidth:"92%"},
  aiBubbleText:{fontSize:14,color:Colors.text,lineHeight:22},
  userBubble:{backgroundColor:Colors.primary,borderRadius:16,borderTopRightRadius:4,paddingHorizontal:14,paddingVertical:10,maxWidth:"75%"},
  userBubbleText:{fontSize:14,color:Colors.white,fontWeight:"500"},
  weatherLoading:{flexDirection:"row",alignItems:"center",gap:8,marginTop:12,padding:12,backgroundColor:"#F7F7F5",borderRadius:10},
  weatherLoadingText:{fontSize:13,color:Colors.textSecondary},
  weatherCard:{backgroundColor:"#1C1C1E",borderRadius:16,padding:16,marginTop:12},
  weatherCardTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14},
  weatherCardCity:{color:"#fff",fontSize:18,fontWeight:"700"},
  weatherCardDesc:{color:"#aaa",fontSize:13,marginTop:3},
  weatherCardTemp:{color:"#fff",fontSize:44,fontWeight:"200"},
  weatherCardStats:{flexDirection:"row",backgroundColor:"#2C2C2E",borderRadius:12,padding:12,marginBottom:10},
  weatherStat:{flex:1,alignItems:"center"},
  weatherStatIcon:{fontSize:14,marginBottom:3},
  weatherStatLabel:{color:"#666",fontSize:10,marginBottom:2},
  weatherStatVal:{color:"#fff",fontSize:12,fontWeight:"600"},
  weatherStatDivider:{width:1,backgroundColor:"#3C3C3E",marginHorizontal:4},
  weatherAlert:{backgroundColor:"#3A2000",borderRadius:10,padding:10,marginBottom:10,borderLeftWidth:3,borderLeftColor:"#FF8C00"},
  weatherAlertText:{color:"#FFB347",fontSize:12,lineHeight:17},
  weatherPackingHint:{color:"#888",fontSize:11,fontStyle:"italic",marginTop:4},
  choicesWrap:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:12},
  choiceChip:{borderWidth:1.5,borderColor:Colors.primary,borderRadius:20,paddingHorizontal:14,paddingVertical:7},
  choiceText:{color:Colors.primary,fontWeight:"600",fontSize:13},
  tripTypeGrid:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:12},
  tripTypeCard:{width:"47%",borderWidth:1,borderColor:Colors.border,borderRadius:12,padding:12,alignItems:"center"},
  tripTypeIcon:{fontSize:24,marginBottom:4},
  tripTypeLabel:{fontSize:13,fontWeight:"700",color:Colors.text},
  tripTypeDesc:{fontSize:11,color:Colors.textSecondary,textAlign:"center",marginTop:2},
  interestsWrap:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:12},
  interestChip:{borderWidth:1,borderColor:Colors.border,borderRadius:20,paddingHorizontal:12,paddingVertical:6},
  interestChipActive:{backgroundColor:Colors.primary,borderColor:Colors.primary},
  interestText:{fontSize:12,color:Colors.text,fontWeight:"500"},
  interestTextActive:{color:Colors.white},
  doneBtn:{backgroundColor:Colors.primary,borderRadius:12,paddingVertical:12,alignItems:"center",marginTop:12},
  doneBtnText:{color:Colors.white,fontWeight:"700",fontSize:14},
budgetRow:{flexDirection:"row",gap:10,marginTop:12,paddingHorizontal:2},
budgetCard:{flex:1,borderWidth:1.5,borderColor:Colors.border,borderRadius:14,paddingVertical:16,paddingHorizontal:8,alignItems:"center",backgroundColor:"#FAFAFA"},
budgetIcon:{fontSize:28,marginBottom:8},
budgetLabel:{fontSize:13,fontWeight:"800",color:Colors.text,textAlign:"center"},
budgetDesc:{fontSize:11,color:Colors.textSecondary,marginTop:4,textAlign:"center",lineHeight:16},
  stepperRow:{flexDirection:"row",alignItems:"center",gap:20,marginBottom:14},
  stepBtn:{width:36,height:36,borderRadius:18,borderWidth:1.5,borderColor:Colors.primary,alignItems:"center",justifyContent:"center"},
  daysNum:{fontSize:32,fontWeight:"800",color:Colors.primary},
  daysLabel:{fontSize:12,color:Colors.textSecondary},
  summaryBox:{backgroundColor:"#F7F7F5",borderRadius:12,padding:14,marginBottom:14},
  summaryTitle:{fontSize:13,fontWeight:"700",color:Colors.text,marginBottom:8},
  summaryRow:{flexDirection:"row",gap:16,marginBottom:4},
  summaryItem:{fontSize:12,color:Colors.textSecondary},
  summaryWeather:{backgroundColor:"#1C1C1E",borderRadius:8,paddingHorizontal:10,paddingVertical:6,marginTop:6},
  summaryWeatherText:{color:"#ccc",fontSize:12},
  summaryInterests:{fontSize:12,color:Colors.textSecondary,marginTop:4},
  generateBtn:{backgroundColor:Colors.primary,borderRadius:12,paddingVertical:14,alignItems:"center"},
  generateBtnText:{color:Colors.white,fontWeight:"700",fontSize:15},
  planAnotherWrap:{alignItems:"center",paddingVertical:20},
  planAnotherBtn:{flexDirection:"row",alignItems:"center",gap:8,backgroundColor:Colors.primary,borderRadius:24,paddingHorizontal:24,paddingVertical:14},
  planAnotherBtnText:{color:Colors.white,fontWeight:"700",fontSize:15},
  inputWrap:{flexDirection:"row",alignItems:"flex-end",gap:10,paddingHorizontal:16,paddingVertical:12,backgroundColor:Colors.white,borderTopWidth:1,borderTopColor:Colors.border},
  input:{flex:1,backgroundColor:Colors.background,borderRadius:22,paddingHorizontal:16,paddingVertical:10,fontSize:14,color:Colors.text,maxHeight:100},
  sendBtn:{width:42,height:42,borderRadius:21,backgroundColor:Colors.primary,alignItems:"center",justifyContent:"center"},
  enterHint:{textAlign:"center",fontSize:11,color:Colors.gray,paddingBottom:8,backgroundColor:Colors.white},
});
