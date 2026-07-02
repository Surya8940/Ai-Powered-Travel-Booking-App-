import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, Animated
} from 'react-native';

type Badge = {
  id: string;
  icon: string;
  title: string;
  desc: string;
  xp: number;
  unlocked: boolean;
  category: string;
};

const BADGES: Badge[] = [
  { id: '1', icon: '🌊', title: 'Beach Lover', desc: 'Visit 3 coastal destinations', xp: 200, unlocked: true, category: 'Explorer' },
  { id: '2', icon: '⛰️', title: 'Hill Climber', desc: 'Book a mountain destination', xp: 150, unlocked: true, category: 'Explorer' },
  { id: '3', icon: '✈️', title: 'First Flight', desc: 'Book your first flight', xp: 100, unlocked: true, category: 'Booking' },
  { id: '4', icon: '🏨', title: 'Luxury Stay', desc: 'Book a 5-star hotel', xp: 300, unlocked: false, category: 'Booking' },
  { id: '5', icon: '🌙', title: 'Night Owl', desc: 'Book a late-night train', xp: 120, unlocked: false, category: 'Explorer' },
  { id: '6', icon: '👫', title: 'Couple Goals', desc: 'Plan 3 couple trips', xp: 250, unlocked: false, category: 'Social' },
  { id: '7', icon: '💰', title: 'Budget Pro', desc: 'Stay under budget 5 trips', xp: 200, unlocked: false, category: 'Smart' },
  { id: '8', icon: '🗺️', title: 'Explorer', desc: 'Visit 5 different states', xp: 400, unlocked: false, category: 'Explorer' },
  { id: '9', icon: '⚡', title: 'Speed Booker', desc: 'Book within 1 hour of search', xp: 150, unlocked: true, category: 'Booking' },
  { id: '10', icon: '🔥', title: '7-Day Streak', desc: 'Check in 7 days in a row', xp: 350, unlocked: false, category: 'Streak' },
];

const STREAK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ACTIVE_STREAK = [true, true, true, true, false, false, false];

const LEVEL_THRESHOLDS = [0, 500, 1200, 2000, 3500, 5000];
const LEVEL_NAMES = ['Newbie', 'Wanderer', 'Explorer', 'Adventurer', 'Nomad', 'Legend'];

