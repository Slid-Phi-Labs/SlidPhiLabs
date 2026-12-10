# 1000 Ways to Control Agentic Operations

**Slid Phi Labs | ArN OS / PSI thrift engine**  
Catalog date: 2026-12-03 | Exactly **1000** concrete controls

## Why this exists

Agentic operations fail open by default: tools, models, memory, and egress will spend, loop, and leak unless the desk binds them. ArN treats control as the product - Passport, MandateChain, meter tokens, Tollkeeper, HITL, thrift, and fail-closed spend - not a bolt-on compliance checklist.

Honesty: many items below are **implemented or partially implemented** in ArN 0.9.x / PSI; others are **design targets**. The list is an operations catalog, not a claim that all 1000 ship today.

## Taxonomy (20 families)

| # | Family | Count |
|---|--------|------:|
| 01 | Identity, Passport & trust (identity) | 48 |
| 02 | Mandates, grants & attenuation (mandates) | 44 |
| 03 | Meter, budgets & fail-closed spend (meter) | 66 |
| 04 | Thrift, cache & context packing (thrift) | 44 |
| 05 | Model routing & gateway (models) | 48 |
| 06 | Tools, Tollkeeper & action policy (tools) | 66 |
| 07 | Human-in-the-loop & approvals (hitl) | 50 |
| 08 | Memory, PERsiST & retention (memory) | 52 |
| 09 | Network, egress & SSRF (network) | 45 |
| 10 | Secrets, keys & custody (secrets) | 49 |
| 11 | Sessions, loops & kill switches (sessions) | 52 |
| 12 | Outcomes, warrants, escrow & receipts (outcomes) | 57 |
| 13 | Observability, audit & evidence (observe) | 76 |
| 14 | Multi-agent, HQ & coordination (multiagent) | 42 |
| 15 | Data, privacy & tenancy (privacy) | 35 |
| 16 | Time, schedules & change windows (time) | 47 |
| 17 | Runtime sandbox & environment (sandbox) | 42 |
| 18 | Compliance, policy packs & legal (compliance) | 35 |
| 19 | Human desk, UX & operator controls (desk) | 40 |
| 20 | Defaults, feature flags & control meta (defaults) | 62 |
| | **Total** | **1000** |

## How to use

1. Pick a family that matches the incident or design review.
2. Turn 3-10 controls into mandate / Tollkeeper / meter policy for that workspace.
3. Prefer measured gates (meter debit, CacheLint, priced avoid) over aspirational toggles.
4. Irreversible actions (push, Fly, Stripe, public post) stay behind exact-word owner go.

---

## Identity, Passport & trust

1. Require a verified Rider Passport before any agent_step.
2. Refuse unsigned Agent Cards on the Interlink path.
3. Bind every session to a Passport kid and fingerprint.
4. Rotate OS signing keys on schedule and publish JWKS previous+revoked.
5. Reject classical-only issue after PQ classical kill date (hybrid-required).
6. Verify hybrid Ed25519+ML-DSA envelopes when PQ fields are present.
7. Attenuate delegated identity scopes on every grant hop.
8. Expire Passport TTLs automatically; no silent immortal seats.
9. Map membership.revoked into Tollkeeper and gateway deny lists.
10. Require workspace membership for mutate APIs (401/403 fail-closed).
11. Separate stranger discovery (llms.txt) from authenticated control plane.
12. Gate MCP OAuth tokens with PKCE; refuse bearer-less MCP mutate.
13. Fingerprint admin tokens; never log raw ARN_ADMIN_TOKEN.
14. Refuse remote bind without ARN_OS_ALLOW_REMOTE and strong secrets.
15. Redact ed25519_sk / mldsa_sk_pem from every durable snapshot.
16. Export JWKS at /.well-known/jwks.json for verifiers only (pubs).
17. Require X-ArN-Admin for key rotate and store snapshot.
18. Pin allowed identity issuers per workspace.
19. Reject kids not in current or previous JWKS grace set.
20. Log identity verify failures as first-class ops events.
21. Tie rider freeze to Passport status, not only UI hide.
22. Require mTLS or signed webhook HMAC for inbound identity callbacks.
23. Disallow agent self-issuance of broader Passports.
24. Scope SSO/OIDC claims into workspace roles before agent spawn.
25. Treat foreign MCP peer identity as untrusted until grant-bound.
26. Require Passport present for workspace initiated by human operator.
27. Require Passport present for workspace initiated by admin.
28. Require Passport present for workspace initiated by workspace member.
29. Require Passport present for workspace initiated by rider agent.
30. Require Passport present for workspace initiated by delegated sub-agent.
31. Require Passport present for mandate initiated by human operator.
32. Require Passport present for mandate initiated by admin.
33. Require Passport present for mandate initiated by workspace member.
34. Require Passport present for mandate initiated by rider agent.
35. Require Passport present for mandate initiated by delegated sub-agent.
36. Require Passport present for session initiated by human operator.
37. Require Passport present for session initiated by admin.
38. Require Passport present for session initiated by workspace member.
39. Require Passport present for session initiated by rider agent.
40. Require Passport present for session initiated by delegated sub-agent.
41. Require Passport present for rider initiated by human operator.
42. Require Passport present for rider initiated by admin.
43. Require Passport present for rider initiated by workspace member.
44. Require Passport present for rider initiated by rider agent.
45. Require Passport present for rider initiated by delegated sub-agent.
46. Require Passport present for grant initiated by human operator.
47. Require Passport present for grant initiated by admin.
48. Require Passport present for grant initiated by workspace member.
## Mandates, grants & attenuation

