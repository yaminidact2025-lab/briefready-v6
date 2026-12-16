# BriefReady: accuracy and limitations

## Measured accuracy (per category, first requirement per category)

| Set | Messages | Checks | Correct | Notes |
|---|---|---|---|---|
| Tuning | 20 | 88 | 80 (91%) | Regexes were developed while looking at this set. Optimistic. |
| Holdout | 14 | 51 | 41 (80%) | Labelled before the heuristic changed in this round. Its misses were measured first (40/51, 78%). One rule was then added for a feature list from a client reply, so this set is no longer unseen. Treat 80% as an upper bound. |

Run `npm test` to see the numbers and the list of misses.

## Known misses (from the holdout set)

- **Timeline:** relative phrases such as "ideally in a month", "3 weeks from signing", "end of month" are not all detected. Only "by/before/on <weekday>", "next week/month", "in N days/weeks", "asap", "urgent", and calendar dates are.
- **Deliverables:** only a fixed list of nouns is recognised ("website", "app", "logo" ...). "tool", "integration", "CRM" are missed. A deliverable with no features is UNCLEAR only when its noun is on the list.
- **Content ownership:** "from our marketing team", "content is ready" are not recognised. Only "we/client will provide", "responsible for ...", "content provided" are.
- **Tech stack:** a fixed list of platforms. Tools such as Salesforce are missed.

## Conflicting client replies

- A reply that states a different budget or date is flagged with a warning. The brief keeps the first budget or date it found. The freelancer must check the value and edit the SOW line if the client changed their mind.
- Replies can add evidence (new status, new quote) but cannot remove an earlier quote. If a client withdraws a requirement, the freelancer must note it manually.

## Replies and evidence

- A status changes only when the combined source gives a verbatim quote at the stated offsets. A quote that is not in the source is downgraded to MISSING.
- Matching a quote does not prove that it supports the status. Human review is still required.
- The heuristic takes the first match per category. Replies are appended after the original, so the original wins when both mention the same category.

## Scoring

- Five scored dimensions with configurable weights. Cap: MISSING in a blocking dimension caps at 40, UNCLEAR caps at 70.
- Budget, visual style and references are shown but not scored.

## Privacy

- Offline mode runs entirely in the browser and stores nothing after "End session".
- Hosted mode asks for consent before every call. Drafts are saved in IndexedDB only in hosted mode.
- The NDA checkbox recommends offline mode. It does not block hosted mode.

## Not yet built

- Playwright end-to-end tests.
- Dashboard, audit history, dark theme.
- Real Gemini and OpenAI calls have not been tested with keys in this environment.
- PDF export has not been opened and checked in a browser in this environment.
