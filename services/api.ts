import { Platform } from "react-native";

const BASE_URL = "https://appraisal-spouse-undergo.ngrok-free.dev";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TripPlan {
  destination: string;
  days: number;
  traveler: string;
  budget: string;
  itinerary: string;
}

export interface ChatMessage {
  role: string;
  content: string;
}

// ─── planTrip ─────────────────────────────────────────────────────────────────

export const planTrip = async (
  destination: string,
  days: number = 3,
  traveler: string = "Solo",
  budget: string = "Moderate"
): Promise<TripPlan> => {
  const url = `${BASE_URL}/plan-trip?destination=${encodeURIComponent(
    destination
  )}&days=${days}&traveler=${encodeURIComponent(
    traveler
  )}&budget=${encodeURIComponent(budget)}`;

  console.log("planTrip URL:", url);

  const response = await fetch(url, { method: "GET" });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Server error ${response.status}: ${text}`);
  }

  return response.json();
};

// ─── chat ─────────────────────────────────────────────────────────────────────

export const chat = async (
  message: string,
  history: ChatMessage[] = []
): Promise<string> => {
  const response = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Server error ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.reply ?? data;
};