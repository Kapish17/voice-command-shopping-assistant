"""Rule-based natural language processing for shopping commands.

The parser is deliberately small and inspectable: no ML model, no external
service, no third-party dependency. It runs in four steps.

    normalise  ->  detect intent  ->  extract entities  ->  match the catalog

`parse_command()` is pure: it reads text and returns a `ParsedCommand`. It never
touches the database. Executing the command is the job of `commands.py`.
"""

import re
from dataclasses import dataclass, field
from difflib import get_close_matches
from typing import Dict, List, Optional

# --------------------------------------------------------------------------- #
# Vocabulary
# --------------------------------------------------------------------------- #

NUMBER_WORDS: Dict[str, int] = {
    "a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11,
    "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15,
    "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "hundred": 100,
    "couple": 2, "dozen": 12,
}

# Each unit maps to the singular form used by the product catalog.
UNIT_ALIASES: Dict[str, str] = {
    "bottle": "bottle", "bottles": "bottle",
    "packet": "pack", "packets": "pack", "pack": "pack", "packs": "pack",
    "box": "box", "boxes": "box",
    "can": "can", "cans": "can",
    "jar": "jar", "jars": "jar",
    "tube": "tube", "tubes": "tube",
    "bar": "bar", "bars": "bar",
    "cup": "cup", "cups": "cup",
    "carton": "carton", "cartons": "carton",
    "pouch": "pouch", "pouches": "pouch",
    "roll": "roll", "rolls": "roll",
    "loaf": "loaf", "loaves": "loaf",
    "bunch": "bunch", "bunches": "bunch",
    "dozen": "dozen", "dozens": "dozen",
    "piece": "piece", "pieces": "piece", "pcs": "piece",
    "kg": "kg", "kilo": "kg", "kilos": "kg", "kilogram": "kg", "kilograms": "kg",
    "g": "g", "gram": "g", "grams": "g",
    "l": "l", "litre": "l", "litres": "l", "liter": "l", "liters": "l",
    "ml": "ml",
}

# Intent patterns are tried in this order; the first match wins. Order matters:
# "remove everything" must be read as CLEAR_LIST, not REMOVE_ITEM.
CLEAR_PATTERNS = [
    r"\b(?:clear|empty|reset|wipe)\b.*\b(?:list|everything|all)\b",
    r"\b(?:remove|delete)\b.*\b(?:everything|all items|all of it|the whole list)\b",
    r"^(?:clear|start over|start again)$",
]

SHOW_PATTERNS = [
    r"\b(?:show|display|read|tell me|see|check)\b.*\b(?:list|items|cart)\b",
    r"\bwhat(?:'s| is| do i have| have i got)\b.*\b(?:list|need|cart)\b",
    r"^(?:my list|the list|shopping list)$",
]

# Each entry is a regex whose `obj` group holds the part of the sentence that
# names the product (and possibly its quantity and unit).
UPDATE_PATTERNS = [
    r"^(?:change|set|update|make)\s+(?:the\s+)?(?P<obj>.+?)\s+(?:quantity\s+)?(?:to|=)\s+(?P<qty>[\w.]+)$",
    r"^(?:change|set|update|make)\s+(?:the\s+)?(?P<obj>.+?)\s+quantity\s+(?P<qty>[\w.]+)$",
    r"^i\s+(?:need|want)\s+(?P<qty>[\w.]+)\s+(?P<obj>.+?)\s+instead$",
]

REMOVE_PATTERNS = [
    r"^(?:please\s+)?(?:remove|delete|drop|erase|cancel)\s+(?P<obj>.+?)"
    r"(?:\s+(?:from|off)\s+(?:of\s+)?(?:my|the)?\s*(?:shopping\s+)?list)?$",
    r"^take\s+(?P<obj>.+?)\s+(?:off|out)(?:\s+(?:of\s+)?(?:my|the)?\s*(?:shopping\s+)?list)?$",
    r"^get\s+rid\s+of\s+(?P<obj>.+)$",
    r"^i\s+(?:don't|dont|do not)\s+need\s+(?P<obj>.+)$",
]

ADD_PATTERNS = [
    r"^(?:please\s+)?add\s+(?P<obj>.+?)"
    r"(?:\s+(?:to|on|in)\s+(?:my|the)?\s*(?:shopping\s+)?list)?$",
    r"^put\s+(?P<obj>.+?)\s+(?:on|in|into)\s+(?:my|the)?\s*(?:shopping\s+)?(?:list|cart)$",
    r"^i\s+(?:need|want|would like|will need)\s+(?:to\s+(?:buy|get|add|purchase|order)\s+)?(?P<obj>.+)$",
    r"^(?:buy|get|purchase|order|grab|pick up)\s+(?P<obj>.+)$",
    r"^(?:we|i)\s+(?:are|am)\s+out\s+of\s+(?P<obj>.+)$",
]

# Trailing phrases that carry no product information.
TRAILING_NOISE = re.compile(
    r"\s+(?:to|on|in|from|off)\s+(?:my|the)?\s*(?:shopping\s+)?(?:list|cart)$"
)

INTENT_ADD = "ADD_ITEM"
INTENT_REMOVE = "REMOVE_ITEM"
INTENT_UPDATE = "UPDATE_ITEM"
INTENT_SHOW = "SHOW_LIST"
INTENT_CLEAR = "CLEAR_LIST"
INTENT_UNKNOWN = "UNKNOWN"


@dataclass
class ParsedCommand:
    intent: str
    text: str
    item: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    matches: Dict[str, str] = field(default_factory=dict)


# --------------------------------------------------------------------------- #
# Normalisation
# --------------------------------------------------------------------------- #