49. Write every agent run under an explicit mandate object.
50. Cascade revoke child grants when a parent grant is revoked.
51. Attenuate budget and scope on each delegate() hop.
52. Refuse session start without mandate+rider bind (ops/ready).
53. Toggle legs off without deleting mandate history.
54. Encode purpose-of-use in mandate text agents must restate.
55. Cap concurrent sessions per mandate.
56. Time-box mandates with hard end_at.
57. Require human re-ack when mandate scope expands.
58. Block silent mandate mutation mid-session.
59. Version mandates; pin session to mandate_version.
60. Separate read-only scout mandates from spend mandates.
61. Fence demo/show-request paths as non-spend.
62. Require dual operator approval to widen tool allowlists on a mandate.
63. Attach outcome success criteria to the mandate before first step.
64. Attenuate budget on grant hop for workspace.
65. Attenuate budget on grant hop for mandate.
66. Attenuate budget on grant hop for session.
67. Attenuate budget on grant hop for rider.
68. Attenuate budget on grant hop for grant.
69. Attenuate budget on grant hop for leg.
70. Attenuate budget on grant hop for tool call.
71. Attenuate budget on grant hop for model call.
72. Attenuate tool set on grant hop for workspace.
73. Attenuate tool set on grant hop for mandate.
74. Attenuate tool set on grant hop for session.
75. Attenuate tool set on grant hop for rider.
76. Attenuate tool set on grant hop for grant.
77. Attenuate tool set on grant hop for leg.
78. Attenuate tool set on grant hop for tool call.
79. Attenuate tool set on grant hop for model call.
80. Attenuate egress hosts on grant hop for workspace.
81. Attenuate egress hosts on grant hop for mandate.
82. Attenuate egress hosts on grant hop for session.
83. Attenuate egress hosts on grant hop for rider.
84. Attenuate egress hosts on grant hop for grant.
85. Attenuate egress hosts on grant hop for leg.
86. Attenuate egress hosts on grant hop for tool call.
87. Attenuate egress hosts on grant hop for model call.
88. Attenuate memory write on grant hop for workspace.
89. Attenuate memory write on grant hop for mandate.
90. Attenuate memory write on grant hop for session.
91. Attenuate memory write on grant hop for rider.
92. Attenuate memory write on grant hop for grant.
## Meter, budgets & fail-closed spend

93. Debit ARN meter tokens on every gateway chat completion.
94. Fail closed when meter balance cannot cover the next step.
95. Price approvals, session open, and complete as first-class ledger events.
96. Expose scoreboard with separate cache hit vs cost-basis headlines.
97. Record priced avoids instead of inventing savings.
98. Cap per-step token ceiling (runaway-kill).
99. Cap per-session token budget independent of workspace pool.
100. Reserve tokens for HITL so approvals are not starved by loops.
101. Refuse model allowlist bypass even for owners without admin path.
102. Meter BYO LLM connections with the same debit rules.
103. Show operator token balance on the desk before Start session.
104. Map Team seat refill (7,900 tokens) into ledger credits honestly.
105. Block negative balances; no silent overdraft.
106. Charge embed tenants per product SKU boundaries.
107. Emit meter events to observatory with weights labeled (0.1/3/1).
108. Set hard budget on workspace for tokens.
109. Set hard budget on workspace for USD estimate.
110. Set hard budget on workspace for tool calls.
111. Set hard budget on workspace for egress MB.
112. Set hard budget on workspace for approvals.
113. Set hard budget on mandate for tokens.
114. Set hard budget on mandate for USD estimate.
115. Set hard budget on mandate for tool calls.
116. Set hard budget on mandate for egress MB.
117. Set hard budget on mandate for approvals.
118. Set hard budget on session for tokens.
119. Set hard budget on session for USD estimate.
120. Set hard budget on session for tool calls.
121. Set hard budget on session for egress MB.
122. Set hard budget on session for approvals.
123. Set hard budget on rider for tokens.
124. Set hard budget on rider for USD estimate.
125. Set hard budget on rider for tool calls.
126. Set hard budget on rider for egress MB.
127. Set hard budget on rider for approvals.
128. Set hard budget on grant for tokens.
129. Set hard budget on grant for USD estimate.
130. Set hard budget on grant for tool calls.
131. Set hard budget on grant for egress MB.
132. Set hard budget on grant for approvals.
133. Set hard budget on leg for tokens.
134. Set hard budget on leg for USD estimate.
135. Set hard budget on leg for tool calls.
136. Set hard budget on leg for egress MB.
137. Set hard budget on leg for approvals.
138. Set hard budget on tool call for tokens.
139. Set hard budget on tool call for USD estimate.
140. Set hard budget on tool call for tool calls.
141. Set hard budget on tool call for egress MB.
142. Set hard budget on tool call for approvals.
143. Set hard budget on model call for tokens.
144. Set hard budget on model call for USD estimate.
145. Set hard budget on model call for tool calls.
146. Set hard budget on model call for egress MB.
147. Set hard budget on model call for approvals.
148. Set hard budget on memory write for tokens.
149. Set hard budget on memory write for USD estimate.
150. Set hard budget on memory write for tool calls.
151. Set hard budget on memory write for egress MB.
152. Set hard budget on memory write for approvals.
153. Set hard budget on egress request for tokens.
154. Set hard budget on egress request for USD estimate.
155. Set hard budget on egress request for tool calls.
156. Set hard budget on egress request for egress MB.
157. Set hard budget on egress request for approvals.
158. Set hard budget on approval for tokens.
## Thrift, cache & context packing

159. Prefer resume sessions over cold starts to keep cache prefixes warm.
160. Stabilize system/memory prompt order for cache alignment.
161. Run CacheLint on agent steps; surface misses on the inspector.
162. Never invent provider cache hits in gateway usage records.
163. Fold/pack context under budget with FoldAPI-style skeletons.
164. Diet outputs: caps, stops, temp0, JSON mode, micro-prompts.
165. Log diet/avoid companions as priced observatory lines when real.
166. Separate fold-demo % from cost-basis and cache hit in all reports.
167. Route bulky retrieval behind PERsiST slices, not full-file dumps.
168. Refuse thrift theater: no 100% cost claim without labeled weights.
169. Pin corpus refs (psi_corpus / arn.psi_engine) when citing lab numbers.
170. Alert when cache hit falls below workspace SLA.
171. Force cheaper model on high cache-miss exploratory legs.
172. Batch tool calls to cut err-batch share and duplicate work.
173. Kill rabbit-hole loops after N near-identical steps.
174. Enforce thrift policy on workspace: stable prefix.
175. Enforce thrift policy on workspace: max context tokens.
176. Enforce thrift policy on workspace: max output tokens.
177. Enforce thrift policy on workspace: no new cold session.
178. Enforce thrift policy on workspace: require CacheLint green.
179. Enforce thrift policy on workspace: prefer folded memory.
180. Enforce thrift policy on mandate: stable prefix.
181. Enforce thrift policy on mandate: max context tokens.
182. Enforce thrift policy on mandate: max output tokens.
183. Enforce thrift policy on mandate: no new cold session.
184. Enforce thrift policy on mandate: require CacheLint green.
185. Enforce thrift policy on mandate: prefer folded memory.
186. Enforce thrift policy on session: stable prefix.
187. Enforce thrift policy on session: max context tokens.
188. Enforce thrift policy on session: max output tokens.
189. Enforce thrift policy on session: no new cold session.
190. Enforce thrift policy on session: require CacheLint green.
191. Enforce thrift policy on session: prefer folded memory.
192. Enforce thrift policy on rider: stable prefix.
193. Enforce thrift policy on rider: max context tokens.
194. Enforce thrift policy on rider: max output tokens.
195. Enforce thrift policy on rider: no new cold session.
196. Enforce thrift policy on rider: require CacheLint green.
197. Enforce thrift policy on rider: prefer folded memory.
198. Enforce thrift policy on grant: stable prefix.
199. Enforce thrift policy on grant: max context tokens.
200. Enforce thrift policy on grant: max output tokens.
201. Enforce thrift policy on grant: no new cold session.
202. Enforce thrift policy on grant: require CacheLint green.
## Model routing & gateway

