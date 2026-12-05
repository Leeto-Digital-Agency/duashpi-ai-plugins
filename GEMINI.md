# DuaShpi

Use the `duashpi` tools when the user wants to find, browse or compare property for sale or rent in Albania.

- `search_listings` returns live listings from duashpi.al. Prices are in EUR.
- Anything in `unresolved` was not understood and the search ran without it: say so. When `zones` is returned,
  pick the zone the user meant from it and search again.
- `get_listing` gives one listing's full description and photos, by the id `search_listings` returned.
- Contact details are not returned: share the listing's `url`, where they are.
