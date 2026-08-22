# Voice Command Shopping Assistant

A voice-first shopping list manager with natural-language commands in English and
Hindi, voice product search with brand/size/price filters, and transparent smart
suggestions.

**Live application:** https://voice-command-shopping-assistant-hf6k.onrender.com

---

## Live Demo

**https://voice-command-shopping-assistant-hf6k.onrender.com**

Open it in **Chrome or Edge** to use the microphone; every feature is also
available from the typed command box in any browser. Try "Add 2 bottles of
water", "Find Colgate toothpaste under 300", "What should I buy?", or switch the
language selector to Hindi and type `पांच सेब जोड़ो`.

Two things to expect from the free tier: the instance sleeps after 15 minutes
idle, so the first request can take about a minute to wake, and storage is
ephemeral, so the shopping list resets on restart while the 54-product catalog
reseeds itself.

---

## Screenshots

Captured from the deployed production build (FastAPI serving the React build on
a single origin).

**Home — voice-first layout**

![Home screen with the microphone, example commands and the typed fallback](screenshots/desktop-home.png)

The hero puts the microphone first, with example chips and a typed command box
that runs through exactly the same pipeline.

**Shopping list**

![Shopping list grouped by category with quantities and a completed item](screenshots/shopping-list.png)

Items are grouped by their catalog category, carry quantities and units, and
completed items feed purchase history.

**Smart suggestions**

![Recommendation cards, each listing the reasons behind its score](screenshots/recommendations.png)

Every suggestion shows the reasons that produced its score — frequency, recency,
category affinity, season and offers.

**Voice search and substitutes**

![Search results filtered by brand, with a substitute offered for an unavailable product](screenshots/search-substitute.png)

"Find Amul" is read as a brand filter; the unavailable product cannot be added
and its catalog alternative is offered instead.

**Hindi command**

![A Hindi voice command rewritten into English and executed](screenshots/hindi-voice.png)

`पांच सेब जोड़ो` is rewritten into `add 5 apples` and executed by the same
parser and the same services — the "Read as" line shows the rewrite.

**Mobile — 390 px**

![The app at a 390 px viewport](screenshots/mobile.png)

The layout stacks at 390 px with no horizontal overflow and a larger touch
target for the microphone.

---

## Features

**Voice input**

- Speak a command; the transcript, the interpretation and the result are all shown
- Natural-language understanding of varied phrasings ("Add milk", "I need milk",
  "I want to buy milk", "Put milk on my shopping list")
- Commands in **English (en-IN)** and **Hindi (hi-IN)**
- A typed command box runs through exactly the same pipeline

**Shopping list**

- Add, remove and update items by voice or by hand
- Quantities with units — "Add 2 bottles of water", "Buy 5 oranges"
- Automatic categorisation (Dairy, Produce, Bakery, Beverages, Snacks,
  Personal Care, Household) from the catalog entry
- A voice or typed command can only add products the shop stocks: "Add caviar"
  is refused with "Caviar is not available in our shop", and the list is left
  untouched. Fuzzy matching still applies, so "Add bananna" adds Bananas
- Mark items as bought; completed items feed purchase history

**Smart suggestions**

- Recommendations from purchase history (frequency and recency)
- Seasonal suggestions based on the current month
- On-sale suggestions from the catalog
- Every suggestion shows the reasons that produced it
- Substitutes offered when a product is unavailable

**Voice-activated search**

- "Find toothpaste", "Find Colgate toothpaste under 300", "Find 100g toothpaste",
  "Find toothpaste between 200 and 500", "Find organic apples"
- Brand, size, minimum price, maximum price and price ranges, in combination
- Fuzzy matching, so a misheard "tooothpaste" still finds toothpaste

**Interface**

- Voice-first layout with clear idle / listening / processing / success / error states
- Responsive from 390 px to desktop; product cards, not tables
- Loading states, friendly error messages, keyboard access and ARIA labels

---

## Technology stack

| Layer    | Choice                                                      |
| -------- | ----------------------------------------------------------- |
| Frontend | React 18 + Vite, hand-written CSS (no UI framework)         |
| Backend  | FastAPI + Uvicorn                                           |
| Database | SQLite via Python's standard-library `sqlite3` (no ORM)     |
| Voice    | Browser Web Speech API                                      |
| NLP      | Rule-based intent and entity extraction (standard library)  |

