"""Executes a parsed voice or typed command.

This module is the bridge between the parser and the existing shopping-list
services. It contains no SQL and no list logic of its own: it decides which
existing service function a command maps to, then formats a confirmation the
user can read back.

    transcript -> nlp.parse_command -> this module -> services -> SQLite
"""

from typing import Optional

import nlp
import services
from models import CommandResponse, ShoppingListItemCreate, ShoppingListItemUpdate


# Units that never take a plural 's': measures and 'dozen'.
INVARIANT_UNITS = {"kg", "g", "l", "ml", "dozen"}
IRREGULAR_PLURALS = {"loaf": "loaves", "box": "boxes", "pouch": "pouches"}


def _format_quantity(quantity: float) -> str:
    return str(int(quantity)) if float(quantity).is_integer() else str(quantity)


def _format_amount(quantity: float, unit: str) -> str:
    """Render '2 bottles', '1 kg' or plain '5' for countable pieces."""
    amount = _format_quantity(quantity)
    if not unit or unit == "piece":
        return amount
    if quantity == 1 or unit in INVARIANT_UNITS:
        return f"{amount} {unit}"
    return f"{amount} {IRREGULAR_PLURALS.get(unit, unit + 's')}"


def _describe(item) -> str:
    return f"{_format_amount(item.quantity, item.unit)} {item.name}"


def process_command(text: str) -> CommandResponse:
    """Parse a command, run it against the shopping list and describe the result."""
    parsed = nlp.parse_command(text)

    result = CommandResponse(
        transcript=text,
        intent=parsed.intent,
        item=parsed.item,
        quantity=parsed.quantity,
        unit=parsed.unit,
        success=False,
        message="I couldn't understand that command.",
        items=[],
    )

    handler = {
        nlp.INTENT_ADD: _handle_add,
        nlp.INTENT_REMOVE: _handle_remove,
        nlp.INTENT_UPDATE: _handle_update,
        nlp.INTENT_SHOW: _handle_show,
        nlp.INTENT_CLEAR: _handle_clear,
    }.get(parsed.intent)

    if handler is not None:
        handler(parsed, result)

    result.items = services.get_shopping_list()
    return result


def _list_item_names() -> list:
    return [item.name for item in services.get_shopping_list()]


def _match_catalog(name: Optional[str]) -> Optional[str]:
    return nlp.match_name(name, services.product_names()) if name else None


# --------------------------------------------------------------------------- #
# Intent handlers
# --------------------------------------------------------------------------- #

def _handle_add(parsed, result: CommandResponse) -> None:
    quantity = parsed.quantity or 1
    catalog_name = _match_catalog(parsed.item)
    already_listed = services.find_item_by_name(catalog_name or parsed.item) is not None

    payload = ShoppingListItemCreate(
        name=catalog_name or parsed.item,
        quantity=quantity,
        unit=parsed.unit,
    )
    item = services.add_item(payload)

    # `item.product_id` is the authoritative answer to "did this hit the
    # catalog?", because services.add_item does its own lookup as well.
    result.matched_product = item.name if item.product_id else None
    result.item = item.name
    result.quantity = item.quantity
    result.unit = item.unit
    result.success = True
    if already_listed:
        # services.add_item merges repeats into the existing row, so say the
        # running total rather than implying a second entry was created.
        result.message = f"{item.name} is now {_format_amount(item.quantity, item.unit)} on your list."
    elif item.product_id:
        result.message = f"Added {_describe(item)} to your list."
    else:
        result.message = (
            f"Added {_describe(item)}. It isn't in the catalog, so I filed it under Other."
        )


def _handle_remove(parsed, result: CommandResponse) -> None:
    match = nlp.match_name(parsed.item, _list_item_names())

    if match is None:
        catalog_name = _match_catalog(parsed.item)
        result.message = (
            f"{catalog_name} isn't on your list."
            if catalog_name
            else "I couldn't find that product."
        )
        return

    item = services.find_item_by_name(match)
    services.delete_item(item.id)

    result.matched_product = match
    result.item = match
    result.success = True
    result.message = f"Removed {match} from your list."


def _handle_update(parsed, result: CommandResponse) -> None:
    match = nlp.match_name(parsed.item, _list_item_names())

    if match is None:
        result.message = (
            f"{parsed.item} isn't on your list, so there's nothing to update."
            if parsed.item
            else "I couldn't find that product."
        )
        return

    item = services.find_item_by_name(match)
    updated = services.update_item(item.id, ShoppingListItemUpdate(quantity=parsed.quantity))

    result.matched_product = match
    result.item = updated.name
    result.quantity = updated.quantity
    result.unit = updated.unit
    result.success = True
    result.message = f"Updated {updated.name} to {_format_amount(updated.quantity, updated.unit)}."


def _handle_show(parsed, result: CommandResponse) -> None:
    items = services.get_shopping_list()
    pending = [item for item in items if not item.completed]

    result.success = True
    if not items:
        result.message = "Your shopping list is empty."
    else:
        result.message = "On your list: " + ", ".join(_describe(item) for item in pending) + "."
        if not pending:
            result.message = "Everything on your list is already ticked off."


def _handle_clear(parsed, result: CommandResponse) -> None:
    removed = services.clear_list()
    result.success = True
    result.message = (
        f"Cleared your list ({removed} item{'s' if removed != 1 else ''} removed)."
        if removed
        else "Your list was already empty."
    )
