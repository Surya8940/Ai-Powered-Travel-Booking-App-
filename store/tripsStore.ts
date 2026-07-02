import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { saveBookingToFirebase, updateBookingStatusInFirebase, saveAITripToFirebase, deleteAITripFromFirebase } from "../services/firebaseService";

export type BookingStatus = "upcoming" | "completed" | "cancelled";

export interface Activity {
  icon: string;
  name: string;
  detail: string;
  time: string;
}
export interface ItineraryDay {
  day: string;
  acts: Activity[];
}
export interface ChatMessage {
  role: "ai" | "user";
  text: string;
}
export interface AITrip {
  id: string;
  title: string;
  emoji: string;
  days: number;
  tags: string[];
  planned: string;
  color: string;
  itinerary: ItineraryDay[];
  rawItinerary: any;
  chat: ChatMessage[];
}
export interface Booking {
  id: string;
  route: string;
  carrier: string;
  status: BookingStatus;
  date: string;
  time: string;
  pnr: string;
  price: string;
  seat: string;
  actions: [string, string];
  passengers?: Array<{name:string;gender:string;age:string}>;
  contact?: {email:string;phone:string};
  idProof?: {type:string;number:string};
}
export interface BookingCategory {
  key: string;
  label: string;
  emoji: string;
  color: string;
  bg: string;
  lastTrip: string;
  bookings: Booking[];
}

interface TripsStore {
  aiTrips: AITrip[];
  bookingCategories: BookingCategory[];
  addAITrip: (trip: AITrip) => void;
  deleteAITrip: (id: string) => void;
  addBooking: (categoryKey: string, booking: Booking) => void;
  updateBookingStatus: (categoryKey: string, bookingId: string, status: BookingStatus) => void;
  clearAll: () => void;
  // ✅ Wipes all local trip/booking data — call on logout AND login
  clearTrips: () => void;
  // ✅ Load from Firestore — REPLACES local data for the current user, does not merge
  setBookingsFromFirebase: (bookings: any[]) => void;
  setAITripsFromFirebase: (trips: any[]) => void;
}

const INITIAL_CATEGORIES: BookingCategory[] = [
  { key:"flights", label:"Flights", emoji:"✈️", color:"#3F51B5", bg:"#EEF0FF", lastTrip:"", bookings:[] },
  { key:"trains",  label:"Trains",  emoji:"🚂", color:"#7B1FA2", bg:"#F3E5F5", lastTrip:"", bookings:[] },
  { key:"buses",   label:"Buses",   emoji:"🚌", color:"#E65100", bg:"#FFF8E1", lastTrip:"", bookings:[] },
  { key:"cabs",    label:"Cabs",    emoji:"🚗", color:"#2E7D32", bg:"#E8F5E9", lastTrip:"", bookings:[] },
  { key:"hotels",  label:"Hotels",  emoji:"🛏️", color:"#C2185B", bg:"#FCE4EC", lastTrip:"", bookings:[] },
];

export const useTripsStore = create<TripsStore>()(
  persist(
    (set) => ({
      aiTrips: [],
      bookingCategories: INITIAL_CATEGORIES,

      addAITrip: (trip) => {
        saveAITripToFirebase(trip);
        set((state) => ({ aiTrips: [trip, ...state.aiTrips] }));
      },

      deleteAITrip: (id) => {
        deleteAITripFromFirebase(id);
        set((state) => ({ aiTrips: state.aiTrips.filter((t) => t.id !== id) }));
      },

      addBooking: (categoryKey, booking) => {
        saveBookingToFirebase(categoryKey, booking);
        set((state) => ({
          bookingCategories: state.bookingCategories.map((cat) =>
            cat.key === categoryKey
              ? {
                  ...cat,
                  lastTrip: booking.route + " · " + booking.date,
                  bookings: [booking, ...cat.bookings],
                }
              : cat
          ),
        }));
      },

      updateBookingStatus: (categoryKey, bookingId, status) => {
        updateBookingStatusInFirebase(bookingId, status);
        set((state) => ({
          bookingCategories: state.bookingCategories.map((cat) =>
            cat.key === categoryKey
              ? {
                  ...cat,
                  bookings: cat.bookings.map((b) =>
                    b.id === bookingId ? { ...b, status } : b
                  ),
                }
              : cat
          ),
        }));
      },

      clearAll: () =>
        set({ aiTrips: [], bookingCategories: INITIAL_CATEGORIES }),

      // ✅ Resets store to a clean slate. Call this on logout, and defensively
      // again right before/after login, so one user's data can never bleed
      // into another user's session on a shared device.
      clearTrips: () =>
        set({
          aiTrips: [],
          bookingCategories: INITIAL_CATEGORIES.map((cat) => ({ ...cat, bookings: [] })),
        }),

      // ✅ Load bookings from Firestore and REPLACE local data per category.
      // Firestore (scoped to the logged-in user's UID) is the source of
      // truth here — merging with whatever was already in local storage is
      // what caused bookings to leak between users on the same device.
      setBookingsFromFirebase: (bookings: any[]) => {
        set((state) => ({
          bookingCategories: state.bookingCategories.map((cat) => {
            const firebaseBookings = bookings.filter(
              (b) => b.category === cat.key
            );

            return {
              ...cat,
              bookings: firebaseBookings,
              lastTrip: firebaseBookings[0]
                ? firebaseBookings[0].route + " · " + firebaseBookings[0].date
                : "",
            };
          }),
        }));
      },

      // ✅ Load AI trips from Firestore and REPLACE local data (same reasoning
      // as setBookingsFromFirebase above).
      setAITripsFromFirebase: (trips: any[]) => {
        set(() => ({
          aiTrips: trips.map((t) => ({
            id:           t.id,
            title:        t.title,
            emoji:        t.emoji ?? "🗺️",
            days:         t.days ?? 3,
            tags:         t.tags ?? [],
            planned:      t.planned ?? "",
            color:        t.color ?? "#E84C0D",
            itinerary:    t.itinerary ?? [],
            rawItinerary: t.rawItinerary ?? null,
            chat:         t.chat ?? [],
          })),
        }));
      },
    }),
    {
      name: "ai-travel-trips-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        aiTrips:           state.aiTrips,
        bookingCategories: state.bookingCategories,
      }),
    }
  )
);