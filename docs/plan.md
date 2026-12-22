# Bora um Café?: São Paulo coffee map

Status: MVP built, 2026-12-22. Where the MVP differs from the rest of this draft, the MVP section and `egm_lite_checklist.md` win.

## MVP (built)

- Map of the published places, filter chips, place sheet, tap-only reviews, admin page (add, edit, publish, close, hand badges, delete reviews). No photos, menu, prices, corrections, merging, Tô com sorte, Agora, similar places or open search yet.
- Seed list: 108 locations in `data/cafes-seed.csv`; places without address or coordinates start as drafts.
- One tag list (a new tag is a database row): `Matcha`, `Chai`, `Latte`, `Cappuccino`, `Coado`, `Doces`, `Preço bom`, `Wifi`, `Tomadas`, `Refil de café`, `Lugar tranquilo`, `Arquitetura bonita`, `Baristas amigáveis`, `Ir sozinho`, `Grupo pequeno (2–4)`, `Grupo grande (5+)`, `Menu enxuto`, `Variedade de opções`.
- Review: "O que você gostou?" (1 to 5) and "O que pode melhorar?" (optional, up to 5). Up to 3 of the liked items can be typed ("Tuna melt"); a new name is hidden until approved in `/admin`, then suggested while others type and shown on the place as "Peça aqui".
- A badge (or "pode melhorar" item) appears after reviews from 3 different networks on 3 different days pick it, or when set by hand.
- Suggest a café: name and address from the "+" in the title bar; an admin creates or discards it in `/admin`.
- Lists: "Quero ir", named lists and "Já fui", kept on the device (no accounts). "Já fui" never removes a café from a list.
- Meet a friend: the link carries the sender's location (about 100 m) and name after `#`; the friend sees them on the map and can get cafés between the two.
- "Em alta": more than 5 reviews in the last 3 days. A "new" badge, live friend locations, public revisit counts and accounts are later.
- Privacy: no IP is stored. A review keeps a keyed hash of network plus place; the hourly-limit hash is deleted after 24 h (48 h at most).

## Goal

A mobile-first site in Brazilian Portuguese that helps you pick where to go for coffee in São Paulo and what to order there.

Not in the first version: accounts, free-text reviews, typed full menus, other cities.

## Screens

```
┌──────────────────────────┐
│ [🔍 o que você quer?   ] │
│ [Matcha][Chai›│
│     MAP with pins        │
│                          │
│          [Tô com sorte ☕]│
├──────────────────────────┤
│  Mapa   Agora   Enviar   │
└──────────────────────────┘
```

- **Mapa:** tapping a pin opens the place sheet (below).
- **Filtros:** one scrollable row of chips over the map, like Google Maps: `Matcha`, `Chai` (own recipe), `Doces`, `Latte`, `Cappuccino`, `Coado`, then how the place is (the characteristics below). Tap to turn on or off; the pins update at once. Picking several shows places that have all of them, ranked by votes. When none match, say so and offer to remove the last chip.
- **Busca aberta:** a box above the chips for open wording (see Open search).
- **Tô com sorte:** a random, well-rated place within 1, 2 or 5 km. The location stays on the phone. If nothing is in range, offer a wider radius.
- **Agora:** latest reviews, newest first.
- **Enviar:** review a place or suggest a new one.

## Place sheet

In this order: photos, badges, menu and prices, "pode melhorar", Google Maps and Instagram links, similar places.

- **Photos:** from visitors and the owner (see Photo uploads).
- **Menu:** a link or the owner's photo of the menu.
- **Prices:** per item, the median of what reviews report.

## Badges

What a place is good at, shown on its sheet and card: the items, plus `refil de café`, `lugar tranquilo`, `arquitetura bonita`, `baristas amigáveis`.

A badge appears after 3 reviews, from 3 networks on 3 days, pick that chip. The owner can also set badges by hand, so places are not empty at launch.

## Open search

"Quero um café igual casa de vó" returns places ranked by how close their description is in meaning.

- **What is stored:** one profile per location: the owner's short description (ambiance, food, what is made in house), its badges and its menu items. Rebuilt when any of these changes.
- **How it matches:** each profile is turned into an embedding (a numeric form of its meaning) kept in Supabase with `pgvector`. The typed sentence gets the same treatment and the nearest profiles win.
- **Ranking:** closeness in meaning first, then badge votes, then distance if location is on. Local places before franchises. Active chips still filter.
- **Result:** a list with each place's badges. No generated text, so nothing can be made up about a place.
- **Limits:** short queries only, rate limited, since each one costs an embedding call. Queries are not tied to a visitor.
- **What it needs:** descriptive text. Reviews are tap-only, so they add badges but not words like "casa de vó". The owner writes the descriptions, starting with known places; a place without one only matches on badges and menu. Guide articles are not copied.
- **Open:** which embedding model. It has to work well in Portuguese; test a few with 20 real queries.

## Cafés with several locations

A café (brand) has one or more locations.

- **Per brand:** name, Instagram, menu, franchise flag.
- **Per location:** neighborhood, address, coordinates, Google Maps link, photos, badges, reviews and prices. One branch can be quiet and another not.
- **Map:** one pin per location, named `Coffee Lab · Pinheiros`. The place sheet links to the other locations.
- **Tô com sorte:** picks a location, the nearer branch if both are in range, so a brand with more branches is not drawn more often.
- **Similar places:** never the same brand, and one location per brand.
- **Franchise** is set by the owner, not by the number of branches: a local café with two addresses is still local.

## Local cafés first

Each place is marked local or franchise (The Coffee, Franz Café). Franchises stay on the map and in filters, listed after local places. They are never picked by Tô com sorte or suggested as similar.

