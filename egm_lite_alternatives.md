> **BLUF:** Ship the map and tap-only reviews together first (option B). Badges then fill up from
> visitors instead of depending on you. The trade-off is that the database and spam protection are
> needed before anything goes live.

---

## Alternatives Considered

What goes in the first release:

| Option | First release | Good | Bad |
|---|---|---|---|
| A. Draft order | Map, filters, place sheet, owner photos, hand-set badges, admin with editing and merging | Follows the draft | Most work before launch; chips stay empty unless you tag every place; merging has nothing to merge yet |
| **B. Map and reviews (recommended)** | Map, chips, place sheet, tap reviews, admin that edits places and deletes reviews | Visitors fill the badges; no photo or merge work yet | Needs database and spam protection from day one |
| C. Static map | Map built from the CSV, no database | Fastest; no accounts to set up | Chips stay empty unless you tag places; reviews need a second build step |

In every option the new repo starts clean and copies single modules from the shows map (Turnstile
check, admin login, grants pattern, deploy script), not the whole repo.

Under B, chips still start empty: a badge needs 3 reviews. Tagging the places you know by tapping
(no writing) covers launch.
