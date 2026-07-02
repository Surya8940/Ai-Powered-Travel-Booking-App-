from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel
from typing import List, Optional
import os
import json
import re

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")
if not api_key:
    raise RuntimeError("GROQ_API_KEY not set in .env")

client = Groq(api_key=api_key)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = []


@app.get("/")
def home():
    return {"message": "AI Travel Backend Running!"}


@app.get("/plan-trip")
async def plan_trip(
    destination: str,
    days: int = 3,
    traveler: str = "Solo",
    budget: str = "Moderate",
):
    try:
        prompt = f"""You are a travel planner. Create a {days}-day itinerary for {destination} for a {traveler} traveler with a {budget} budget.

Return ONLY valid JSON (no markdown, no backticks, no explanation). Use this exact structure:
{{
  "destination": "{destination}",
  "days": {days},
  "traveler": "{traveler}",
  "budget": "{budget}",
  "hotels": [
    {{"name": "Hotel Name", "pricePerNight": 3000, "amenities": ["WiFi", "Pool", "Breakfast"]}},
    {{"name": "Hotel Name", "pricePerNight": 2000, "amenities": ["WiFi", "Breakfast"]}},
    {{"name": "Hotel Name", "pricePerNight": 1500, "amenities": ["WiFi"]}}
  ],
  "itinerary": [
    {{
      "day": 1,
      "activities": [
        {{"name": "Place", "description": "Brief description", "time": "9:00 AM", "duration": "2 hrs", "cost": "₹100", "mapQuery": "Place, {destination}"}},
        {{"name": "Place", "description": "Brief description", "time": "2:00 PM", "duration": "2 hrs", "cost": "₹50", "mapQuery": "Place, {destination}"}}
      ]
    }}
  ],
  "tips": ["Tip 1", "Tip 2", "Tip 3"]
}}

Rules:
- EXACTLY {days} day objects in itinerary array
- EXACTLY 3 activities per day (keep it short)
- Very short descriptions (max 10 words)
- Return ONLY JSON, nothing else"""

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            max_tokens=8000,
        )

        raw = response.choices[0].message.content.strip()
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
        raw = raw.strip()

        data = json.loads(raw)
        return data

    except json.JSONDecodeError as e:
        print(f"❌ JSON parse error: {e}")
        raise HTTPException(status_code=500, detail=f"AI returned invalid JSON: {str(e)}")
    except Exception as e:
        print(f"❌ ERROR in plan_trip: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/chat")
async def chat_endpoint(req: ChatRequest):
    try:
        history_text = ""
        for h in req.history:
            role = "User" if h["role"] == "user" else "Assistant"
            history_text += f"{role}: {h['content']}\n"

        prompt = f"""You are a helpful AI travel assistant.
Chat history:
{history_text}
User: {req.message}
Give a helpful, concise travel advice response."""

        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
        )
        return {"reply": response.choices[0].message.content}
    except Exception as e:
        print(f"❌ ERROR in chat: {e}")
        raise HTTPException(status_code=500, detail=str(e))