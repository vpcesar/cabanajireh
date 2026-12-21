# Architecture decisions

- Single-tenant: the app serves one business whose public slug is the constant in `src/lib/site.ts`; the `company` table holds a single row and its slug is unique. Why: the multi-tenant SaaS layers (master, demo, billing) were removed on purpose.
- Legacy table names are kept: `service` = accommodations, `appointment` = reservations and manual date blocks (`is_block`), `customer` = guests. Why: renaming would break the published app's queries.
- Visitors never read or write `appointment`/`customer` directly; the public booking and check-in pages go through SECURITY DEFINER functions (`public_booked_ranges`, `create_public_reservation`, `get_checkin_by_token`). Why: no guest data may reach anon, and the price is computed in the database.
- Private per-accommodation data (lock codes, iCal links) lives only in `accommodation_secrets`, with no anon grant or policy, and no public function may return it.
- The stay price rule lives in the `quote_stay` SQL function (authoritative) and is mirrored for display in `src/lib/pricing.ts`; change both together and update `src/test/pricing.test.ts`.
- Accommodation photos go to the private `accommodation-photos` bucket and are stored on the row as long-lived signed URLs. Why: public buckets are blocked in this workspace.
- AI features call the Lovable AI Gateway through `@lovable.dev/ai-gateway` in server functions (`src/lib/*.functions.ts` + `*.server.ts`), with the model set once in `src/lib/ai.server.ts`; no Supabase Edge Functions. Why: this stack runs server logic in TanStack server functions.
- The AI check-in never puts the lock code in the model's context: server code validates the collected fields (`src/lib/checkin-rules.ts`), sets `checkin_concluido`, and only then reads `accommodation_secrets` with the service-role client and returns it. Why: a guest cannot talk the model into revealing the code.
- Editable landing content is one JSON value in `company.landing`, always read through `resolveLanding()` so empty fields fall back to defaults; the public page loads it through `getLandingData` (publishable-key client).