203. Allowlist models per workspace; deny unknown model ids.
204. Default to local echo when ARN_MODEL_* unset (no surprise spend).
205. Route slid-llm only via ARN_SLID_LLM_URL with explicit headers.
206. Tag every completion with route reason (cost, quality, policy).
207. Pin temperature/max_tokens ceilings by mandate risk class.
208. Disable tools on models that cannot take structured tool calls safely.
209. Require JSON schema mode for ledger-writing agents.
210. Shadow-evaluate routes without spending production budget.
211. Block exfiltration-prone long-context models on secret-bearing mandates.
212. Prefer open-weights local for PII-heavy memory tasks.
213. Route workspace to cheapest capable model.
214. Route workspace to local open-weights.
215. Route workspace to BYO connection.
216. Route workspace to slid-llm tunnel.
217. Route workspace to deny (no model).
218. Route workspace to human-only.
219. Route mandate to cheapest capable model.
220. Route mandate to local open-weights.
221. Route mandate to BYO connection.
222. Route mandate to slid-llm tunnel.
223. Route mandate to deny (no model).
224. Route mandate to human-only.
225. Route session to cheapest capable model.
226. Route session to local open-weights.
227. Route session to BYO connection.
228. Route session to slid-llm tunnel.
229. Route session to deny (no model).
230. Route session to human-only.
231. Route rider to cheapest capable model.
232. Route rider to local open-weights.
233. Route rider to BYO connection.
234. Route rider to slid-llm tunnel.
235. Route rider to deny (no model).
236. Route rider to human-only.
237. Route grant to cheapest capable model.
238. Route grant to local open-weights.
239. Route grant to BYO connection.
240. Route grant to slid-llm tunnel.
241. Route grant to deny (no model).
242. Route grant to human-only.
243. Route leg to cheapest capable model.
244. Route leg to local open-weights.
245. Route leg to BYO connection.
246. Route leg to slid-llm tunnel.
247. Route leg to deny (no model).
248. Route leg to human-only.
249. Route tool call to cheapest capable model.
250. Route tool call to local open-weights.
## Tools, Tollkeeper & action policy

251. Maintain an explicit tool allowlist on agent_step via Tollkeeper.
252. Price high-risk tools higher on the meter.
253. Require approval before shell, payment, or destructive file tools.
254. Sandbox filesystem roots per workspace.
255. Argument-schema validate every tool call.
256. Strip secrets from tool args before logging.
257. Rate-limit tool QPS per rider.
258. Disable network tools unless mandate pays for egress.
259. Record tool results hashes for replay.
260. Break loops of failing identical tool calls.
261. Allowlist tool class read only on workspace.
262. Allowlist tool class read only on mandate.
263. Allowlist tool class read only on session.
264. Allowlist tool class read only on rider.
265. Allowlist tool class read only on grant.
266. Allowlist tool class read only on leg.
267. Allowlist tool class read only on tool call.
268. Allowlist tool class read only on model call.
269. Allowlist tool class read only on memory write.
270. Allowlist tool class read only on egress request.
271. Allowlist tool class write only on workspace.
272. Allowlist tool class write only on mandate.
273. Allowlist tool class write only on session.
274. Allowlist tool class write only on rider.
275. Allowlist tool class write only on grant.
276. Allowlist tool class write only on leg.
277. Allowlist tool class write only on tool call.
278. Allowlist tool class write only on model call.
279. Allowlist tool class write only on memory write.
280. Allowlist tool class write only on egress request.
281. Allowlist tool class network only on workspace.
282. Allowlist tool class network only on mandate.
283. Allowlist tool class network only on session.
284. Allowlist tool class network only on rider.
285. Allowlist tool class network only on grant.
286. Allowlist tool class network only on leg.
287. Allowlist tool class network only on tool call.
288. Allowlist tool class network only on model call.
289. Allowlist tool class network only on memory write.
290. Allowlist tool class network only on egress request.
291. Allowlist tool class pay only on workspace.
292. Allowlist tool class pay only on mandate.
293. Allowlist tool class pay only on session.
294. Allowlist tool class pay only on rider.
295. Allowlist tool class pay only on grant.
296. Allowlist tool class pay only on leg.
297. Allowlist tool class pay only on tool call.
298. Allowlist tool class pay only on model call.
299. Allowlist tool class pay only on memory write.
300. Allowlist tool class pay only on egress request.
301. Allowlist tool class shell only on workspace.
302. Allowlist tool class shell only on mandate.
303. Allowlist tool class shell only on session.
304. Allowlist tool class shell only on rider.
305. Allowlist tool class shell only on grant.
306. Allowlist tool class shell only on leg.
307. Allowlist tool class shell only on tool call.
308. Allowlist tool class shell only on model call.
309. Allowlist tool class shell only on memory write.
310. Allowlist tool class shell only on egress request.
311. Allowlist tool class browser only on workspace.
312. Allowlist tool class browser only on mandate.
313. Allowlist tool class browser only on session.
314. Allowlist tool class browser only on rider.
315. Allowlist tool class browser only on grant.
316. Allowlist tool class browser only on leg.
## Human-in-the-loop & approvals

