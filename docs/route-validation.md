# Produck route validation checklist

## Purpose

The public Produck docs explain the hosted router's `search` and `execute` tools and list candidate providers. They do not establish the exact route IDs, schemas, auth, or content returned for this project. Verify those before backend integration.

## Candidate provider jobs

| Candidate | Intended role | What must be confirmed |
|---|---|---|
| Exa | Current web discovery and relevant source results | Query parameters, date/domain filters if available, whether results include passages or only snippets/URLs, auth and limits |
| OpenAlex | Scholarly-work discovery | Search/filter fields, abstract availability, result metadata, auth and limits |
| Wikipedia | Definitions and background | Search/summary route inputs, returned content/URL, auth and limits |

These are candidates, not guaranteed endpoints. Do not invent route IDs or field names.

## For every route, record

- Produck service/provider and route ID.
- HTTP method/path from the returned route schema.
- Required path/query/body parameters and types.
- Provider-specific credential requirement.
- Response fields useful for evidence, including title, URL, dates, abstract/snippet/content.
- Known quirks/required defaults.
- Rate/size/timeout limits if documented.
- Whether a minimal read call succeeds and what its actual response contains.

## Route discovery workflow

1. Use the hosted Produck API Router's read-only `search` to locate candidate routes by capability and provider.
2. Read the complete schema/quirks for each candidate.
3. Compare the route output with the `Source`/`Passage` fields in `system-design.md`.
4. Only after inspection, make the smallest permitted provider call using public, non-sensitive input.
5. Record failures as provider limitations. Do not work around bot controls or access restrictions.
6. Decide which sources are required for MVP and which remain optional.

## Gate

Proceed to live agent implementation only when the required route schemas, credentials, and evidence content are known. Keep the UI usable in demo-fixture mode until then.