## Similar places

"Se você gostou daqui, pode gostar de:" up to 3 local places sharing the most badges, nearer ones first on a tie. It is based on badges, not on who liked what: without login the site does not know that.

## Reviews (no login, published at once)

Tap-only, nothing typed:

- **O que você gostou?** up to 5 chips from the tag list above.
- **O que pode melhorar?** optional, same chips.
- **Quanto pagou?** optional item and price.

In Agora: `há 12 min · Café X · gostou: matcha, lugar tranquilo · melhorar: tomadas`.

Protections:

- Server and database accept only known places, known chips and prices in a sensible range.
- Cloudflare Turnstile and a rate limit.
- One review per place per day per network (hashed with the place), at most 10 per hour per network. People sharing a network may block each other.
- A place's page shows something under "pode melhorar" only after 3 reports. Agora shows each review as sent.

Limit: this slows fake reviews but does not stop a determined person. If that happens, add Google sign-in.

## Photo uploads

Visitors add photos with a review or from the place sheet, without login.

- **In the browser:** shrink to 1600 px on the long side before sending, so uploads are fast and stay under Vercel's 4.5 MB request limit.
- **On the server:** accept only JPEG, PNG and WebP, checked by file content. Cap file size and pixel count. No SVG or GIF.
- **Transform** (with `sharp`): apply orientation, resize, convert to WebP (1600 px, plus a 400 px thumbnail), drop all metadata including GPS location. The original is not kept.
- **Storage:** Supabase Storage. At about 250 KB per photo, the free 1 GB holds about 4,000.
- **Limits:** Turnstile, and 3 photos per place per day per hashed IP.
- **Automated filter:** the converted image is checked with Google Cloud Vision SafeSearch. Explicit ones are rejected and not stored. It needs a Google Cloud account with billing enabled.
- **Owner approval:** every photo that passes waits in the queue. Nothing shows until approved, so if the filter is unavailable the photo simply goes to the queue.

## New places

Visitors can suggest a place (name, address, Instagram). The owner approves each one before it appears.

## No duplicate cafés

**Matching.** Compare the Instagram handle, the address (street and number) and the name, ignoring case, accents, punctuation and generic words ("café", "coffee", "cafeteria") unless nothing would be left.

| Match | Likely meaning |
|---|---|
| Same name or handle, same address | Already listed |
| Same name or handle, other address | New location of that café, or it moved |
| Different or similar name, same address | Renamed, replaced, or a shared space |
| Similar name, other address | Possibly a different café |

Nothing is merged automatically.

- **While suggesting:** as the visitor types the name, show "Já está no mapa?" with the close matches. Picking one turns the suggestion into a new location or a correction.
- **In the approval queue:** each suggestion shows its possible duplicates, with the choices: already listed (discard), add as a location, update a location, or approve as new.
- **Spreadsheet import:** uses the same matching and lists doubtful rows instead of creating them.

## Updating a location

- **Visitors:** "Sugerir correção" on the place sheet: new address, closed, or wrong Instagram. The owner approves it, as with new places.
- **Owner:** edits address and coordinates in the admin. A move keeps reviews and photos, and the owner can remove badges that no longer apply.
- **Closed:** the location is marked closed and leaves the map. It is not deleted, so a later suggestion matches it.

## Merging

In the admin, the owner can merge:

- **Two cafés into one:** their locations are kept side by side.
- **Two entries for the same location:** reviews, photos and badges move to the one kept.

The merge asks for confirmation and shows what will move. The dropped name is saved as an alias, so later suggestions and imports find the café, and old links redirect.

## Choices and approaches

| Question | Chosen | Other option, and why not |
|---|---|---|
| Publishing reviews | Tap-only, no login, live at once | Google sign-in (more friction); manual approval (Agora would wait on the owner) |
| Map (proposed) | MapLibre with free OpenStreetMap tiles and clustering | Hand-drawn SVG from the shows map: crowded where cafés bunch up, and walking distance matters |
| Seeding places (proposed) | 30–50 hand-picked, imported from a spreadsheet | Google Places: terms restrict storing its data |
| Open search (proposed) | Embeddings of place profiles, results only | An AI model turning the sentence into chips: cheaper, but limited to the chips. A written answer (full RAG): costs more and can invent details |
| Menu (proposed) | Link to the place's own menu, plus item prices from reviews | Typed menus: go stale quickly |

## Reuse from mapa-dos-shows-da-cena

New repo, copying in:

- Next.js, Supabase, Vercel, `deploy.sh`
- Turnstile, rate limit, admin login, approval queue
- Bottom sheet, location button, accent-free search, light/dark theme

Not reused: hand-drawn map, shows data model, Show Scout.

## Data

- `place_profiles`: place, description, embedding
- `brands`: name, Instagram, menu link or photo, franchise flag
- `places`: brand, neighborhood, address, lat/lng, Google Maps link, status (including closed and merged into)
- `brand_aliases`: brand, other name
- `place_suggestions`: new place or correction, status
- `place_photos`: place, image, thumbnail, status, created_at
- `place_tags`: badges set by hand
- `tags`: the chip list, each marked as item or characteristic
- `reviews`: place, optional paid item and price, created_at
- `review_tags`: review, tag, liked or could improve

## Phases

1. Places, map, filters, place sheet with owner's photos, hand-set badges, admin with editing and merging.
2. Reviews, photo uploads, suggestions and corrections with the duplicate check.
3. Badges and prices from reviews, similar places, Agora.
4. Tô com sorte (a purely random version could move into phase 1).
5. Open search, once enough places have descriptions.