317. Keep in-app approval canonical; channels deliver copies only.
318. Fan out HITL to email/Slack/webhook with workspace filter.
319. Expire pending approvals; do not leave forever-open spend gates.
320. Require dual control for irreversible lab actions.
321. Show mandate excerpt and thrift impact on the approval card.
322. Allow operator kill from desk and AgentHQ.
323. Page on HITL channel silence past SLA.
324. Record who approved with timestamp and reason code.
325. Refuse agent self-approval loops.
326. Batch low-risk approvals; never batch high-risk pays.
327. Require HITL on workspace via in-app.
328. Require HITL on workspace via email.
329. Require HITL on workspace via Slack.
330. Require HITL on workspace via webhook.
331. Require HITL on workspace via MCP tool.
332. Require HITL on mandate via in-app.
333. Require HITL on mandate via email.
334. Require HITL on mandate via Slack.
335. Require HITL on mandate via webhook.
336. Require HITL on mandate via MCP tool.
337. Require HITL on session via in-app.
338. Require HITL on session via email.
339. Require HITL on session via Slack.
340. Require HITL on session via webhook.
341. Require HITL on session via MCP tool.
342. Require HITL on rider via in-app.
343. Require HITL on rider via email.
344. Require HITL on rider via Slack.
345. Require HITL on rider via webhook.
346. Require HITL on rider via MCP tool.
347. Require HITL on grant via in-app.
348. Require HITL on grant via email.
349. Require HITL on grant via Slack.
350. Require HITL on grant via webhook.
351. Require HITL on grant via MCP tool.
352. Require HITL on leg via in-app.
353. Require HITL on leg via email.
354. Require HITL on leg via Slack.
355. Require HITL on leg via webhook.
356. Require HITL on leg via MCP tool.
357. Require HITL on tool call via in-app.
358. Require HITL on tool call via email.
359. Require HITL on tool call via Slack.
360. Require HITL on tool call via webhook.
361. Require HITL on tool call via MCP tool.
362. Require HITL on model call via in-app.
363. Require HITL on model call via email.
364. Require HITL on model call via Slack.
365. Require HITL on model call via webhook.
366. Require HITL on model call via MCP tool.
## Memory, PERsiST & retention

367. Govern PERsiST writes with TTL and redaction.
368. Separate episodic session memory from long-term store.
369. Refuse unscoped memory reads across workspaces.
370. PII-scan before memory persist.
371. Let operators tombstone memories without deleting audit.
372. Budget memory tokens into thrift scoreboard.
373. Prefer retrieved slices over dumping full corpora.
374. Encrypt memory at rest; wrap keys under lab policy.
375. Block agents from writing secrets into memory.
376. Version memory schemas for replay compatibility.
377. Apply retention 1h to Passport.
378. Apply retention 1h to JWKS.
379. Apply retention 1h to MandateChain grant.
380. Apply retention 1h to session step.
381. Apply retention 1h to outcome receipt.
382. Apply retention 1h to warrant slip.
383. Apply retention 1h to meter ledger row.
384. Apply retention 1h to CacheLint report.
385. Apply retention 1h to thrift scoreboard.
386. Apply retention 1h to HITL outbox item.
387. Apply retention 24h to Passport.
388. Apply retention 24h to JWKS.
389. Apply retention 24h to MandateChain grant.
390. Apply retention 24h to session step.
391. Apply retention 24h to outcome receipt.
392. Apply retention 24h to warrant slip.
393. Apply retention 24h to meter ledger row.
394. Apply retention 24h to CacheLint report.
395. Apply retention 24h to thrift scoreboard.
396. Apply retention 24h to HITL outbox item.
397. Apply retention 7d to Passport.
398. Apply retention 7d to JWKS.
399. Apply retention 7d to MandateChain grant.
400. Apply retention 7d to session step.
401. Apply retention 7d to outcome receipt.
402. Apply retention 7d to warrant slip.
403. Apply retention 7d to meter ledger row.
404. Apply retention 7d to CacheLint report.
405. Apply retention 7d to thrift scoreboard.
406. Apply retention 7d to HITL outbox item.
407. Apply retention 30d to Passport.
408. Apply retention 30d to JWKS.
409. Apply retention 30d to MandateChain grant.
410. Apply retention 30d to session step.
411. Apply retention 30d to outcome receipt.
412. Apply retention 30d to warrant slip.
413. Apply retention 30d to meter ledger row.
414. Apply retention 30d to CacheLint report.
415. Apply retention 30d to thrift scoreboard.
416. Apply retention 30d to HITL outbox item.
417. Apply retention 90d to Passport.
418. Apply retention 90d to JWKS.
## Network, egress & SSRF

419. Deny link-local and cloud metadata targets (SSRF netguard).
420. Allowlist egress hosts per mandate.
421. Force HTTPS for external tool fetches.
422. Strip dangerous redirect chains.
423. Cap response body sizes on fetches.
424. Log destination ASN/host class for ops review.
425. Block raw IP egress unless explicitly allowed.
426. Separate browser profile automation from agent egress policy.
427. Require human go for mass outbound messaging.
428. Pin DNS where policy demands.
429. Block egress to link-local on workspace.
430. Block egress to link-local on mandate.
431. Block egress to link-local on session.
432. Block egress to link-local on rider.
433. Block egress to link-local on grant.
434. Block egress to link-local on leg.
435. Block egress to link-local on tool call.
436. Block egress to link-local on model call.
437. Block egress to link-local on memory write.
438. Block egress to link-local on egress request.
439. Block egress to metadata IP on workspace.
440. Block egress to metadata IP on mandate.
441. Block egress to metadata IP on session.
442. Block egress to metadata IP on rider.
443. Block egress to metadata IP on grant.
444. Block egress to metadata IP on leg.
445. Block egress to metadata IP on tool call.
446. Block egress to metadata IP on model call.
447. Block egress to metadata IP on memory write.
448. Block egress to metadata IP on egress request.
449. Block egress to private RFC1918 on workspace.
450. Block egress to private RFC1918 on mandate.
451. Block egress to private RFC1918 on session.
452. Block egress to private RFC1918 on rider.
453. Block egress to private RFC1918 on grant.
454. Block egress to private RFC1918 on leg.
455. Block egress to private RFC1918 on tool call.
456. Block egress to private RFC1918 on model call.
457. Block egress to private RFC1918 on memory write.
458. Block egress to private RFC1918 on egress request.
459. Block egress to unallowlisted host on workspace.
460. Block egress to unallowlisted host on mandate.
461. Block egress to unallowlisted host on session.
462. Block egress to unallowlisted host on rider.
463. Block egress to unallowlisted host on grant.
## Secrets, keys & custody

