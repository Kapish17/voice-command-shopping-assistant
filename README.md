# Voice Command Shopping Assistant

A voice-based shopping list manager with smart suggestions.

## Project Overview

This project is a shopping list application driven primarily by voice. Instead of typing,
the user speaks a command — the application recognises the speech, interprets the intent
behind the phrasing, and updates the shopping list accordingly.

Beyond basic list management, the assistant offers smart suggestions: recommendations
drawn from previous purchases, seasonal or on-sale items, and substitute products when an
item is unavailable.

## Features

**Voice Input**

- Voice command recognition for adding items to the shopping list
- Natural language processing to handle varied phrasings of the same intent
- Multilingual voice commands

**Shopping List Management**

- Add, remove, and modify items by voice
- Quantity management, including units (for example, "2 bottles of water")
- Automatic categorisation of items into groups such as dairy, produce, and snacks

**Smart Suggestions**

- Recommendations based on purchase history and preferences
- Seasonal and on-sale item suggestions
- Substitute products as alternatives

**Voice-Activated Search**

- Product search by voice
- Brand filtering
- Size filtering
- Price-range filtering

**Interface and Reliability**

- Minimalist user interface with a simple list display
- Real-time visual feedback showing recognised items and actions
- Mobile-friendly, voice-oriented interaction
- Error handling
- Loading states

## Technology Stack

| Layer     | Choice                                              |
| --------- | --------------------------------------------------- |
| Frontend  | React with Vite                                     |
| Backend   | FastAPI                                             |
| Database  | SQLite                                              |
| Voice     | Browser Web Speech API                              |
| NLP       | Lightweight rule-based intent and entity extraction |

## Architecture

```
User
 ↓
React UI
 ↓
Speech Recognition (Web Speech API)
 ↓
NLP — Intent + Entity Extraction
 ↓
FastAPI
 ↓
SQLite / Product Catalog
 ↓
Shopping List / Search / Recommendations
```

## Example Voice Commands

```
"Add milk"
"I want to buy bananas"
"Add 2 bottles of water"
"Buy 5 oranges"
"Remove milk from my list"
"Find me organic apples"
"Find toothpaste under ₹300"
"दूध जोड़ो"
```

## Project Status

Working. Voice and typed commands, search, recommendations, substitutes and both
languages are implemented and tested. Deployment is not yet configured.

## Development Approach

The project was built incrementally. Each phase covers a single area of functionality,
is tested before the next phase begins, and is committed separately so that the
repository history reflects the development process.

## Assignment

This project is being developed as a technical assessment.

## Setup

Requirements: Python 3.10+ and Node.js 18+.

**Backend** (from the `backend` folder):

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The SQLite database is created and the product catalog is seeded automatically on
first start.

**Frontend** (from the `frontend` folder, in a second terminal):

```bash
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend on
port 8000.

## Usage

Press the microphone and speak a command, or type the same command in the box
below it — both go through the same parser. Examples: "Add milk", "I want to buy
2 bottles of water", "Change milk quantity to 3", "Remove milk from my list",
"Show my shopping list", "Clear my list".

Products can also be searched by voice, with brand, size and price filters:
"Find toothpaste", "Find Colgate toothpaste under 300", "Find 100g toothpaste",
"Find toothpaste between 200 and 500", "Find organic apples". Results appear as
cards that can be added straight to the list.

A **Smart suggestions** section recommends products from purchase history, the
current season and items on sale, and every suggestion shows the reason behind
it. Searching for an unavailable product offers substitutes from the catalog.

The list can also be managed directly: add an item by name and quantity, add
products from the catalog, change quantities, mark items as bought, and remove
them. Items are grouped by category automatically.

### Languages

A language selector switches speech recognition between **English (en-IN)** and
**Hindi (hi-IN)**. Hindi commands are rewritten into the equivalent English
command and then go through the same parser, intents and services:

```
"दो बोतल पानी जोड़ो"  →  "add 2 bottle water"  →  ADD_ITEM / water / 2 / bottle
```

Examples that work: `दूध जोड़ो`, `पांच सेब जोड़ो`, `दूध हटाओ`,
`दूध की मात्रा 3 कर दो`, `मेरी सूची दिखाओ`, `मेरी सूची खाली करो`,
`300 रुपये से कम का टूथपेस्ट खोजो`, `मुझे क्या खरीदना चाहिए`.

The rewrite is a dictionary lookup in `backend/hindi.py` — no translation API,
no key, no model. The interface itself stays in English; only the commands are
multilingual.

Voice input uses the browser's Web Speech API and works in Chrome and Edge.
Firefox does not support it; in any browser without it, the typed command box
provides the same functionality in both languages.

## API

| Method | Endpoint                   | Purpose                                  |
| ------ | -------------------------- | ---------------------------------------- |
| GET    | `/api/health`              | Service and database status              |
| GET    | `/api/products`            | List products (`search`, `category`)     |
| GET    | `/api/products/search`     | Filter by query, brand, size, price range |
| GET    | `/api/products/{id}`       | Single product                           |
| GET    | `/api/categories`          | Distinct catalog categories              |
| GET    | `/api/shopping-list`       | Current shopping list                    |
| POST   | `/api/shopping-list`       | Add an item by product id or by name     |
| PATCH  | `/api/shopping-list/{id}`  | Update quantity, unit or completed state |
| DELETE | `/api/shopping-list/{id}`  | Remove an item                           |
| POST   | `/api/commands`            | Interpret and run a voice or typed command |
| GET    | `/api/recommendations`     | Scored suggestions with reasons          |
| GET    | `/api/products/{id}/substitutes` | Alternatives for a product         |

### How suggestions are scored

Every suggestion is a sum of named bonuses, so the reason shown to the user is
literally the list of bonuses that fired:

```
score = frequency (2 per past purchase, capped at 5)
      + recency   (3 within a week, 2 within two weeks, 1 within a month)
      + category affinity (1 for a category you buy from often)
      + seasonal bonus (2 when the product's months overlap the current season)
      + sale bonus (1.5)
      + availability (+0.5 in stock, −3 out of stock)
```

Items already on the list are excluded. With no purchase history, seasonal and
on-sale products carry the ranking on their own.

## Limitations

Worth knowing before evaluating:

- **Browser support.** Speech recognition uses the Web Speech API: Chrome and Edge
  (desktop and Android) work; Firefox has no support at all and iOS Safari is
  inconsistent. Where it is missing, the microphone is hidden, the reason is shown, and
  the typed command box provides every feature in both languages.
- **No accounts.** There is no login, so the shopping list and purchase history are
  shared by everyone using a given deployment. That matches the assignment scope.
- **Hindi is dictionary-based.** Around 45 products, 20 units and numbers to twelve are
  mapped, plus a short list of common speech-recognition mishearings (for example "सेब"
  coming back as "safe"). Vocabulary outside that is kept as free text. Hindi price
  filters support "से कम" and "से ज्यादा" but not ranges, and Hindi brand and size
  filters are not mapped.
- **One action per command.** "Add milk and bread" is not split into two commands.
- **Catalog data is seeded and static.** Prices, availability, seasons, sale flags and
  substitute relationships come from `backend/data/seed_products.json`; there is no live
  pricing or stock feed. Prices are in INR.
- **Recommendation weights are hand-tuned**, not learned, and are documented above so
  the ranking can be checked by hand.
- **SQLite file storage.** On a host with an ephemeral filesystem the list and history
  reset when the service restarts; the catalog reseeds automatically.

## Deployment

_Not configured yet._

## Screenshots

_To be added._
