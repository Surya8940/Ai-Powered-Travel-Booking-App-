import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Alert, StatusBar, SafeAreaView
} from 'react-native';

const CATEGORIES = [
  { id: 'hotels', label: 'Hotels', icon: '🏨', color: '#E84C0D' },
  { id: 'food', label: 'Food', icon: '🍽️', color: '#1D9E75' },
  { id: 'transport', label: 'Transport', icon: '🚗', color: '#185FA5' },
  { id: 'activities', label: 'Activities', icon: '🎯', color: '#854F0B' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️', color: '#993356' },
  { id: 'misc', label: 'Misc', icon: '💡', color: '#534AB7' },
];

type Expense = {
  id: string;
  category: string;
  amount: number;
  note: string;
  date: string;
};

export default function BudgetTracker() {
  const [totalBudget] = useState(15000);
  const [expenses, setExpenses] = useState<Expense[]>([
    { id: '1', category: 'hotels', amount: 4200, note: 'Hotel Comfort Inn', date: 'Day 1' },
    { id: '2', category: 'food', amount: 800, note: 'Lunch + Dinner', date: 'Day 1' },
    { id: '3', category: 'transport', amount: 350, note: 'Airport cab', date: 'Day 1' },
  ]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('food');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remaining = totalBudget - totalSpent;
  const spentPercent = Math.min((totalSpent / totalBudget) * 100, 100);

  const getCategorySpend = (catId: string) =>
    expenses.filter(e => e.category === catId).reduce((s, e) => s + e.amount, 0);

  const addExpense = () => {
    if (!amount || isNaN(Number(amount))) {
      Alert.alert('Enter a valid amount');
      return;
    }
    const newExpense: Expense = {
      id: Date.now().toString(),
      category: selectedCategory,
      amount: Number(amount),
      note: note || 'No note',
      date: `Day ${Math.floor(Math.random() * 5) + 1}`,
    };
    setExpenses([newExpense, ...expenses]);
    setAmount('');
    setNote('');
    setModalVisible(false);
  };

  const getBarColor = (percent: number) => {
    if (percent >= 90) return '#E84C0D';
    if (percent >= 60) return '#EF9F27';
    return '#1D9E75';
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.tripLabel}>Goa Trip Budget</Text>
          <Text style={styles.headerTitle}>₹{totalSpent.toLocaleString()}</Text>
          <Text style={styles.headerSub}>of ₹{totalBudget.toLocaleString()} total budget</Text>

          {/* Main Progress Bar */}
          <View style={styles.mainBarBg}>
            <View style={[styles.mainBarFill, {
              width: `${spentPercent}%` as any,
              backgroundColor: getBarColor(spentPercent)
            }]} />
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>₹{totalSpent.toLocaleString()}</Text>
              <Text style={styles.summaryLbl}>Spent</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: remaining < 0 ? '#E84C0D' : '#1D9E75' }]}>
                ₹{Math.abs(remaining).toLocaleString()}
              </Text>
              <Text style={styles.summaryLbl}>{remaining < 0 ? 'Over budget' : 'Remaining'}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{Math.round(spentPercent)}%</Text>
              <Text style={styles.summaryLbl}>Used</Text>
            </View>
          </View>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>By Category</Text>
          {CATEGORIES.map(cat => {
            const spent = getCategorySpend(cat.id);
            const catBudget = Math.round(totalBudget / CATEGORIES.length);
            const pct = Math.min((spent / catBudget) * 100, 100);
            return (
              <View key={cat.id} style={styles.catRow}>
                <Text style={styles.catIcon}>{cat.icon}</Text>
                <View style={styles.catInfo}>
                  <View style={styles.catLabelRow}>
                    <Text style={styles.catLabel}>{cat.label}</Text>
                    <Text style={styles.catAmount}>₹{spent.toLocaleString()}</Text>
                  </View>
                  <View style={styles.barBg}>
                    <View style={[styles.barFill, {
                      width: `${pct}%` as any,
                      backgroundColor: cat.color
                    }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Recent Expenses */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Expenses</Text>
          {expenses.map(exp => {
            const cat = CATEGORIES.find(c => c.id === exp.category);
            return (
              <View key={exp.id} style={styles.expenseRow}>
                <View style={[styles.expIcon, { backgroundColor: cat?.color + '20' }]}>
                  <Text style={{ fontSize: 16 }}>{cat?.icon}</Text>
                </View>
                <View style={styles.expInfo}>
                  <Text style={styles.expNote}>{exp.note}</Text>
                  <Text style={styles.expDate}>{exp.date} · {cat?.label}</Text>
                </View>
                <Text style={[styles.expAmount, { color: cat?.color }]}>
                  -₹{exp.amount.toLocaleString()}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Add Expense Button */}
      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+ Add Expense</Text>
      </TouchableOpacity>

      {/* Add Expense Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Expense</Text>

            <Text style={styles.modalLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[styles.catChip, selectedCategory === cat.id && {
                    backgroundColor: cat.color,
                    borderColor: cat.color
                  }]}
                >
                  <Text style={{ fontSize: 14 }}>{cat.icon}</Text>
                  <Text style={[styles.chipLabel, selectedCategory === cat.id && { color: '#fff' }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="0"
              value={amount}
              onChangeText={setAmount}
              placeholderTextColor="#aaa"
            />

            <Text style={styles.modalLabel}>Note</Text>
            <TextInput
              style={styles.input}
              placeholder="What did you spend on?"
              value={note}
              onChangeText={setNote}
              placeholderTextColor="#aaa"
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addBtn} onPress={addExpense}>
                <Text style={styles.addText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F7F5' },
  container: { flex: 1 },
  header: {
    backgroundColor: '#1C1C1E',
    padding: 24,
    paddingTop: 32,
    margin: 16,
    borderRadius: 20,
  },
  tripLabel: { color: '#888', fontSize: 12, marginBottom: 6, fontWeight: '500' },
  headerTitle: { color: '#fff', fontSize: 36, fontWeight: '700' },
  headerSub: { color: '#888', fontSize: 13, marginTop: 2, marginBottom: 16 },
  mainBarBg: { height: 6, backgroundColor: '#333', borderRadius: 3, marginBottom: 16 },
  mainBarFill: { height: 6, borderRadius: 3 },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { color: '#fff', fontSize: 15, fontWeight: '600' },
  summaryLbl: { color: '#666', fontSize: 11, marginTop: 2 },
  summaryDivider: { width: 1, height: 30, backgroundColor: '#333' },
  section: { paddingHorizontal: 16, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginBottom: 12, marginTop: 8 },
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  catIcon: { fontSize: 20, width: 36 },
  catInfo: { flex: 1 },
  catLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  catLabel: { fontSize: 13, color: '#333', fontWeight: '500' },
  catAmount: { fontSize: 13, color: '#333', fontWeight: '600' },
  barBg: { height: 5, backgroundColor: '#E5E5E5', borderRadius: 3 },
  barFill: { height: 5, borderRadius: 3 },
  expenseRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 8 },
  expIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  expInfo: { flex: 1 },
  expNote: { fontSize: 14, fontWeight: '500', color: '#1C1C1E' },
  expDate: { fontSize: 12, color: '#888', marginTop: 2 },
  expAmount: { fontSize: 14, fontWeight: '700' },
  fab: {
    position: 'absolute', bottom: 24, left: 24, right: 24,
    backgroundColor: '#E84C0D', padding: 16, borderRadius: 14, alignItems: 'center',
  },
  fabText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 20, color: '#1C1C1E' },
  modalLabel: { fontSize: 13, color: '#888', marginBottom: 8, fontWeight: '500' },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: '#E5E5E5', marginRight: 8, backgroundColor: '#fff',
  },
  chipLabel: { fontSize: 12, color: '#333', fontWeight: '500' },
  input: {
    borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 10,
    padding: 12, fontSize: 15, marginBottom: 16, color: '#1C1C1E',
  },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E5E5E5', alignItems: 'center' },
  cancelText: { color: '#888', fontWeight: '600' },
  addBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#E84C0D', alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '700' },
});