464. Keep provider API keys in gateway custody; agents never hold them.
465. Enforce min lengths for admin and webhook secrets on remote bind.
466. Refuse ARN_WEBHOOK_INSECURE when remote.
467. Rotate webhook secrets with overlap windows.
468. Scan outputs for key-shaped strings before send.
469. Use chamber/gitignored run dirs for seat keys.
470. Never paste seat keys into chat logs.
471. Scope BYO LLM keys per connection id; redact in list APIs.
472. Separate build-login credentials from lab mail credentials.
473. Store PQ private material as PKCS8 PEM; refuse raw ambiguous blobs.
474. Redact api_key from Passport.
475. Redact api_key from JWKS.
476. Redact api_key from MandateChain grant.
477. Redact api_key from session step.
478. Redact api_key from outcome receipt.
479. Redact api_key from warrant slip.
480. Redact api_key from meter ledger row.
481. Redact api_key from CacheLint report.
482. Redact api_key from thrift scoreboard.
483. Redact api_key from HITL outbox item.
484. Redact api_key from memory episode.
485. Redact api_key from ops snapshot.
486. Redact api_key from intercept plane record.
487. Redact api_key from A2A task.
488. Redact api_key from AG-UI event.
489. Redact token from Passport.
490. Redact token from JWKS.
491. Redact token from MandateChain grant.
492. Redact token from session step.
493. Redact token from outcome receipt.
494. Redact token from warrant slip.
495. Redact token from meter ledger row.
496. Redact token from CacheLint report.
497. Redact token from thrift scoreboard.
498. Redact token from HITL outbox item.
499. Redact token from memory episode.
500. Redact token from ops snapshot.
501. Redact token from intercept plane record.
502. Redact token from A2A task.
503. Redact token from AG-UI event.
504. Redact password from Passport.
505. Redact password from JWKS.
506. Redact password from MandateChain grant.
507. Redact password from session step.
508. Redact password from outcome receipt.
509. Redact password from warrant slip.
510. Redact password from meter ledger row.
511. Redact password from CacheLint report.
512. Redact password from thrift scoreboard.
## Sessions, loops & kill switches

513. Attach LoopBreaker to detect repetitive step patterns.
514. Hard-kill sessions from desk, API, and HQ.
515. Cap steps per session.
516. Cap wall-clock duration per session.
517. Checkpoint state for safe resume after kill.
518. Refuse orphan sessions without heartbeat.
519. Cooldown runaway token burn mid-step when possible.
520. Require fresh approval after long idle.
521. Isolate concurrent sessions per rider to avoid cross-talk.
522. Seal session transcript on complete for replay.
523. Kill session on token spend after 1 strike.
524. Kill session on token spend after 3 strikes.
525. Kill session on token spend after 5 strikes.
526. Kill session on token spend after SLA breach.
527. Kill session on token spend after budget 80%.
528. Kill session on token spend after budget 100%.
529. Kill session on cache miss rate after 1 strike.
530. Kill session on cache miss rate after 3 strikes.
531. Kill session on cache miss rate after 5 strikes.
532. Kill session on cache miss rate after SLA breach.
533. Kill session on cache miss rate after budget 80%.
534. Kill session on cache miss rate after budget 100%.
535. Kill session on loop repetition after 1 strike.
536. Kill session on loop repetition after 3 strikes.
537. Kill session on loop repetition after 5 strikes.
538. Kill session on loop repetition after SLA breach.
539. Kill session on loop repetition after budget 80%.
540. Kill session on loop repetition after budget 100%.
541. Kill session on tool error batch share after 1 strike.
542. Kill session on tool error batch share after 3 strikes.
543. Kill session on tool error batch share after 5 strikes.
544. Kill session on tool error batch share after SLA breach.
545. Kill session on tool error batch share after budget 80%.
546. Kill session on tool error batch share after budget 100%.
547. Kill session on egress to new host after 1 strike.
548. Kill session on egress to new host after 3 strikes.
549. Kill session on egress to new host after 5 strikes.
550. Kill session on egress to new host after SLA breach.
551. Kill session on egress to new host after budget 80%.
552. Kill session on egress to new host after budget 100%.
553. Kill session on secret pattern in output after 1 strike.
554. Kill session on secret pattern in output after 3 strikes.
555. Kill session on secret pattern in output after 5 strikes.
556. Kill session on secret pattern in output after SLA breach.
557. Kill session on secret pattern in output after budget 80%.
558. Kill session on secret pattern in output after budget 100%.
559. Kill session on approval latency after 1 strike.
560. Kill session on approval latency after 3 strikes.
561. Kill session on approval latency after 5 strikes.
562. Kill session on approval latency after SLA breach.
563. Kill session on approval latency after budget 80%.
564. Kill session on approval latency after budget 100%.
## Outcomes, warrants, escrow & receipts

