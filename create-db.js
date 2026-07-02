const fs = require("fs");
const path = require("path");
try { require("better-sqlite3"); } catch { require("child_process").execSync("npm install better-sqlite3 --legacy-peer-deps", { stdio:"inherit" }); }
const Database = require("better-sqlite3");
let raw;
try { raw = JSON.parse(fs.readFileSync(path.join(__dirname, "storage-data.json"), "utf8")); console.log("Loaded storage-data.json"); }
catch { console.log("ERROR: No storage-data.json found."); process.exit(0); }
const db = new Database("travel-app.db");
db.exec("DROP TABLE IF EXISTS ai_trips; CREATE TABLE ai_trips (id TEXT PRIMARY KEY, destination TEXT, days INTEGER, traveler_type TEXT, trip_type TEXT, budget TEXT, created_at TEXT, interests TEXT);");
const insertTrip = db.prepare("INSERT OR REPLACE INTO ai_trips (id, destination, days, traveler_type, trip_type, budget, created_at, interests) VALUES (@id, @destination, @days, @traveler_type, @trip_type, @budget, @created_at, @interests)");
const savedTrips = raw["saved_trips"] ?? [];
savedTrips.forEach(t => insertTrip.run({ id: String(t.id ?? ""), destination: t.destination ?? "", days: t.days ?? 0, traveler_type: t.travelerType ?? "", trip_type: t.tripType ?? "", budget: t.budget ?? "", created_at: t.createdAt ?? "", interests: (t.interests ?? []).join(", ") }));
console.log("ai_trips: " + savedTrips.length + " rows");
db.exec("DROP TABLE IF EXISTS activities; CREATE TABLE activities (id INTEGER PRIMARY KEY AUTOINCREMENT, trip_id TEXT, destination TEXT, day INTEGER, name TEXT, description TEXT, time TEXT, duration TEXT, cost TEXT);");
const insertActivity = db.prepare("INSERT INTO activities (trip_id, destination, day, name, description, time, duration, cost) VALUES (@trip_id, @destination, @day, @name, @description, @time, @duration, @cost)");
savedTrips.forEach(t => { (t.itinerary?.itinerary ?? []).forEach(d => { (d.activities ?? []).forEach(a => insertActivity.run({ trip_id: String(t.id), destination: t.destination ?? "", day: d.day ?? 0, name: a.name ?? "", description: a.description ?? "", time: a.time ?? "", duration: a.duration ?? "", cost: a.cost ?? "" })); }); });
console.log("activities: " + db.prepare("SELECT COUNT(*) as c FROM activities").get().c + " rows");
db.exec("DROP TABLE IF EXISTS bookings; CREATE TABLE bookings (id TEXT PRIMARY KEY, category TEXT, route TEXT, carrier TEXT, status TEXT, date TEXT, pnr TEXT, price TEXT, email TEXT, phone TEXT);");
const insertBooking = db.prepare("INSERT OR REPLACE INTO bookings (id, category, route, carrier, status, date, pnr, price, email, phone) VALUES (@id, @category, @route, @carrier, @status, @date, @pnr, @price, @email, @phone)");
db.exec("DROP TABLE IF EXISTS passengers; CREATE TABLE passengers (id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id TEXT, name TEXT, gender TEXT, age TEXT);");
const insertPassenger = db.prepare("INSERT INTO passengers (booking_id, name, gender, age) VALUES (@booking_id, @name, @gender, @age)");
const storeState = raw["ai-travel-trips-store"]?.state ?? {};
let tb = 0;
(storeState.bookingCategories ?? []).forEach(cat => { (cat.bookings ?? []).forEach(b => { insertBooking.run({ id: b.id ?? "", category: cat.key ?? "", route: b.route ?? "", carrier: b.carrier ?? "", status: b.status ?? "", date: b.date ?? "", pnr: b.pnr ?? "", price: b.price ?? "", email: b.contact?.email ?? "", phone: b.contact?.phone ?? "" }); tb++; (b.passengers ?? []).forEach(p => insertPassenger.run({ booking_id: b.id, name: p.name ?? "", gender: p.gender ?? "", age: p.age ?? "" })); }); });
console.log("bookings: " + tb + " rows");
db.exec("DROP TABLE IF EXISTS user_profile; CREATE TABLE user_profile (name TEXT, city TEXT, joined_at TEXT);");
const profile = raw["user_profile"];
if (profile) { db.prepare("INSERT INTO user_profile (name, city, joined_at) VALUES (?, ?, ?)").run(profile.name ?? "", profile.city ?? "", profile.joinedAt ?? ""); console.log("user_profile: 1 row"); }
db.close();
console.log("Done! Open travel-app.db in DB Browser for SQLite");
