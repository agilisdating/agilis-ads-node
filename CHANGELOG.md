# Changelog

## 0.3.0 (2026-12-02)

### Added

- Add test funds to your Test balance (`POST /balance/test-funds`): `balance.addTestFunds()`, with the `AddTestFundsResponse` type. Test keys only; nothing is charged, and a Live key raises `PermissionError` (`E1`).

### Changed

- The bundled OpenAPI description and the generated types are refreshed from the published contract, which now includes `POST /balance/test-funds`.

## 0.2.0 (2026-11-29)

### Added

- `offers.get(offerId)`: reads one Offer (`GET /offers/{offer_id}`) in the API key's mode, with the same fields as an item of `offers.list`. An Offer of another account or of the other mode raises `NotFoundError`.
- `offers.analytics` returns three new fields: `time_zone`, `by_day` (views and clicks for each day, in that time zone) and `demographics` (views and clicks by age group and gender). A hidden group has `hidden: true` and `count: null`. New types: `GetOfferResponse`, `OfferAnalyticsDay`, `OfferDemographics`, `AudienceSplit`, `AudienceGroup` and `AudienceGenderTotal`.

### Changed

- The bundled OpenAPI description and the generated types are refreshed from the published contract. Existing fields are unchanged, and every `events.preview` field stays optional.
- The README follows the same layout as the other Agilis Advertising SDKs, with links to the developer hub, the other SDKs and the MCP server.
- Live mode is described correctly: a Live change is paid from the balance of the person who owns the API key. The Organisation balance in the Ad Portal is everyone's balances added together.
- The package homepage is the SDKs page of the developer hub.

## 0.1.1

- First version published from GitHub Actions, with npm provenance. No changes to the library.

## 0.1.0

- `events.preview` takes every field of `events.publish` (all optional), so a preview can be checked exactly as the publish would be.

- `events.edit` is always sent as a multipart `POST` with `X-HTTP-Method-Override: PATCH`, with or without an image.

- First release: a client for every operation of the Agilis Advertising API (Offers, Events, webhook endpoints and webhook events), typed parameters and responses, multipart image uploads, auto-paging, idempotency keys, dry runs, retries, typed errors and `webhooks.constructEvent`.