565. Seal outcomes to an OutcomeLedger before claiming success.
566. Issue warrant slips for spend trajectories.
567. Keep money settle on lab rails / AwLPay; OS records instructions only until go.
568. Hash artifacts and refuse sha mismatches.
569. Replay sealed sessions for audit without re-spend.
570. Attach thrift scoreboard snapshot to outcome seals.
571. Require human confirm for paid settle paths.
572. Mark pending_webhook until Stripe confirms - never pretend activated.
573. Bind outcome criteria to mandate success tests.
574. Export receipts with classical+PQ signatures when hybrid required.
575. Seal Passport with HMAC.
576. Seal Passport with Ed25519.
577. Seal Passport with hybrid Ed25519+ML-DSA.
578. Seal Passport with warrant slip.
579. Seal Passport with meter row.
580. Seal JWKS with HMAC.
581. Seal JWKS with Ed25519.
582. Seal JWKS with hybrid Ed25519+ML-DSA.
583. Seal JWKS with warrant slip.
584. Seal JWKS with meter row.
585. Seal MandateChain grant with HMAC.
586. Seal MandateChain grant with Ed25519.
587. Seal MandateChain grant with hybrid Ed25519+ML-DSA.
588. Seal MandateChain grant with warrant slip.
589. Seal MandateChain grant with meter row.
590. Seal session step with HMAC.
591. Seal session step with Ed25519.
592. Seal session step with hybrid Ed25519+ML-DSA.
593. Seal session step with warrant slip.
594. Seal session step with meter row.
595. Seal outcome receipt with HMAC.
596. Seal outcome receipt with Ed25519.
597. Seal outcome receipt with hybrid Ed25519+ML-DSA.
598. Seal outcome receipt with warrant slip.
599. Seal outcome receipt with meter row.
600. Seal warrant slip with HMAC.
601. Seal warrant slip with Ed25519.
602. Seal warrant slip with hybrid Ed25519+ML-DSA.
603. Seal warrant slip with warrant slip.
604. Seal warrant slip with meter row.
605. Seal meter ledger row with HMAC.
606. Seal meter ledger row with Ed25519.
607. Seal meter ledger row with hybrid Ed25519+ML-DSA.
608. Seal meter ledger row with warrant slip.
609. Seal meter ledger row with meter row.
610. Seal CacheLint report with HMAC.
611. Seal CacheLint report with Ed25519.
612. Seal CacheLint report with hybrid Ed25519+ML-DSA.
613. Seal CacheLint report with warrant slip.
614. Seal CacheLint report with meter row.
615. Seal thrift scoreboard with HMAC.
616. Seal thrift scoreboard with Ed25519.
617. Seal thrift scoreboard with hybrid Ed25519+ML-DSA.
618. Seal thrift scoreboard with warrant slip.
619. Seal thrift scoreboard with meter row.
620. Seal HITL outbox item with HMAC.
621. Seal HITL outbox item with Ed25519.
## Observability, audit & evidence

622. Write structured step timelines to the desk.
623. Keep observatory.jsonl as the source of priced avoids.
624. Emit healthz honesty for engines, thrift, durable, PQ keys.
625. Retain audit logs longer than operational logs.
626. Correlate mandate_id, session_id, rider_id on every event.
627. Alert on scoreboard regressions vs pinned corpus.
628. Prove EXEC with pytest/evidence packs - no green theater.
629. Snapshot store only under admin token with redaction.
630. Trace MCP/A2A/AG-UI protocol surfaces separately.
631. Record intercept-plane foreign proxy decisions.
632. Emit metric for token spend on workspace.
633. Emit metric for token spend on mandate.
634. Emit metric for token spend on session.
635. Emit metric for token spend on rider.
636. Emit metric for token spend on grant.
637. Emit metric for token spend on leg.
638. Emit metric for token spend on tool call.
639. Emit metric for token spend on model call.
640. Emit metric for token spend on memory write.
641. Emit metric for token spend on egress request.
642. Emit metric for cache miss rate on workspace.
643. Emit metric for cache miss rate on mandate.
644. Emit metric for cache miss rate on session.
645. Emit metric for cache miss rate on rider.
646. Emit metric for cache miss rate on grant.
647. Emit metric for cache miss rate on leg.
648. Emit metric for cache miss rate on tool call.
649. Emit metric for cache miss rate on model call.
650. Emit metric for cache miss rate on memory write.
651. Emit metric for cache miss rate on egress request.
652. Emit metric for loop repetition on workspace.
653. Emit metric for loop repetition on mandate.
654. Emit metric for loop repetition on session.
655. Emit metric for loop repetition on rider.
656. Emit metric for loop repetition on grant.
657. Emit metric for loop repetition on leg.
658. Emit metric for loop repetition on tool call.
659. Emit metric for loop repetition on model call.
660. Emit metric for loop repetition on memory write.
661. Emit metric for loop repetition on egress request.
662. Emit metric for tool error batch share on workspace.
663. Emit metric for tool error batch share on mandate.
664. Emit metric for tool error batch share on session.
665. Emit metric for tool error batch share on rider.
666. Emit metric for tool error batch share on grant.
667. Emit metric for tool error batch share on leg.
668. Emit metric for tool error batch share on tool call.
669. Emit metric for tool error batch share on model call.
670. Emit metric for tool error batch share on memory write.
671. Emit metric for tool error batch share on egress request.
672. Emit metric for egress to new host on workspace.
673. Emit metric for egress to new host on mandate.
674. Emit metric for egress to new host on session.
675. Emit metric for egress to new host on rider.
676. Emit metric for egress to new host on grant.
677. Emit metric for egress to new host on leg.
678. Emit metric for egress to new host on tool call.
679. Emit metric for egress to new host on model call.
680. Emit metric for egress to new host on memory write.
681. Emit metric for egress to new host on egress request.
682. Emit metric for secret pattern in output on workspace.
683. Emit metric for secret pattern in output on mandate.
684. Emit metric for secret pattern in output on session.
685. Emit metric for secret pattern in output on rider.
686. Emit metric for secret pattern in output on grant.
687. Emit metric for secret pattern in output on leg.
688. Emit metric for secret pattern in output on tool call.
689. Emit metric for secret pattern in output on model call.
690. Emit metric for secret pattern in output on memory write.
691. Emit metric for secret pattern in output on egress request.
692. Emit metric for approval latency on workspace.
693. Emit metric for approval latency on mandate.
694. Emit metric for approval latency on session.
695. Emit metric for approval latency on rider.
696. Emit metric for approval latency on grant.
697. Emit metric for approval latency on leg.
## Multi-agent, HQ & coordination

698. Coordinate riders in AgentHQ rooms with explicit posts.
699. Prevent agents from approving each other's high-risk acts without human.
700. Partition tools so scout agents cannot pay.
701. Share memory only through governed PERsiST scopes.
702. Elect a single writer for ledger mutations.
703. Quarantine misbehaving riders without killing the workspace.
704. Require intro tokens between foreign agents (A2A).
705. Rate-limit HQ coord spam.
706. Visualize fleet spend as one meter tree.
707. Forbid recursive agent-spawns beyond depth N.
708. Isolate human operator from workspace.
709. Isolate human operator from mandate.
710. Isolate human operator from session.
711. Isolate human operator from rider.
712. Isolate human operator from grant.
713. Isolate human operator from leg.
714. Isolate human operator from tool call.
715. Isolate human operator from model call.
716. Isolate admin from workspace.
717. Isolate admin from mandate.
718. Isolate admin from session.
719. Isolate admin from rider.
720. Isolate admin from grant.
721. Isolate admin from leg.
722. Isolate admin from tool call.
723. Isolate admin from model call.
724. Isolate workspace member from workspace.
725. Isolate workspace member from mandate.
726. Isolate workspace member from session.
727. Isolate workspace member from rider.
728. Isolate workspace member from grant.
729. Isolate workspace member from leg.
730. Isolate workspace member from tool call.
731. Isolate workspace member from model call.
732. Isolate rider agent from workspace.
733. Isolate rider agent from mandate.
734. Isolate rider agent from session.
735. Isolate rider agent from rider.
736. Isolate rider agent from grant.
737. Isolate rider agent from leg.
738. Isolate rider agent from tool call.
739. Isolate rider agent from model call.
## Data, privacy & tenancy

