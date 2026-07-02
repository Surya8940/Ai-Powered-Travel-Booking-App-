import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, Animated
} from 'react-native';

type FlightStatus = 'On Time' | 'Boarding' | 'Delayed' | 'Departed' | 'Landed';

type Flight = {
  id: string;
  flightNo: string;
  airline: string;
  from: string;
  fromCode: string;
  to: string;
  toCode: string;
  departure: string;
  arrival: string;
  status: FlightStatus;
  gate: string;
  terminal: string;
  progress: number;
  delay?: number;
};

const STATUS_COLOR: Record<FlightStatus, string> = {
  'On Time': '#1D9E75',
  'Boarding': '#185FA5',
  'Delayed': '#E84C0D',
  'Departed': '#534AB7',
  'Landed': '#3B6D11',
};

const MOCK_FLIGHTS: Flight[] = [
  {
    id: '1', flightNo: '6E-204', airline: 'IndiGo',
    from: 'Bengaluru', fromCode: 'BLR', to: 'Delhi', toCode: 'DEL',
    departure: '09:15', arrival: '11:50', status: 'Boarding',
    gate: 'B7', terminal: 'T2', progress: 0,
  },
  {
    id: '2', flightNo: 'AI-506', airline: 'Air India',
    from: 'Delhi', fromCode: 'DEL', to: 'Mumbai', toCode: 'BOM',
    departure: '13:30', arrival: '15:45', status: 'On Time',
    gate: 'A3', terminal: 'T3', progress: 0,
  },
  {
    id: '3', flightNo: 'SG-312', airline: 'SpiceJet',
    from: 'Mumbai', fromCode: 'BOM', to: 'Goa', toCode: 'GOI',
    departure: '16:00', arrival: '17:10', status: 'Delayed',
    gate: 'C12', terminal: 'T1', progress: 0, delay: 40,
  },
];

function FlightProgressBar({ progress, status }: { progress: number; status: FlightStatus }) {
  return (
    <View style={styles.progressSection}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, {
          width: `${progress}%` as any,
          backgroundColor: STATUS_COLOR[status]
        }]} />
        {progress > 0 && progress < 100 && (
          <Text style={[styles.planeEmoji, { left: `${progress}%` as any }]}>✈</Text>
        )}
      </View>
    </View>
  );
}

function FlightCard({ flight }: { flight: Flight }) {
  const [prog, setProg] = useState(flight.progress);
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    if (flight.status === 'Boarding') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    }
    // Simulate flight progress if departed
    if (flight.status === 'Departed') {
      const interval = setInterval(() => {
        setProg(p => Math.min(p + 1, 95));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, []);

  return (
    <View style={styles.flightCard}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.flightNo}>{flight.flightNo}</Text>
          <Text style={styles.airline}>{flight.airline}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[flight.status] + '20' }]}>
          {flight.status === 'Boarding' && (
            <Animated.View style={[styles.statusDot, {
              backgroundColor: STATUS_COLOR[flight.status],
              transform: [{ scale: pulseAnim }]
            }]} />
          )}
          <Text style={[styles.statusText, { color: STATUS_COLOR[flight.status] }]}>
            {flight.status}
          </Text>
        </View>
      </View>

      {/* Route */}
      <View style={styles.routeRow}>
        <View style={styles.cityBlock}>
          <Text style={styles.cityCode}>{flight.fromCode}</Text>
          <Text style={styles.cityName}>{flight.from}</Text>
          <Text style={styles.time}>{flight.departure}</Text>
        </View>
        <View style={styles.routeMiddle}>
          <Text style={styles.routeLine}>— — — ✈ — — —</Text>
          <Text style={styles.duration}>2h 35m</Text>
        </View>
        <View style={[styles.cityBlock, { alignItems: 'flex-end' }]}>
          <Text style={styles.cityCode}>{flight.toCode}</Text>
          <Text style={styles.cityName}>{flight.to}</Text>
          <Text style={styles.time}>{flight.arrival}</Text>
        </View>
      </View>

      <FlightProgressBar progress={prog} status={flight.status} />

      {/* Details */}
      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Terminal</Text>
          <Text style={styles.detailVal}>{flight.terminal}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Gate</Text>
          <Text style={[styles.detailVal, { color: STATUS_COLOR[flight.status] }]}>{flight.gate}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>ETA</Text>
          <Text style={styles.detailVal}>{flight.arrival}</Text>
        </View>
        {flight.delay && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Delay</Text>
            <Text style={[styles.detailVal, { color: '#E84C0D' }]}>+{flight.delay}m</Text>
          </View>
        )}
      </View>

      {flight.status === 'Delayed' && flight.delay && (
        <View style={styles.alertBanner}>
          <Text style={styles.alertText}>
            ⚠️ Delayed by {flight.delay} min · New departure: {
              (() => {
                const [h, m] = flight.departure.split(':').map(Number);
                const total = h * 60 + m + flight.delay;
                return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
              })()
            }
          </Text>
        </View>
      )}
    </View>
  );
}

