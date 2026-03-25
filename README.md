# Thames Club Communications Engine v2

JSON-first newsletter and flyer production for the Thames Club.

## Architecture

**Photo → AI extracts → JSON → You audit/edit → Deterministic renderers → PNG**

AI touches the data exactly once (extraction). After that, all rendering is pure template-from-JSON.

## Workflow

1. Upload a photo of your communications plan (or paste saved JSON)
2. Claude extracts all events into a complete JSON file
3. Review every field — inline editor with full audit
4. Generate: full-season blast, monthly newsletters, or individual event flyers
5. Download as PNG

## Audit Layer

Runs automatically on every change:
- Day-of-week vs calendar date verification
- Month field consistency
- Announcement/reminder date validation
- Missing required fields

## Deploy to Railway

1. Push to GitHub
2. New Railway project from repo
3. Set environment variables:
   - `ANTHROPIC_API_KEY` — your key
   - `APP_PASSWORD` — shared with board members
   - `NODE_ENV` — production

## Files

- `server.js` — Express server, auth, Claude extraction proxy
- `public/index.html` — Complete frontend app
- `package.json` — Dependencies

## Branding

- Colors: Navy (#1a2744), Cream (#f5f0e8), Gold (#c9a84c)
- Fonts: Cormorant Garamond (headings), Inter (body)
- Contact: thamesclub.nl@gmail.com • 959-264-2733
- Address: 290 State Street, New London, CT