CONTRACTIONS = {
    "i'd like": "i would like",
    "i'm": "i am",
    "we're": "we are",
    "gimme": "give me",
    "wanna": "want to",
    "lemme": "let me",
}


def normalise(text: str) -> str:
    """Lowercase, expand a few contractions and strip punctuation."""
    lowered = (text or "").lower().strip()
    for contraction, expansion in CONTRACTIONS.items():
        lowered = lowered.replace(contraction, expansion)
    lowered = re.sub(r"[^\w\s.'-]", " ", lowered)
    lowered = re.sub(r"\bplease\b", " ", lowered)
    return re.sub(r"\s+", " ", lowered).strip()


def _to_number(token: str) -> Optional[float]:
    """Convert '5', '2.5' or 'five' into a number, else None."""
    token = token.strip().lower()
    if re.fullmatch(r"\d+(?:\.\d+)?", token):
        return float(token)
    return float(NUMBER_WORDS[token]) if token in NUMBER_WORDS else None


# --------------------------------------------------------------------------- #
# Entity extraction
# --------------------------------------------------------------------------- #

def extract_entities(phrase: str) -> Dict[str, Optional[object]]:
    """Pull quantity, unit and item name out of the object part of a command.

    Handles '5 apples', '2 bottles of water', 'a dozen eggs' and plain 'milk'.
    """
    phrase = TRAILING_NOISE.sub("", phrase.strip())
    tokens = phrase.split()
    quantity: Optional[float] = None
    unit: Optional[str] = None

    if tokens:
        value = _to_number(tokens[0])
        # 'dozen eggs' means twelve; 'dozen' alone is the unit, not the item.
        if value is not None and not (tokens[0] in UNIT_ALIASES and len(tokens) == 1):
            quantity = value
            tokens = tokens[1:]

    if tokens and tokens[0] in UNIT_ALIASES:
        unit = UNIT_ALIASES[tokens[0]]
        tokens = tokens[1:]
        if tokens and tokens[0] == "of":
            tokens = tokens[1:]

    # A trailing quantity, as in 'apples 5'.
    if quantity is None and len(tokens) > 1:
        value = _to_number(tokens[-1])
        if value is not None:
            quantity = value
            tokens = tokens[:-1]

    item = " ".join(tokens).strip(" .-")
    return {"item": item or None, "quantity": quantity, "unit": unit}


# --------------------------------------------------------------------------- #
# Intent detection
# --------------------------------------------------------------------------- #

def parse_command(text: str) -> ParsedCommand:
    """Turn a raw transcript into a structured command."""
    normalised = normalise(text)
    if not normalised:
        return ParsedCommand(intent=INTENT_UNKNOWN, text=text)

    for pattern in CLEAR_PATTERNS:
        if re.search(pattern, normalised):
            return ParsedCommand(intent=INTENT_CLEAR, text=text)

    for pattern in SHOW_PATTERNS:
        if re.search(pattern, normalised):
            return ParsedCommand(intent=INTENT_SHOW, text=text)

    for pattern in UPDATE_PATTERNS:
        match = re.match(pattern, normalised)
        if match:
            entities = extract_entities(match.group("obj"))
            quantity = _to_number(match.group("qty"))
            if quantity is not None:
                return ParsedCommand(
                    intent=INTENT_UPDATE,
                    text=text,
                    item=entities["item"],
                    quantity=quantity,
                    unit=entities["unit"],
                )

    for pattern in REMOVE_PATTERNS:
        match = re.match(pattern, normalised)
        if match:
            entities = extract_entities(match.group("obj"))
            if entities["item"]:
                return ParsedCommand(
                    intent=INTENT_REMOVE,
                    text=text,
                    item=entities["item"],
                    quantity=entities["quantity"],
                    unit=entities["unit"],
                )

    for pattern in ADD_PATTERNS:
        match = re.match(pattern, normalised)
        if match:
            entities = extract_entities(match.group("obj"))
            if entities["item"]:
                return ParsedCommand(
                    intent=INTENT_ADD,
                    text=text,
                    item=entities["item"],
                    quantity=entities["quantity"],
                    unit=entities["unit"],
                )

    return ParsedCommand(intent=INTENT_UNKNOWN, text=text)


# --------------------------------------------------------------------------- #
# Name matching
# --------------------------------------------------------------------------- #

def _variants(name: str) -> List[str]:
    """Naive singular/plural variants so 'apple' can match 'Apples'."""
    base = normalise(name)
    forms = {base}
    if base.endswith("ies"):
        forms.add(base[:-3] + "y")
    if base.endswith("es"):
        forms.add(base[:-2])
    if base.endswith("s"):
        forms.add(base[:-1])
    else:
        forms.update({base + "s", base + "es"})
    return [form for form in forms if form]


def match_name(query: str, candidates: List[str], cutoff: float = 0.75) -> Optional[str]:
    """Find the best candidate name for a spoken product name.

    Tried in order: exact match, singular/plural variant, substring, then
    difflib similarity so that 'bananna' still reaches 'Bananas'.
    """
    if not query or not candidates:
        return None

    normalised_query = normalise(query)
    index: Dict[str, str] = {}
    for candidate in candidates:
        for form in _variants(candidate):
            index.setdefault(form, candidate)

    if normalised_query in index:
        return index[normalised_query]

    for form in _variants(normalised_query):
        if form in index:
            return index[form]

    # Substring both ways: 'organic apple' -> 'Organic Apples', 'milk' -> 'Milk'.
    contained = [
        candidate
        for candidate in candidates
        if normalised_query in normalise(candidate) or normalise(candidate) in normalised_query
    ]
    if contained:
        return min(contained, key=lambda candidate: len(candidate))

    close = get_close_matches(normalised_query, list(index.keys()), n=1, cutoff=cutoff)
    return index[close[0]] if close else None