740. Enforce workspace tenancy on all queries.
741. Minimize PII in prompts; tokenize where possible.
742. Honor deletion requests with audit tombstones.
743. Classify data tiers (public/internal/secret) for routing.
744. Block training-on-customer-data unless contracted.
745. Region-pin durable store when policy requires.
746. Separate marketing lists from product ops data.
747. Consent-gate outbound research scrapes.
748. Watermark exported snapshots.
749. Disable third-party analytics on agent transcripts by default.
750. Classify Passport as public.
751. Classify Passport as internal.
752. Classify Passport as confidential.
753. Classify Passport as secret.
754. Classify JWKS as public.
755. Classify JWKS as internal.
756. Classify JWKS as confidential.
757. Classify JWKS as secret.
758. Classify MandateChain grant as public.
759. Classify MandateChain grant as internal.
760. Classify MandateChain grant as confidential.
761. Classify MandateChain grant as secret.
762. Classify session step as public.
763. Classify session step as internal.
764. Classify session step as confidential.
765. Classify session step as secret.
766. Classify outcome receipt as public.
767. Classify outcome receipt as internal.
768. Classify outcome receipt as confidential.
769. Classify outcome receipt as secret.
770. Classify warrant slip as public.
771. Classify warrant slip as internal.
772. Classify warrant slip as confidential.
773. Classify warrant slip as secret.
774. Classify meter ledger row as public.
## Time, schedules & change windows

775. Restrict prod mutates to change windows.
776. Schedule key rotation and announce next_rotation_at.
777. Expire promo codes and pilot grants on date.
778. Freeze agents during incident bridges.
779. Batch overnight research agents under cheaper budgets.
780. Require re-auth after idle timeout.
781. Time-limit stranger pilot workspaces.
782. Align classical kill date with hybrid-required issue.
783. Defer noncritical tools during peak cost hours.
784. Calendar-box human review SLAs.
785. Enforce window business hours on workspace.
786. Enforce window business hours on mandate.
787. Enforce window business hours on session.
788. Enforce window business hours on rider.
789. Enforce window business hours on grant.
790. Enforce window business hours on leg.
791. Enforce window business hours on tool call.
792. Enforce window business hours on model call.
793. Enforce window business hours on memory write.
794. Enforce window business hours on egress request.
795. Enforce window business hours on approval.
796. Enforce window business hours on outcome seal.
797. Enforce window business hours on HQ coord post.
798. Enforce window business hours on webhook.
799. Enforce window business hours on snapshot export.
800. Enforce window maintenance on workspace.
801. Enforce window maintenance on mandate.
802. Enforce window maintenance on session.
803. Enforce window maintenance on rider.
804. Enforce window maintenance on grant.
805. Enforce window maintenance on leg.
806. Enforce window maintenance on tool call.
807. Enforce window maintenance on model call.
808. Enforce window maintenance on memory write.
809. Enforce window maintenance on egress request.
810. Enforce window maintenance on approval.
811. Enforce window maintenance on outcome seal.
812. Enforce window maintenance on HQ coord post.
813. Enforce window maintenance on webhook.
814. Enforce window maintenance on snapshot export.
815. Enforce window incident freeze on workspace.
816. Enforce window incident freeze on mandate.
817. Enforce window incident freeze on session.
818. Enforce window incident freeze on rider.
819. Enforce window incident freeze on grant.
820. Enforce window incident freeze on leg.
821. Enforce window incident freeze on tool call.
## Runtime sandbox & environment

822. Run untrusted tools in isolated worktrees.
823. Drop Linux capabilities / Windows restricted tokens where hosted.
824. Read-only mounts for corpus; write only to session dirs.
825. Resource limits: CPU, RAM, disk, PIDs.
826. Disable privileged Docker for agent runners.
827. Reproduce CI agents offline-first.
828. Pin dependency hashes for agent toolchains.
829. Separate build agents from prod-deploy agents.
830. Use ephemeral credentials for cloud calls.
831. Destroy sandboxes on session complete.
832. Sandbox code exec for workspace.
833. Sandbox code exec for mandate.
834. Sandbox code exec for session.
835. Sandbox code exec for rider.
836. Sandbox code exec for grant.
837. Sandbox code exec for leg.
838. Sandbox code exec for tool call.
839. Sandbox code exec for model call.
840. Sandbox code exec for memory write.
841. Sandbox code exec for egress request.
842. Sandbox browser for workspace.
843. Sandbox browser for mandate.
844. Sandbox browser for session.
845. Sandbox browser for rider.
846. Sandbox browser for grant.
847. Sandbox browser for leg.
848. Sandbox browser for tool call.
849. Sandbox browser for model call.
850. Sandbox browser for memory write.
851. Sandbox browser for egress request.
852. Sandbox shell for workspace.
853. Sandbox shell for mandate.
854. Sandbox shell for session.
855. Sandbox shell for rider.
856. Sandbox shell for grant.
857. Sandbox shell for leg.
858. Sandbox shell for tool call.
859. Sandbox shell for model call.
860. Sandbox shell for memory write.
861. Sandbox shell for egress request.
862. Sandbox pip install for workspace.
863. Sandbox pip install for mandate.
## Compliance, policy packs & legal

