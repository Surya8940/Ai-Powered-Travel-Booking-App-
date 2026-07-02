import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, ActivityIndicator
} from 'react-native';
// ✅ Correct - goes up to root, then into services/
import { generatePackingList, getWeather, weatherEmoji, generateWeatherAlert, PackingCategory } from '../../services/weather';
const DESTINATIONS = [
  { name: 'Goa', type: 'beach' as const, emoji: '🏖️' },
  { name: 'Manali', type: 'mountain' as const, emoji: '⛰️' },
  { name: 'Jaipur', type: 'heritage' as const, emoji: '🏰' },
  { name: 'Bengaluru', type: 'city' as const, emoji: '🌆' },
  { name: 'Kerala', type: 'beach' as const, emoji: '🌴' },
  { name: 'Shimla', type: 'mountain' as const, emoji: '❄️' },
];

const MOCK_WEATHER: Record<string, any> = {
  Goa: { temp: 33, feels_like: 38, humidity: 82, description: 'clear sky', city: 'Goa', country: 'IN', wind_speed: 14, forecast: [
    { date: 'Day 1', high: 34, low: 28, description: 'clear', rain_chance: 10 },
    { date: 'Day 2', high: 33, low: 27, description: 'cloudy', rain_chance: 30 },
    { date: 'Day 3', high: 30, low: 26, description: 'rain', rain_chance: 75 },
  ]},
  Manali: { temp: 4, feels_like: -2, humidity: 65, description: 'light snow', city: 'Manali', country: 'IN', wind_speed: 22, forecast: [
    { date: 'Day 1', high: 5, low: -3, description: 'snow', rain_chance: 60 },
    { date: 'Day 2', high: 7, low: 0, description: 'cloudy', rain_chance: 20 },
    { date: 'Day 3', high: 3, low: -5, description: 'clear', rain_chance: 5 },
  ]},
  Jaipur: { temp: 38, feels_like: 42, humidity: 30, description: 'sunny', city: 'Jaipur', country: 'IN', wind_speed: 8, forecast: [
    { date: 'Day 1', high: 40, low: 28, description: 'clear', rain_chance: 5 },
    { date: 'Day 2', high: 38, low: 27, description: 'sunny', rain_chance: 5 },
    { date: 'Day 3', high: 39, low: 29, description: 'clear', rain_chance: 10 },
  ]},
};