Four npm packages (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`) and two
Python packages (`fastapi`, `uvicorn`). No LLM, no translation API, no speech
service, no icon or animation library.

---

## Architecture

```
Browser
  ├── Web Speech API  ──▶ transcript
  │                          │
  └── React UI ──────────────┤
                             ▼
                  POST /api/commands
                             │
      ┌──────────────────────┴───────────────────────┐
      │  hindi.py    Devanagari → English command    │
      │  nlp.py      intent + entities + matching    │
      │  commands.py maps the command to a service   │
      └──────────────────────┬───────────────────────┘
                             ▼
             services.py ── recommendations.py
                             ▼
                     SQLite (3 tables)
```

Hindi never gets its own parser: a Hindi sentence is rewritten into the equivalent
English command first, so both languages reach the same intents and the same
services.

In production one FastAPI process serves both the API and the built React app, so
the frontend calls `/api/...` on its own origin — no API base URL to configure and
no CORS.

---

## Local setup

Requirements: Python 3.10+ and Node.js 18+.

**Backend** (from `backend/`):

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The SQLite database is created and the 54-product catalog seeded automatically on
first start.

**Frontend** (from `frontend/`, second terminal):

```bash
npm install
npm run dev
```

Open http://localhost:5173 in **Chrome or Edge**. The Vite dev server proxies
`/api` to the backend on port 8000.

---

## Usage

Press the microphone and speak, tap one of the example chips, or type the same
command — all three go through one pipeline.

| Intent | Examples |
| ------ | -------- |
| Add | "Add milk" · "I want to buy 2 bottles of water" · "Buy 5 oranges" |
| Update | "Change milk quantity to 3" · "Set apples to 5" |
| Remove | "Remove milk" · "Take apples off my list" |
| Show | "Show my shopping list" · "What's on my list" |
| Clear | "Clear my list" |
| Search | "Find toothpaste under 300" · "Find Colgate toothpaste" |
| Suggest | "Show recommendations" · "What should I buy?" |

The catalog below the list can be browsed, searched and filtered by category, and
anything can be added straight from a card.

---

## API overview

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| GET | `/api/health` | Service and database status |
| GET | `/api/products` | List products (`search`, `category`) |
| GET | `/api/products/search` | Filter by query, brand, size, price range |
| GET | `/api/products/{id}` | Single product |
| GET | `/api/products/{id}/substitutes` | Alternatives for a product |
| GET | `/api/categories` | Distinct catalog categories |
| GET | `/api/shopping-list` | Current shopping list |
| POST | `/api/shopping-list` | Add an item by product id or name |
| PATCH | `/api/shopping-list/{id}` | Update quantity, unit or completed state |
| DELETE | `/api/shopping-list/{id}` | Remove an item |
| POST | `/api/commands` | Interpret and run a voice or typed command |
| GET | `/api/recommendations` | Scored suggestions with reasons |

Interactive documentation is available at `/docs` when the backend is running.

---

## Hindi support

A selector switches speech recognition between English (`en-IN`) and Hindi
(`hi-IN`). A Hindi command is rewritten into the equivalent English command and
then parsed by the same engine:

```
"दो बोतल पानी जोड़ो"  →  "add 2 bottle water"  →  ADD_ITEM / water / 2 / bottle
```

Working examples: `दूध जोड़ो`, `पांच सेब जोड़ो`, `दूध हटाओ`,
`दूध की मात्रा 3 कर दो`, `मेरी सूची दिखाओ`, `मेरी सूची खाली करो`,
`300 रुपये से कम का टूथपेस्ट खोजो`, `मुझे क्या खरीदना चाहिए`.

The rewrite is a dictionary lookup in `backend/hindi.py` covering about 45
products, 20 units and numbers to twelve, plus a short list of common
speech-recognition mishearings (for example "सेब" returned as "safe" or "seb").
The interface itself stays in English; only the commands are multilingual.

---

## Recommendations

Each suggestion is a sum of named bonuses, so the reasons on the card are literally
the terms that produced the score:

```
score = frequency (2 per past purchase, capped at 5)
      + recency   (3 within a week, 2 within two weeks, 1 within a month)
      + category affinity (1 for a category you buy from often)
      + seasonal bonus (2 when the product's months overlap the current season)
      + sale bonus (1.5)
      + availability (+0.5 in stock, −3 out of stock)
```

Items already on the list are excluded. With no purchase history, seasonal and
on-sale products carry the ranking on their own, so the section is never empty.

## Search and filtering

Filters are extracted from the sentence and applied as SQL conditions: query words
match name, brand and category individually; brand matches the catalog's brand
field; size is normalised (`100g`, `100 grams`, `100 gram` → `100 g`); prices
understand under / below / less than / at most, over / above / at least, and
between A and B. Unmatched queries fall back to fuzzy matching.

## Substitutes

Each catalog product carries its own alternatives. When a search returns an
unavailable product, its available alternatives are fetched in one query and shown
in a highlighted block, and the unavailable product's Add button is disabled.

---

## Testing and validation

Automated coverage run during development (the test scripts are not committed, so
no test dependencies are added to the project):

- **API and security:** ~75 assertions — every endpoint, malformed JSON, bounds,
  oversized input, SQL-injection attempts, LIKE wildcards, unicode, unsupported
  methods, and the full CRUD lifecycle
- **NLP:** ~78 assertions — English and Hindi intents, nonsense rejection in both
  languages, ASR aliases, quantity and unit extraction, search filters,
  substitutes, recommendation reason integrity
- **Browser:** five end-to-end suites (~100 assertions) driving real Chromium with
  a stubbed speech recogniser, plus a frontend audit covering the voice state
  machine, microphone lifecycle, network failures, accessibility and 390 px layout
- **Catalog-only adds:** ~79 assertions — unknown products in English and Hindi,
  with and without a quantity, checked down to the database rows, alongside the
  fuzzy matches and ASR aliases that must keep working
- Verified against the pinned dependency versions in `requirements.txt`, and
  against the production build served by FastAPI on a single origin

---

## Deployment

Deployed at **https://voice-command-shopping-assistant-hf6k.onrender.com** as one
Render Web Service built from the `Dockerfile`: Node 20 builds the React app,
Python 3.11 runs Uvicorn and serves both the API and that build.

1. Push to GitHub (branch `main`, public).
2. Render → **New → Web Service** → connect the repository.
3. Runtime **Docker**, instance type **Free**.
4. No environment variables are required (`PORT` is provided by Render).
5. Deploy, then test `/api/health` first, then `/`.

The same image can be built locally:

```bash
docker build -t voice-command-shopping-assistant .
docker run -p 8000:8000 voice-command-shopping-assistant
```

---

## Limitations

Worth knowing before evaluating:

- **Browser support.** Speech recognition uses the Web Speech API: Chrome and Edge
  (desktop and Android) work; Firefox has no support and iOS Safari is
  inconsistent. Where it is missing the microphone is hidden, the reason is shown,
  and the typed box provides every feature in both languages.
- **Free-tier cold start.** A Render free instance sleeps after 15 minutes idle;
  the next request can take about a minute while it wakes.
- **Ephemeral storage.** Free instances have no persistent disk, so the shopping
  list and purchase history reset on restart or redeploy. The catalog reseeds
  automatically, so the app is never broken — only empty of user data.
- **No accounts.** There is no login, so a deployment shares one shopping list and
  one purchase history across visitors.
- **Hindi is dictionary-based** and bounded to the vocabulary above. Hindi price
  filters support "से कम" and "से ज्यादा" but not ranges, and Hindi brand and size
  filters are not mapped.
- **One action per command.** "Add milk and bread" is not split in two.
- **Catalog data is seeded and static** (`backend/data/seed_products.json`), priced
  in INR. There is no live pricing or stock feed, and no product photography —
  cards use category colour and glyphs.
- **Recommendation weights are hand-tuned**, not learned, and are documented above
  so the ranking can be checked by hand.

---

## Approach

The application is voice-first: speech is the primary input and typing is the
fallback, so every feature is reachable both ways.

Speech recognition runs in the browser through the Web Speech API, so no audio
leaves the device and no API key is needed. The transcript goes to one FastAPI
endpoint, which parses it with a rule-based NLP module: normalise, match ordered
intent patterns, extract quantity, unit, brand, size and price filters, then
fuzzy-match the product against the catalog. Hindi is handled by rewriting a
Devanagari command into the equivalent English command before parsing, so both
languages share one parser and one set of services.

The React frontend holds no business logic; FastAPI and SQLite hold the catalog,
list and purchase history. Recommendations are a transparent additive score —
frequency, recency, category affinity, season, sale, availability — and every bonus
that fires becomes a reason shown on the card. Substitutes come from catalog data
when a product is out of stock.

There is no LLM and no external service. Validation used roughly 250 automated API
and browser assertions, including adversarial input tests.