export default function FlightTracker() {
  const [searchCode, setSearchCode] = useState('');
  const [tracked, setTracked] = useState<string[]>(['1']);

  const displayFlights = MOCK_FLIGHTS.filter(f =>
    tracked.includes(f.id) || searchCode === ''
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Live Flight Tracker</Text>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statVal}>3</Text>
            <Text style={styles.statLbl}>Tracked</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: '#E84C0D' }]}>1</Text>
            <Text style={styles.statLbl}>Delayed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: '#185FA5' }]}>1</Text>
            <Text style={styles.statLbl}>Boarding</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: '#1D9E75' }]}>1</Text>
            <Text style={styles.statLbl}>On Time</Text>
          </View>
        </View>

        {/* Flight Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Flights</Text>
          {MOCK_FLIGHTS.map(f => <FlightCard key={f.id} flight={f} />)}
        </View>

        {/* Add Flight */}
        <View style={styles.addCard}>
          <Text style={styles.addTitle}>Track another flight</Text>
          <Text style={styles.addSub}>Enter flight number to track it live</Text>
          <View style={styles.addRow}>
            <Text style={styles.addPlaceholder}>e.g. 6E-204, AI-101...</Text>
            <TouchableOpacity style={styles.addBtn}>
              <Text style={styles.addBtnText}>Track</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F5' },
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#1C1C1E' },
  livePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#EAF3DE', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#1D9E75' },
  liveText: { color: '#3B6D11', fontSize: 12, fontWeight: '700' },
  statsRow: {
    flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8,
  },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12,
    padding: 12, alignItems: 'center',
  },
  statVal: { fontSize: 20, fontWeight: '700', color: '#1C1C1E' },
  statLbl: { fontSize: 10, color: '#888', marginTop: 2 },
  section: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginBottom: 10 },
  flightCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 16,
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  flightNo: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  airline: { fontSize: 12, color: '#888', marginTop: 2 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  routeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  cityBlock: { alignItems: 'flex-start' },
  cityCode: { fontSize: 24, fontWeight: '800', color: '#1C1C1E' },
  cityName: { fontSize: 11, color: '#888', marginTop: 1 },
  time: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginTop: 4 },
  routeMiddle: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  routeLine: { fontSize: 11, color: '#CCC', letterSpacing: -1 },
  duration: { fontSize: 10, color: '#aaa', marginTop: 4 },
  progressSection: { marginBottom: 16 },
  progressTrack: {
    height: 4, backgroundColor: '#F0F0F0', borderRadius: 2,
    position: 'relative', overflow: 'visible',
  },
  progressFill: { height: 4, borderRadius: 2 },
  planeEmoji: {
    position: 'absolute', top: -8, fontSize: 14, marginLeft: -8,
  },
  detailsRow: { flexDirection: 'row', borderTopWidth: 0.5, borderTopColor: '#F0F0F0', paddingTop: 12 },
  detailItem: { flex: 1, alignItems: 'center' },
  detailLabel: { fontSize: 10, color: '#aaa', fontWeight: '500' },
  detailVal: { fontSize: 14, fontWeight: '700', color: '#1C1C1E', marginTop: 3 },
  alertBanner: {
    backgroundColor: '#FAECE7', borderRadius: 8, padding: 10, marginTop: 10,
  },
  alertText: { fontSize: 12, color: '#993C1D', fontWeight: '500' },
  addCard: {
    backgroundColor: '#1C1C1E', margin: 16, borderRadius: 20, padding: 20,
  },
  addTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  addSub: { color: '#888', fontSize: 12, marginBottom: 14 },
  addRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2C2C2E', borderRadius: 12, padding: 12,
  },
  addPlaceholder: { flex: 1, color: '#666', fontSize: 13 },
  addBtn: { backgroundColor: '#E84C0D', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