export default function PackingList() {
  const [selectedDest, setSelectedDest] = useState<typeof DESTINATIONS[0] | null>(null);
  const [days, setDays] = useState(5);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<PackingCategory[]>([]);
  const [weather, setWeather] = useState<any>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [expandedCat, setExpandedCat] = useState<string | null>('Essentials');

  const generateList = async (dest: typeof DESTINATIONS[0]) => {
    setSelectedDest(dest);
    setLoading(true);

    // Use mock data (replace with real API: await getWeather(dest.name))
    await new Promise(r => setTimeout(r, 1200));
    const w = MOCK_WEATHER[dest.name] || MOCK_WEATHER['Goa'];
    const cats = generatePackingList(w, dest.type, days);
    const alertMsg = generateWeatherAlert(w, dest.name);

    setWeather(w);
    setCategories(cats);
    setAlert(alertMsg);
    setLoading(false);
  };

  const toggleItem = (catTitle: string, itemIdx: number) => {
    setCategories(prev => prev.map(cat =>
      cat.title === catTitle
        ? { ...cat, items: cat.items.map((item, i) => i === itemIdx ? { ...item, packed: !item.packed } : item) }
        : cat
    ));
  };

  const totalItems = categories.reduce((s, c) => s + c.items.length, 0);
  const packedItems = categories.reduce((s, c) => s + c.items.filter(i => i.packed).length, 0);
  const packPercent = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.headerTitle}>Smart Packing AI</Text>
          <Text style={styles.headerSub}>Get a personalized list based on weather & destination</Text>
        </View>

        {/* Destination Picker */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Where are you going?</Text>
          <View style={styles.destGrid}>
            {DESTINATIONS.map(dest => (
              <TouchableOpacity
                key={dest.name}
                style={[styles.destCard, selectedDest?.name === dest.name && styles.destCardActive]}
                onPress={() => generateList(dest)}
              >
                <Text style={styles.destEmoji}>{dest.emoji}</Text>
                <Text style={[styles.destName, selectedDest?.name === dest.name && styles.destNameActive]}>
                  {dest.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Days selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Duration</Text>
          <View style={styles.daysRow}>
            {[3, 5, 7, 10, 14].map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.dayChip, days === d && styles.dayChipActive]}
                onPress={() => setDays(d)}
              >
                <Text style={[styles.dayText, days === d && styles.dayTextActive]}>{d}d</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Loading */}
        {loading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator color="#E84C0D" size="large" />
            <Text style={styles.loadingText}>Checking weather & building your list...</Text>
          </View>
        )}

        {/* Weather Card */}
        {!loading && weather && selectedDest && (
          <View style={styles.weatherCard}>
            <View style={styles.weatherTop}>
              <View>
                <Text style={styles.weatherCity}>{selectedDest.name}</Text>
                <Text style={styles.weatherDesc}>{weatherEmoji(weather.description)} {weather.description}</Text>
              </View>
              <Text style={styles.weatherTemp}>{weather.temp}°C</Text>
            </View>
            <View style={styles.weatherStats}>
              <Text style={styles.weatherStat}>💧 {weather.humidity}%</Text>
              <Text style={styles.weatherStat}>💨 {weather.wind_speed} km/h</Text>
              <Text style={styles.weatherStat}>🌡️ Feels {weather.feels_like}°C</Text>
            </View>
            {/* Forecast */}
            <View style={styles.forecastRow}>
              {weather.forecast.slice(0, 3).map((d: any, i: number) => (
                <View key={i} style={styles.forecastDay}>
                  <Text style={styles.forecastDate}>{d.date}</Text>
                  <Text style={styles.forecastHigh}>{d.high}°</Text>
                  <Text style={styles.forecastLow}>{d.low}°</Text>
                  {d.rain_chance > 40 && (
                    <Text style={styles.forecastRain}>🌧 {d.rain_chance}%</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Weather Alert */}
        {!loading && alert && (
          <View style={styles.alertBanner}>
            <Text style={styles.alertText}>{alert}</Text>
          </View>
        )}

        {/* Packing Progress */}
        {!loading && categories.length > 0 && (
          <View style={styles.section}>
            <View style={styles.progressHeader}>
              <Text style={styles.sectionTitle}>Packing List</Text>
              <Text style={styles.progressCount}>{packedItems}/{totalItems} packed</Text>
            </View>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${packPercent}%` as any }]} />
            </View>
            {packPercent === 100 && (
              <Text style={styles.allPackedText}>🎉 All packed! Have a great trip!</Text>
            )}
          </View>
        )}

        {/* Packing Categories */}
        {!loading && categories.map(cat => (
          <View key={cat.title} style={styles.catSection}>
            <TouchableOpacity
              style={styles.catHeader}
              onPress={() => setExpandedCat(expandedCat === cat.title ? null : cat.title)}
            >
              <Text style={styles.catHeaderIcon}>{cat.icon}</Text>
              <Text style={styles.catHeaderTitle}>{cat.title}</Text>
              <Text style={styles.catHeaderCount}>
                {cat.items.filter(i => i.packed).length}/{cat.items.length}
              </Text>
              <Text style={styles.catChevron}>{expandedCat === cat.title ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {expandedCat === cat.title && (
              <View style={styles.itemsList}>
                {cat.items.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.itemRow}
                    onPress={() => toggleItem(cat.title, idx)}
                  >
                    <View style={[styles.checkbox, item.packed && styles.checkboxChecked]}>
                      {item.packed && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={[styles.itemName, item.packed && styles.itemNamePacked]}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F5' },
  container: { flex: 1 },
  header: { padding: 20, paddingTop: 24 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#1C1C1E' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 4 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1C1C1E', marginBottom: 10 },
  destGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  destCard: {
    width: '30%', backgroundColor: '#fff', borderRadius: 14,
    padding: 12, alignItems: 'center', borderWidth: 1.5, borderColor: '#E5E5E5',
  },
  destCardActive: { borderColor: '#E84C0D', backgroundColor: '#FAECE7' },
  destEmoji: { fontSize: 24, marginBottom: 4 },
  destName: { fontSize: 12, fontWeight: '600', color: '#555' },
  destNameActive: { color: '#E84C0D' },
  daysRow: { flexDirection: 'row', gap: 10 },
  dayChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E5E5',
  },
  dayChipActive: { backgroundColor: '#E84C0D', borderColor: '#E84C0D' },
  dayText: { fontSize: 13, fontWeight: '600', color: '#888' },
  dayTextActive: { color: '#fff' },
  loadingBox: { alignItems: 'center', padding: 40 },
  loadingText: { color: '#888', marginTop: 12, fontSize: 13 },
  weatherCard: {
    backgroundColor: '#1C1C1E', margin: 16, borderRadius: 20, padding: 18,
  },
  weatherTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  weatherCity: { color: '#fff', fontSize: 20, fontWeight: '700' },
  weatherDesc: { color: '#aaa', fontSize: 13, marginTop: 3 },
  weatherTemp: { color: '#fff', fontSize: 40, fontWeight: '300' },
  weatherStats: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  weatherStat: { color: '#888', fontSize: 12 },
  forecastRow: { flexDirection: 'row', gap: 8 },
  forecastDay: {
    flex: 1, backgroundColor: '#2C2C2E', borderRadius: 10, padding: 10, alignItems: 'center',
  },
  forecastDate: { color: '#888', fontSize: 10, marginBottom: 4 },
  forecastHigh: { color: '#fff', fontSize: 14, fontWeight: '700' },
  forecastLow: { color: '#666', fontSize: 12 },
  forecastRain: { color: '#185FA5', fontSize: 10, marginTop: 4 },
  alertBanner: {
    backgroundColor: '#FAEEDA', marginHorizontal: 16, borderRadius: 12,
    padding: 14, marginBottom: 16,
  },
  alertText: { color: '#854F0B', fontSize: 13, fontWeight: '500', lineHeight: 18 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressCount: { fontSize: 13, color: '#888', fontWeight: '500' },
  progressBarBg: { height: 6, backgroundColor: '#E5E5E5', borderRadius: 3, marginTop: 8 },
  progressBarFill: { height: 6, backgroundColor: '#E84C0D', borderRadius: 3 },
  allPackedText: { color: '#1D9E75', fontSize: 13, fontWeight: '600', marginTop: 8, textAlign: 'center' },
  catSection: { marginHorizontal: 16, marginBottom: 8, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  catHeader: {
    flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10,
  },
  catHeaderIcon: { fontSize: 18 },
  catHeaderTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: '#1C1C1E' },
  catHeaderCount: { fontSize: 12, color: '#888', fontWeight: '500' },
  catChevron: { fontSize: 10, color: '#aaa', marginLeft: 8 },
  itemsList: { borderTopWidth: 0.5, borderTopColor: '#F0F0F0', paddingBottom: 8 },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14,
    paddingVertical: 10, gap: 12, borderBottomWidth: 0.5, borderBottomColor: '#F5F5F5',
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5,
    borderColor: '#DCDCDC', alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#E84C0D', borderColor: '#E84C0D' },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
  itemName: { fontSize: 14, color: '#1C1C1E', flex: 1 },
  itemNamePacked: { color: '#aaa', textDecorationLine: 'line-through' },
});