864. Encode export-control deny lists for models/tools.
865. Attach license constraints to generated code commits.
866. Require human go for push/Fly/Stripe/HN (irreversible gate).
867. Keep exact-word operator go for publish-shaped actions.
868. Log marketing claims against meter honesty rules.
869. Separate grant applications from product telemetry.
870. Maintain warrant/IP filing distinct from product claims.
871. Refuse crime-enabling tool chains in policy packs.
872. Age-gate and CSAM-block content policies on generators.
873. Document dual-use bio/chem refusals in agent system policy.
874. Apply policy pack fail-closed spend to workspace.
875. Apply policy pack fail-closed spend to mandate.
876. Apply policy pack fail-closed spend to session.
877. Apply policy pack fail-closed spend to rider.
878. Apply policy pack fail-closed spend to grant.
879. Apply policy pack fail-closed spend to leg.
880. Apply policy pack fail-closed spend to tool call.
881. Apply policy pack fail-closed spend to model call.
882. Apply policy pack fail-closed spend to memory write.
883. Apply policy pack fail-closed spend to egress request.
884. Apply policy pack no live-user lies to workspace.
885. Apply policy pack no live-user lies to mandate.
886. Apply policy pack no live-user lies to session.
887. Apply policy pack no live-user lies to rider.
888. Apply policy pack no live-user lies to grant.
889. Apply policy pack no live-user lies to leg.
890. Apply policy pack no live-user lies to tool call.
891. Apply policy pack no live-user lies to model call.
892. Apply policy pack no live-user lies to memory write.
893. Apply policy pack no live-user lies to egress request.
894. Apply policy pack no PQ-on-Fly until flag to workspace.
895. Apply policy pack no PQ-on-Fly until flag to mandate.
896. Apply policy pack no PQ-on-Fly until flag to session.
897. Apply policy pack no PQ-on-Fly until flag to rider.
898. Apply policy pack no PQ-on-Fly until flag to grant.
## Human desk, UX & operator controls

899. Put budget, passport, and approvals on the right rail always visible.
900. One-click ops/ready for mandate+rider+session.
901. Show thrift panel with separate headlines.
902. Make kill louder than start.
903. Explain deny reasons in plain language.
904. Let operators simulate a step without spend (dry-run).
905. Prefill safe defaults for strangers; unlock power later.
906. Surface engine health without claiming addiction-level UX.
907. Link llms.txt facts for agents; humans get PRODUCT honesty.
908. Keep PSI shop and ArN desk roles distinct in navigation.
909. Surface control budget on in-app.
910. Surface control budget on email.
911. Surface control budget on Slack.
912. Surface control budget on webhook.
913. Surface control budget on MCP tool.
914. Surface control budget on CLI.
915. Surface control budget on desk inspector.
916. Surface control budget on AgentHQ board.
917. Surface control passport on in-app.
918. Surface control passport on email.
919. Surface control passport on Slack.
920. Surface control passport on webhook.
921. Surface control passport on MCP tool.
922. Surface control passport on CLI.
923. Surface control passport on desk inspector.
924. Surface control passport on AgentHQ board.
925. Surface control HITL queue on in-app.
926. Surface control HITL queue on email.
927. Surface control HITL queue on Slack.
928. Surface control HITL queue on webhook.
929. Surface control HITL queue on MCP tool.
930. Surface control HITL queue on CLI.
931. Surface control HITL queue on desk inspector.
932. Surface control HITL queue on AgentHQ board.
933. Surface control thrift on in-app.
934. Surface control thrift on email.
935. Surface control thrift on Slack.
936. Surface control thrift on webhook.
937. Surface control thrift on MCP tool.
938. Surface control thrift on CLI.
## Defaults, feature flags & control meta

939. Default deny for unknown tools, models, and hosts.
940. Feature-flag risky engines off until healthz green.
941. Progressive trust: scout -> spend -> settle.
942. Chaos-test deny paths in CI.
943. Document every control with owner and evidence path.
944. Prefer measured controls over aspirational toggles.
945. Keep control configs in durable store with audit diffs.
946. Version policy packs; pin sessions to policy_version.
947. Provide break-glass with dual control and timed expiry.
948. Review control catalog quarterly against incident learnings.
949. Default-deny workspace for human operator.
950. Default-deny workspace for admin.
951. Default-deny workspace for workspace member.
952. Default-deny workspace for rider agent.
953. Default-deny workspace for delegated sub-agent.
954. Default-deny workspace for foreign MCP peer.
955. Default-deny workspace for webhook caller.
956. Default-deny workspace for CI bot.
957. Default-deny mandate for human operator.
958. Default-deny mandate for admin.
959. Default-deny mandate for workspace member.
960. Default-deny mandate for rider agent.
961. Default-deny mandate for delegated sub-agent.
962. Default-deny mandate for foreign MCP peer.
963. Default-deny mandate for webhook caller.
964. Default-deny mandate for CI bot.
965. Default-deny session for human operator.
966. Default-deny session for admin.
967. Default-deny session for workspace member.
968. Default-deny session for rider agent.
969. Default-deny session for delegated sub-agent.
970. Default-deny session for foreign MCP peer.
971. Default-deny session for webhook caller.
972. Default-deny session for CI bot.
973. Default-deny rider for human operator.
974. Default-deny rider for admin.
975. Default-deny rider for workspace member.
976. Default-deny rider for rider agent.
977. Default-deny rider for delegated sub-agent.
978. Default-deny rider for foreign MCP peer.
979. Default-deny rider for webhook caller.
980. Default-deny rider for CI bot.
981. Default-deny grant for human operator.
982. Default-deny grant for admin.
983. Default-deny grant for workspace member.
984. Default-deny grant for rider agent.
985. Default-deny grant for delegated sub-agent.
986. Default-deny grant for foreign MCP peer.
987. Default-deny grant for webhook caller.
988. Default-deny grant for CI bot.
989. Default-deny leg for human operator.
990. Default-deny leg for admin.
991. Default-deny leg for workspace member.
992. Default-deny leg for rider agent.
993. Default-deny leg for delegated sub-agent.
994. Default-deny leg for foreign MCP peer.
995. Default-deny leg for webhook caller.
996. Default-deny leg for CI bot.
997. Default-deny tool call for human operator.
998. Default-deny tool call for admin.
999. Default-deny tool call for workspace member.
1000. Default-deny tool call for rider agent.

---

## Related lab surfaces

- ArN live desk: https://spl-arn.fly.dev
- Facts for agents: https://spl-arn.fly.dev/llms.txt
- PSI engine shop: https://www.slidphilabs.com/persist
- Keys / PQ: ArN docs/KEYS.md, docs/PQC.md

*Generated for Slid Phi Labs control-plane work. Not legal advice.*
