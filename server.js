const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const APP_PASSWORD = process.env.APP_PASSWORD || "thamesclub1869";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

app.use(express.json({ limit: "20mb" }));
app.use(cookieParser());

// Auth
function requireAuth(req, res, next) {
  if (req.cookies?.tc_auth === APP_PASSWORD) return next();
  if (req.path === "/api/login") return next();
  if (!req.path.startsWith("/api/")) return next();
  return res.status(401).json({ error: "Not authenticated" });
}
app.use(requireAuth);

app.post("/api/login", (req, res) => {
  if (req.body.password === APP_PASSWORD) {
    res.cookie("tc_auth", APP_PASSWORD, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    return res.json({ ok: true });
  }
  return res.status(401).json({ error: "Incorrect password" });
});

app.get("/api/auth-check", (req, res) => {
  if (req.cookies?.tc_auth === APP_PASSWORD) return res.json({ authenticated: true });
  return res.status(401).json({ authenticated: false });
});

// Claude API — extraction only
app.post("/api/extract", async (req, res) => {
  if (!ANTHROPIC_API_KEY) return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });
  try {
    const { imageData } = req.body;
    const mediaType = imageData.startsWith("data:image/png") ? "image/png" : "image/jpeg";
    const b64 = imageData.includes(",") ? imageData.split(",")[1] : imageData;

    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 8000,
        system: EXTRACTION_PROMPT,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: b64 } },
            { type: "text", text: "Extract all events from this communications plan. Return ONLY the complete JSON object." }
          ]
        }]
      }),
    });

    const data = await resp.json();
    if (data.error) return res.status(400).json({ error: data.error.message });
    const text = (data.content || []).map(c => c.text || "").join("");
    res.json({ text });
  } catch (err) {
    console.error("Extract error:", err);
    res.status(500).json({ error: err.message });
  }
});

const EXTRACTION_PROMPT = `You are a precise data extraction assistant for the Thames Club, Connecticut's oldest private social club (est. 1869, 290 State Street, New London).

Extract ALL events from this communications plan image into a complete JSON object with this exact structure:

{
  "plan_metadata": {
    "title": "exact title from document",
    "as_of": "YYYY-MM-DD",
    "refresh_cycle": "text from document"
  },
  "communications_framework": {
    "initial_announcement": "timing rule from document",
    "final_announcement": "timing rule from document",
    "member_cutoff": "cutoff rule",
    "caterer_cutoff": "cutoff rule",
    "purpose": "purpose text"
  },
  "recurring": [
    {
      "name": "Men's League",
      "days": "Tuesdays & Wednesdays",
      "time": "5:30 PM",
      "description": "Teams compete weekly with handicap scoring. Spring season standings updated after each meeting."
    },
    {
      "name": "Mixed Doubles League",
      "days": "Thursdays",
      "time": "5:30 PM",
      "description": "Pairs compete in a relaxed but competitive format. New bowlers welcome."
    }
  ],
  "greeting": "Dear Members, [warm opening referencing the season and upcoming events]",
  "closing": "We look forward to seeing you at the club. [warm closing]",
  "events": [
    {
      "name": "exact event name from document",
      "date": "YYYY-MM-DD",
      "endDate": "YYYY-MM-DD or null if single day",
      "dayOfWeek": "day as stated in document",
      "time": "time as written",
      "place": "venue or null",
      "price": "price or null",
      "type": "event|social|meeting",
      "month": 4,
      "description": "brief factual description",
      "blurb": "1-2 sentences in elegant club voice for newsletter/blast",
      "announcement_date": "YYYY-MM-DD from E-Mail Announcement column",
      "announcement_note": "any note like 'announce sign up' or null",
      "reminder_date": "YYYY-MM-DD from E-Mail Reminder column or null",
      "reminder_note": "any note like 'final call w/ attendee list' or null",
      "flyerTagline": "max 8 words, elegant",
      "flyerCTA": "call to action line"
    }
  ]
}

CRITICAL RULES:
- Copy names, dates, times, prices, and places EXACTLY as written
- Use ISO dates (YYYY-MM-DD) — the year is 2026
- Verify day-of-week matches the date
- Include the announcement and reminder dates from the rightmost columns
- The recurring bowling leagues are NOT listed as calendar events
- Respond ONLY with the JSON object. No markdown, no backticks, no preamble.`;

app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log("Thames Club Comms Engine v2 on port " + PORT));
