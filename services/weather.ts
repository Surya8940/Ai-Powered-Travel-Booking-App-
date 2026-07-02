// services/weather.ts
// Integrates OpenWeatherMap API for weather-based smart features

const WEATHER_API_KEY = process.env.EXPO_PUBLIC_WEATHER_API_KEY || 'YOUR_KEY_HERE';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

export type WeatherData = {
  temp: number;
  feels_like: number;
  humidity: number;
  description: string;
  icon: string;
  city: string;
  country: string;
  wind_speed: number;
  forecast: DayForecast[];
};

export type DayForecast = {
  date: string;
  high: number;
  low: number;
  description: string;
  icon: string;
  rain_chance: number;
};

// Get current weather for a city
export async function getWeather(city: string): Promise<WeatherData | null> {
  try {
    const res = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric`
    );
    if (!res.ok) return null;
    const data = await res.json();

    // Get 5-day forecast
    const forecastRes = await fetch(
      `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric`
    );
    const forecastData = await forecastRes.json();

    // Group forecast by day (take midday reading)
    const days: DayForecast[] = [];
    const seen = new Set<string>();
    for (const item of forecastData.list) {
      const date = item.dt_txt.split(' ')[0];
      if (!seen.has(date) && days.length < 5) {
        seen.add(date);
        days.push({
          date,
          high: Math.round(item.main.temp_max),
          low: Math.round(item.main.temp_min),
          description: item.weather[0].description,
          icon: item.weather[0].icon,
          rain_chance: Math.round((item.pop || 0) * 100),
        });
      }
    }

    return {
      temp: Math.round(data.main.temp),
      feels_like: Math.round(data.main.feels_like),
      humidity: data.main.humidity,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      city: data.name,
      country: data.sys.country,
      wind_speed: Math.round(data.wind.speed * 3.6), // m/s to km/h
      forecast: days,
    };
  } catch (err) {
    console.error('Weather fetch error:', err);
    return null;
  }
}

// Generate smart packing list based on weather + destination type
export function generatePackingList(
  weather: WeatherData,
  destinationType: 'beach' | 'mountain' | 'city' | 'heritage',
  days: number
): PackingCategory[] {
  const temp = weather.temp;
  const humid = weather.humidity;
  const isRainy = weather.forecast.some(d => d.rain_chance > 50);
  const isCold = temp < 15;
  const isHot = temp > 30;
  const isBeach = destinationType === 'beach';
  const isMountain = destinationType === 'mountain';

  const essentials: string[] = [
    'ID / Aadhaar card',
    'Phone charger',
    'Power bank (20000mAh)',
    'Earphones',
    `Clothes for ${days} days`,
    'Undergarments',
    'Socks',
    'Comfortable walking shoes',
  ];

  const clothing: string[] = [];
  if (isCold || isMountain) {
    clothing.push('Heavy jacket / puffer', 'Thermal innerwear', 'Woollen socks', 'Gloves', 'Muffler/scarf');
  }
  if (isHot) {
    clothing.push('Light cotton clothes', 'Shorts', 'Sleeveless tops', 'Breathable fabrics');
  }
  if (isBeach) {
    clothing.push('Swimwear / trunks', 'Flip flops', 'Sarong / beach wrap', 'Light shorts');
  }

  const toiletries: string[] = [
    'Toothbrush & toothpaste',
    'Shampoo & conditioner',
    'Face wash',
    'Deodorant',
    'Moisturiser',
  ];
  if (isHot || isBeach) toiletries.push('Sunscreen SPF 50+', 'After-sun lotion');
  if (isHot) toiletries.push('Talc powder', 'Cooling face spray');
  if (isCold) toiletries.push('Lip balm', 'Thick moisturiser / cold cream');

  const health: string[] = [
    'Personal medications',
    'Paracetamol / pain reliever',
    'Band-aids & antiseptic',
    'Antacid / digestion tablets',
  ];
  if (isRainy) health.push('Anti-allergy tablets', 'Mosquito repellent');
  if (isMountain) health.push('Altitude sickness pills', 'Warm medicated balm');

  const activity: string[] = [];
  if (isBeach) activity.push('Waterproof bag', 'Goggles / snorkel', 'Beach mat', 'Reusable water bottle');
  if (isMountain) activity.push('Trekking poles', 'Waterproof hiking boots', 'Headlamp', 'First aid kit');
  if (destinationType === 'heritage') activity.push('Comfortable walking shoes', 'Travel guidebook', 'Sunhat');

  const weather_specific: string[] = [];
  if (isRainy) weather_specific.push('Compact umbrella', 'Waterproof bag cover', 'Quick-dry towel', 'Waterproof jacket');

  return [
    { title: 'Essentials', icon: '⭐', items: essentials.map(i => ({ name: i, packed: false })) },
    { title: 'Clothing', icon: '👕', items: clothing.map(i => ({ name: i, packed: false })) },
    { title: 'Toiletries', icon: '🧴', items: toiletries.map(i => ({ name: i, packed: false })) },
    { title: 'Health', icon: '💊', items: health.map(i => ({ name: i, packed: false })) },
    { title: 'Activities', icon: '🎯', items: activity.map(i => ({ name: i, packed: false })) },
    ...(weather_specific.length > 0 ? [{
      title: 'Weather Gear', icon: '🌦️',
      items: weather_specific.map(i => ({ name: i, packed: false }))
    }] : []),
  ].filter(c => c.items.length > 0);
}

export type PackingItem = { name: string; packed: boolean };
export type PackingCategory = { title: string; icon: string; items: PackingItem[] };

// Get weather emoji for display
export function weatherEmoji(description: string): string {
  const d = description.toLowerCase();
  if (d.includes('clear')) return '☀️';
  if (d.includes('cloud')) return '⛅';
  if (d.includes('rain') || d.includes('drizzle')) return '🌧️';
  if (d.includes('thunder')) return '⛈️';
  if (d.includes('snow')) return '❄️';
  if (d.includes('mist') || d.includes('fog') || d.includes('haze')) return '🌫️';
  return '🌤️';
}

// Generate smart travel alert message
export function generateWeatherAlert(weather: WeatherData, destination: string): string | null {
  const temp = weather.temp;
  const highRain = weather.forecast.find(d => d.rain_chance > 70);

  if (temp < 5) return `🧊 It's very cold in ${destination} (${temp}°C). Pack heavy thermals and a puffer jacket!`;
  if (temp > 38) return `🔥 Extreme heat in ${destination} (${temp}°C). Stay hydrated and use SPF 50+ sunscreen.`;
  if (highRain) return `🌧️ Heavy rain expected on ${highRain.date} in ${destination}. Pack a waterproof jacket!`;
  if (weather.humidity > 85) return `💧 Very humid in ${destination} (${weather.humidity}%). Light cotton clothes recommended.`;
  return null;
}