export default function Achievements() {
  const [activeTab, setActiveTab] = useState<'badges' | 'streak' | 'leaderboard'>('badges');
  const [filter, setFilter] = useState('All');

  const totalXP = BADGES.filter(b => b.unlocked).reduce((s, b) => s + b.xp, 0);
  const level = LEVEL_THRESHOLDS.findIndex((t, i) =>
    totalXP >= t && (i === LEVEL_THRESHOLDS.length - 1 || totalXP < LEVEL_THRESHOLDS[i + 1])
  );
  const nextXP = LEVEL_THRESHOLDS[level + 1] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  const prevXP = LEVEL_THRESHOLDS[level];
  const levelProgress = Math.round(((totalXP - prevXP) / (nextXP - prevXP)) * 100);

  const filters = ['All', 'Explorer', 'Booking', 'Smart', 'Streak'];
  const filteredBadges = filter === 'All' ? BADGES : BADGES.filter(b => b.category === filter);

  const LEADERBOARD = [
    { rank: 1, name: 'Rahul M.', xp: 4800, trips: 12 },
    { rank: 2, name: 'Priya K.', xp: 3950, trips: 9 },
    { rank: 3, name: 'You', xp: totalXP, trips: 5, isYou: true },
    { rank: 4, name: 'Arun S.', xp: 980, trips: 3 },
    { rank: 5, name: 'Meera R.', xp: 720, trips: 2 },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

        {/* XP Card */}
        <View style={styles.xpCard}>
          <View style={styles.xpTop}>
            <View>
              <Text style={styles.levelBadge}>Level {level} · {LEVEL_NAMES[level]}</Text>
              <Text style={styles.xpTitle}>{totalXP} XP</Text>
              <Text style={styles.xpSub}>{nextXP - totalXP} XP to Level {level + 1}</Text>
            </View>
            <View style={styles.levelCircle}>
              <Text style={styles.levelNum}>{level}</Text>
            </View>
          </View>
          <View style={styles.xpBarBg}>
            <View style={[styles.xpBarFill, { width: `${levelProgress}%` as any }]} />
          </View>
          <View style={styles.xpMeta}>
            <Text style={styles.xpMetaText}>{BADGES.filter(b => b.unlocked).length}/{BADGES.length} badges</Text>
            <Text style={styles.xpMetaText}>{levelProgress}% to next level</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['badges', 'streak', 'leaderboard'] as const).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Badges Tab */}
        {activeTab === 'badges' && (
          <View style={styles.section}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {filters.map(f => (
                <TouchableOpacity
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.filterChip, filter === f && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.badgeGrid}>
              {filteredBadges.map(badge => (
                <View key={badge.id} style={[styles.badgeCard, !badge.unlocked && styles.badgeLocked]}>
                  <Text style={[styles.badgeIcon, !badge.unlocked && { opacity: 0.3 }]}>{badge.icon}</Text>
                  {badge.unlocked && (
                    <View style={styles.unlockedDot} />
                  )}
                  <Text style={[styles.badgeTitle, !badge.unlocked && styles.lockedText]}>{badge.title}</Text>
                  <Text style={[styles.badgeDesc, !badge.unlocked && styles.lockedText]} numberOfLines={2}>{badge.desc}</Text>
                  <View style={[styles.xpPill, !badge.unlocked && styles.xpPillLocked]}>
                    <Text style={[styles.xpPillText, !badge.unlocked && styles.lockedText]}>+{badge.xp} XP</Text>
                  </View>
                  {!badge.unlocked && (
                    <Text style={styles.lockIcon}>🔒</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Streak Tab */}
        {activeTab === 'streak' && (
          <View style={styles.section}>
            <View style={styles.streakCard}>
              <Text style={styles.streakTitle}>🔥 4-Day Streak!</Text>
              <Text style={styles.streakSub}>Keep it going — check in tomorrow</Text>
              <View style={styles.streakDays}>
                {STREAK_DAYS.map((day, i) => (
                  <View key={day} style={styles.streakDayCol}>
                    <View style={[styles.streakCircle, ACTIVE_STREAK[i] && styles.streakCircleActive]}>
                      <Text style={[styles.streakDayIcon, !ACTIVE_STREAK[i] && { opacity: 0.3 }]}>
                        {ACTIVE_STREAK[i] ? '✓' : '·'}
                      </Text>
                    </View>
                    <Text style={[styles.streakDay, ACTIVE_STREAK[i] && styles.streakDayActive]}>{day}</Text>
                  </View>
                ))}
              </View>
            </View>

            <Text style={styles.sectionTitle}>Streak Rewards</Text>
            {[
              { days: 3, reward: '5% off next booking', done: true },
              { days: 7, reward: 'Free cab upgrade', done: false },
              { days: 14, reward: '₹500 travel credit', done: false },
              { days: 30, reward: 'VIP Traveller badge', done: false },
            ].map(r => (
              <View key={r.days} style={[styles.rewardRow, r.done && styles.rewardDone]}>
                <View style={[styles.rewardBadge, r.done && styles.rewardBadgeDone]}>
                  <Text style={[styles.rewardDays, r.done && { color: '#fff' }]}>{r.days}d</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardText}>{r.reward}</Text>
                  {r.done && <Text style={styles.rewardClaimed}>Claimed ✓</Text>}
                </View>
                {!r.done && <Text style={styles.rewardLock}>🔒</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Top Travellers This Month</Text>
            {LEADERBOARD.map(user => (
              <View key={user.rank} style={[styles.lbRow, user.isYou && styles.lbRowYou]}>
                <Text style={styles.lbRank}>
                  {user.rank === 1 ? '🥇' : user.rank === 2 ? '🥈' : user.rank === 3 ? '🥉' : `#${user.rank}`}
                </Text>
                <View style={[styles.lbAvatar, user.isYou && styles.lbAvatarYou]}>
                  <Text style={styles.lbAvatarText}>{user.name[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lbName, user.isYou && styles.lbNameYou]}>
                    {user.name}{user.isYou ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.lbMeta}>{user.trips} trips</Text>
                </View>
                <Text style={[styles.lbXP, user.isYou && styles.lbNameYou]}>{user.xp} XP</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F5' },
  container: { flex: 1 },
  xpCard: {
    backgroundColor: '#1C1C1E', margin: 16, borderRadius: 20, padding: 20,
  },
  xpTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  levelBadge: { color: '#E84C0D', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  xpTitle: { color: '#fff', fontSize: 32, fontWeight: '700' },
  xpSub: { color: '#888', fontSize: 12, marginTop: 2 },
  levelCircle: {
    width: 56, height: 56, borderRadius: 28,
    borderWidth: 2, borderColor: '#E84C0D',
    alignItems: 'center', justifyContent: 'center',
  },
  levelNum: { color: '#E84C0D', fontSize: 24, fontWeight: '700' },
  xpBarBg: { height: 6, backgroundColor: '#333', borderRadius: 3, marginBottom: 10 },
  xpBarFill: { height: 6, backgroundColor: '#E84C0D', borderRadius: 3 },
  xpMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  xpMetaText: { color: '#666', fontSize: 11 },
  tabs: {
    flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#E5E5E5',
    borderRadius: 12, padding: 4, marginBottom: 8,
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 13, color: '#888', fontWeight: '500' },
  tabTextActive: { color: '#1C1C1E', fontWeight: '700' },
  section: { paddingHorizontal: 16, paddingTop: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1, borderColor: '#E5E5E5', marginRight: 8,
    backgroundColor: '#fff',
  },
  filterChipActive: { backgroundColor: '#E84C0D', borderColor: '#E84C0D' },
  filterText: { fontSize: 12, color: '#888', fontWeight: '500' },
  filterTextActive: { color: '#fff' },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeCard: {
    width: '47%', backgroundColor: '#fff', borderRadius: 16,
    padding: 14, alignItems: 'center', position: 'relative',
  },
  badgeLocked: { backgroundColor: '#F0F0F0' },
  badgeIcon: { fontSize: 32, marginBottom: 8 },
  unlockedDot: {
    position: 'absolute', top: 10, right: 10,
    width: 8, height: 8, borderRadius: 4, backgroundColor: '#1D9E75',
  },
  badgeTitle: { fontSize: 13, fontWeight: '700', color: '#1C1C1E', textAlign: 'center', marginBottom: 4 },
  badgeDesc: { fontSize: 10, color: '#888', textAlign: 'center', marginBottom: 8, lineHeight: 14 },
  lockedText: { color: '#bbb' },
  xpPill: { backgroundColor: '#FAECE7', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  xpPillLocked: { backgroundColor: '#E5E5E5' },
  xpPillText: { fontSize: 11, color: '#E84C0D', fontWeight: '700' },
  lockIcon: { position: 'absolute', top: 8, right: 8, fontSize: 12 },
  streakCard: {
    backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20, marginBottom: 20,
  },
  streakTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
  streakSub: { color: '#888', fontSize: 13, marginBottom: 20 },
  streakDays: { flexDirection: 'row', justifyContent: 'space-between' },
  streakDayCol: { alignItems: 'center', gap: 6 },
  streakCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#333', alignItems: 'center', justifyContent: 'center',
  },
  streakCircleActive: { backgroundColor: '#E84C0D' },
  streakDayIcon: { color: '#fff', fontSize: 14, fontWeight: '700' },
  streakDay: { color: '#666', fontSize: 10 },
  streakDayActive: { color: '#E84C0D', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginBottom: 12 },
  rewardRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    padding: 14, borderRadius: 14, marginBottom: 8, gap: 12,
  },
  rewardDone: { backgroundColor: '#EAF3DE' },
  rewardBadge: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: '#E5E5E5', alignItems: 'center', justifyContent: 'center',
  },
  rewardBadgeDone: { backgroundColor: '#1D9E75' },
  rewardDays: { fontSize: 13, fontWeight: '700', color: '#888' },
  rewardText: { fontSize: 14, fontWeight: '500', color: '#1C1C1E' },
  rewardClaimed: { fontSize: 11, color: '#1D9E75', marginTop: 2, fontWeight: '600' },
  rewardLock: { fontSize: 14 },
  lbRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    padding: 14, borderRadius: 14, marginBottom: 8, gap: 12,
  },
  lbRowYou: { backgroundColor: '#FAECE7', borderWidth: 1.5, borderColor: '#E84C0D' },
  lbRank: { fontSize: 20, width: 32, textAlign: 'center' },
  lbAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#E5E5E5', alignItems: 'center', justifyContent: 'center',
  },
  lbAvatarYou: { backgroundColor: '#E84C0D' },
  lbAvatarText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  lbName: { fontSize: 14, fontWeight: '600', color: '#1C1C1E' },
  lbNameYou: { color: '#E84C0D' },
  lbMeta: { fontSize: 11, color: '#888', marginTop: 2 },
  lbXP: { fontSize: 13, fontWeight: '700', color: '#1C1C1E' },
});
