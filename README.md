# Voice Command Shopping Assistant

A voice-based shopping list manager with smart suggestions.

## Project Overview

This project is a shopping list application driven primarily by voice. Instead of typing,
the user speaks a command — the application recognises the speech, interprets the intent
behind the phrasing, and updates the shopping list accordingly.

Beyond basic list management, the assistant is intended to offer smart suggestions:
recommendations drawn from previous purchases, seasonal or on-sale items, and substitute
products when an alternative is preferable or an item is unavailable.

## Core Features (Planned)

The following functionality is planned for this project. None of it is implemented yet.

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

## Planned Technology Stack

| Layer     | Choice                                              |
| --------- | --------------------------------------------------- |
| Frontend  | React with Vite                                     |
| Backend   | FastAPI                                             |
| Database  | SQLite                                              |
| Voice     | Browser Web Speech API                              |
| NLP       | Lightweight rule-based intent and entity extraction |

## Planned Architecture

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

Development in progress. The application is not yet functional.

## Development Approach

The project is being built incrementally. Each phase covers a single area of
functionality, is tested before the next phase begins, and is committed separately so
that the repository history reflects the development process.

## Assignment

This project is being developed as a technical assessment.

## Setup

_To be added._

## Usage

_To be added._

## API

_To be added._

## Deployment

_To be added._

## Screenshots

_To be added._
