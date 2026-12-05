# DuaShpi MCP server

DuaShpi's MCP server lets Claude and ChatGPT search the live property listings on [duashpi.al](https://duashpi.al):
homes, land and commercial property for sale and rent across Albania. It is read-only, needs no account and never
returns a seller's phone number or email; each listing links to its page on duashpi.al, where those are.

| | |
|---|---|
| Server URL | `https://duashpi.al/mcp` |
| Transport | Streamable HTTP, stateless (one JSON-RPC message per `POST`; `GET` answers 405) |
| Authentication | None |
| Protocol versions | `2025-11-25`, `2025-06-18` |
| Tools | `search_listings`, `get_listing` (both read-only) |
| UI | An MCP Apps widget, `ui://duashpi/listings.html`: listing cards and a map behind a "Show map" button |

The server answers only Anthropic's and OpenAI's servers, so it works in Claude and ChatGPT chats. Clients that
connect from the user's own computer, such as Claude Code or MCP Inspector, are refused.

## Language

Both tools take `language`: `sq` (Albanian), `en` (English) or `it` (Italian), the language the user writes in.
Listing titles, descriptions, labels, listing links and the search link come back in it, and so does the widget's
text. Without it the server answers in Albanian.

## `search_listings`

Finds listings that match every filter given, newest first unless another sort is asked for.

### Arguments

| Argument | Type | Meaning |
|---|---|---|
| `language` | `sq`, `en`, `it` | Language of the answer |
| `filters.listing_type` | `rent`, `sale` | Deal |
| `filters.property_type` | list of `apartment`, `studio`, `duplex`, `penthouse`, `house`, `villa`, `land`, `office`, `shop`, `business`, `bar-restaurant`, `hotel`, `warehouse`, `factory`, `parking` | Any of these types |
| `filters.city` | string | One city, such as `Tirane` or `Durres`; "Tiranë", "Tirana" and "Durrësi" also work |
| `filters.zone` | list of strings | Any of these zones, such as `Astiri` or `Blloku` |
| `filters.price_min`, `filters.price_max` | number | Price in EUR (monthly rent, or sale price) |
| `filters.area_min`, `filters.area_max` | number | Area in m² |
| `filters.bedrooms` | integer | Exactly this many bedrooms (a "2+1" has 2) |
| `filters.bathrooms` | integer | Exactly this many bathrooms |
| `filters.furnished` | list of `fully_furnished`, `semi_furnished`, `not_furnished` | Any of these |
| `filters.parking` | list of `included`, `included_with_extra_price`, `no_parking` | Any of these |
| `sort` | `newest` (default), `price_asc`, `price_desc` | `newest` orders by `published_at` |
| `limit` | 1–10 (default 6) | How many listings to return |
| `offset` | 0–50 | How many listings to skip; pass the previous answer's `next_offset` for the next page |

### Answer

| Field | Meaning |
|---|---|
| `items` | The listings: `id`, `title`, `price` and `currency` (EUR; missing when the price is on request), `image`, `url` (the listing page), `attributes` (type, city, zone, bedrooms, bathrooms, area, furnishing, parking, balcony, elevator, renovated), `published_at` (the day it was last published or refreshed) and `lat`/`lng` when it has a location |
| `total` | How many listings match all of `applied_filters` |
| `applied_filters` | The filters the search used, with place names in their stored spelling |
| `unresolved` | Values that were not understood, such as `zone: Atlantis`; the search ran without them |
| `zones` | When a zone was not understood in a chosen city: that city's zone names, to search again with one |
| `next_offset` | The `offset` for the next page, or null when there is none |
| `results_url` | The same search on duashpi.al |
| `language` | The language of the answer |

## `get_listing`

Returns one listing by the `id` `search_listings` gave: everything in a search result plus the full `description`
and up to 12 `images`.

| Argument | Type | Meaning |
|---|---|---|
| `id` | string | The listing's id |
| `language` | `sq`, `en`, `it` | Language of the answer |

A listing that is no longer published answers "No listing with that id is available."

## Limits

- At most 10 listings a call, and results up to the 60th of a search (`offset` up to 50).
- Only published, available listings are returned; no contact details, ever.

## Examples

- "Find 2-bedroom apartments for rent in Tirana under €700."
- "Show houses for sale in Durrës under €150,000."
- "Kërko apartamente 1+1 për shitje në Bllok, Tiranë."
- "Tell me more about the second one."

## Privacy and support

The server reads only public listings. It keeps no account or search history for the people who use it; like the
rest of duashpi.al, its web server logs each request. See duashpi.al's
[privacy policy](https://duashpi.al/en/privacy-policy) and [terms of service](https://duashpi.al/en/terms-of-service).
Questions: [duashpi.al](https://duashpi.al/en/about-us), duashpi@gmail.com.
