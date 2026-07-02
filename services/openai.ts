const BASE_URL = "http://192.168.1.4:8000";

export const generateItinerary = async (prefs: any) => {
  const url = `${BASE_URL}/plan-trip?destination=${encodeURIComponent(prefs.destination)}&days=${prefs.days}&traveler=${encodeURIComponent(prefs.travelerType || "Solo")}&budget=${encodeURIComponent(prefs.budget || "Moderate")}`;
  
  console.log("Calling:", url); // debug log
  
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }
  
  const data = await response.json();
  console.log("Response:", JSON.stringify(data)); // debug log
  
  return {
    title: `${prefs.days}-Day ${prefs.destination} Trip`,
    destination: data.destination,
    days: data.days,
    overview: data.itinerary,
    itinerary: data.itinerary,
    traveler: prefs.travelerType,
    budget: prefs.budget,
    dailyPlans: [],
  };
};

export const chatWithAI = async (message: string, history: any[]) => {
  const response = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history })
  });
  
  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.reply;
};