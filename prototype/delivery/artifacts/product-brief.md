# FRUIT ATLAS — Product Brief

## Product Positioning

FRUIT ATLAS (寻找你的本命水果) is a playful fruit preference discovery experience designed for curious, aesthetically minded adults who enjoy personality-driven interactive content. The product is built for responsive web across desktop, tablet, and mobile browsers — requiring no installation, registration, or third-party accounts.

The core pain point it addresses is the predictability of generic quiz and recommendation experiences, which tend to be either clinically dry or cartoonishly shallow. FRUIT ATLAS differentiates by fusing an authentic, uncertainty-weighted preference learning algorithm with the editorial elegance of vintage botanical encyclopedias, producing a personalized Fruit Personality Card that feels earned, surprising, and collectible. Crucially, the product keeps two content layers deliberately separate: a fixed, authored personality identity for each of the 60 fruits, and a dynamic personal reading derived from the user's own comparison history. The result reads as "here is who this fruit is" and "here is why it matched you" — never as a scientific personality assessment. The experience is fully client-side, self-contained, and shareable, delivering high engagement without requiring ad trackers, monetization layers, or external AI dependencies.

## Feature List

### P0 — Core Experience (must ship)

| Feature | Description |
|---|---|
| 60-fruit botanical dataset | Exactly 60 unique fruits with complete metadata: id, name, emoji, category, flavorTags, textureTags, vibeTags, color, season, contextTags, personalityDescription, keywords, relatedFruitIds, plus the bilingual personality profile fields |
| Bilingual personality profile per fruit | Every fruit carries a unique Chinese personality title, a unique English personality title, a 40–70 character literary Chinese description, exactly three Chinese keywords, and a natural-English tagline — all authored individually and grounded in that fruit's real flavor, aroma, texture, appearance, and eating experience |
| Initial fruit selection | Searchable, filterable grid with real-time text and keyword search; user picks exactly 4 fruits; confirmation button activates only when exactly 4 are selected |
| Six-strategy candidate discovery engine | Deterministic candidate pool generation (pool size 20 including initial 4) using weighted scoring: Similarity (25%), Flavor (20%), Texture (15%), Visual (10%), Season & Context (10%), and Serendipity (20%). If the six strategies under-deliver on quota, the pool is topped up deterministically using a stable scored fallback (e.g., shared tag counts and ID tiebreakers) — never by random injection, so no fruit can enter the pool without a deterministic reason and the same four selections always yield the same pool |
| Adaptive pairwise comparison & ranking | Bradley-Terry / Elo online preference ranking; choices: Choose A, Choose B, Both, Neither, Skip; Neither applies a symmetric penalty without creating relative rank and records explicit rejection; Skip creates no score, affinity, or valid-count update |
| Preference-aware pair selection | Next-pair selection is deterministic given state and driven by coverage, uncertainty, and a user-preference signal. Pairs containing the user's four initial seed fruits, as well as fruits the user has actively chosen during comparisons, are prioritized to guarantee they appear early and repeatedly. Never-chosen fruits are deprioritized, and a recency penalty prevents back-to-back repeats |
| Rating-independent scheduling | Self-reinforcing rating bonuses and random jitter in pair ordering are strictly prohibited. While close matchups (low rating difference) may be rewarded to keep comparisons competitive, absolute high ratings do not grant a selection advantage. The schedule cannot self-reinforce an early winner or behave like a cache |
| Champion eligibility rule | The champion must be a fruit the user explicitly chose (at least one win or tie). If no fruit qualifies (user only pressed Skip / Neither throughout), the result is marked provisional and chosen only among fruits that actually appeared in comparisons — never a fruit that never appeared. The same rule governs the card narrative so reveal and reading always agree |
| Stopping & provisional rules | Minimum 12 valid comparisons; typically completes in 12–20 rounds; hard maximum at 24 valid comparisons; early stop when the top rating gap is decisive at ≥ 15 comparisons; flags provisional result if stopped early or with small margin |
| Final ranking & reveal | Final champion determined strictly by accumulated preferences within the eligible set (newly discovered fruits can win); dramatic animated reveal with provisional indicator if applicable |
| Personal result interpretation | A derived reading built from real session evidence: the winner's win count and head-to-head record, the runner-up it overtook, any discovered fruit that outranked the user's initial four, and the confidence framing from valid comparison count and provisional status. Written as 2–4 warm, playful Chinese sentences explaining why this fruit matched the user's demonstrated choices |
| Preference signals | Two to four short Chinese phrases summarizing the taste pattern the user actually showed, derived from the winner's flavor, texture, and vibe tags and the fruits the user consistently preferred |
| Fruit Personality Card | Parchment-styled collectible card presenting two clearly separated layers: the fruit's fixed personality profile (Chinese title, English title, description, three keyword chips, closing English tagline) and the user's personal result narrative with runner-up and unexpected discovery callouts |
| Entertainment disclaimer | A clear, unobtrusive note on the card stating that personality descriptions are playful fiction for entertainment, not psychological assessment |
| Card export | Canvas PNG export styled dynamically via document root CSS custom properties to ensure exact theme fidelity, including the personality title and tagline |
| Share | Web Share API integration with automatic fallback to clipboard copy |
| Full state persistence | Client-side session persistence across browser refreshes under localStorage with schema migration support; sessions saved before the personality fields existed still render with graceful fallbacks |
| Restart | Clean session reset returning user to the Landing view |

### P1 — Quality & Polish

| Feature | Description |
|---|---|
| Discover interstitial | Animated transition cycling through all six discovery strategy names and weights before comparisons begin |
| Running mini-scoreboard | Top-3 ranked fruits dynamically visible during Compare, updating after each evaluated round |
| Progress indicator | Contextual round counter ("Round X of ~Y") indicating progress toward convergence |
| Category filter tabs | Botanical category filters (Tropical, Berry, Citrus, Stone Fruit, Pome, Melon, Exotic, Vine) |
| Botanical decorative system | Engraved vine flourishes, double-line framing, and muted botanical accent motifs |
| Smooth state transitions | Editorial fade and slide transitions between all view states |
| Final Reveal animation | Suspenseful countdown, fruit magnification, and botanical petal accent animation |
| Editorial voice consistency | Titles, descriptions, metaphors, and keyword sets are individually written so no two fruits share a recognizable template or repeated sentence rhythm |

### P2 — Enhancement

| Feature | Description |
|---|---|
| Double-click guard | UI interaction locking during choice submission to prevent duplicate comparisons |
| Responsive layout adaptations | Seamless single-column layout on mobile; side-by-side botanical panels on desktop and tablet |
| Strategy breakdown inspection | Internal and UI transparency into which discovery strategy surfaced each candidate |

### Key User Flows

1. **Discovery flow**: Landing hero → select exactly 4 fruits → observe 6-strategy Discover interstitial → complete 12–24 adaptive pairwise comparisons → witness Final Reveal → receive Fruit Personality Card showing both the fruit's identity and the personal reading → export PNG or share.
2. **Resume flow**: Return to Landing → detect active saved session in localStorage → select Resume → restore state and continue pairwise comparison.
3. **Restart flow**: On Fruit Personality Card → select "Start Over" → clear session data → return to Landing hero.

### Experience Hooks

- **The Adaptive Comparison Arena**: Comparisons feel observant rather than robotic. As rounds progress, matchups tighten around the fruits the user has actually favored, and the running scoreboard visibly reflects the user's emerging palate.
- **The Discover Interstitial**: Serves as a deliberate editorial breather between selection and comparison, signaling structured botanical intelligence and setting anticipation.
- **The Two-Layer Card**: The crowning payoff — an 18th-century botanical field guide plate carrying the fruit's own whimsical character, followed by a distinctly framed passage that explains, in the user's own evidence, why this fruit rose to the top.
- **The Unexpected Discovery Callout**: When a fruit the user never picked at the start outranks their original favorites, the card names it explicitly — the moment that makes the result feel earned rather than predetermined.
- **The Earned Champion**: The winner is always a fruit the user actually chose during comparison, so the reveal reads as a conclusion the user reached rather than a result handed to them.
- **The Trustworthy Repeat**: Running the same four selections twice produces the same discovery pool and the same comparison schedule, so the experience feels like a reliable instrument rather than a slot machine.

## Information Architecture

Single-page application utilizing view-state routing without hard page reloads. All runtime session state is maintained in client-side storage under a versioned session key (`fruit-atlas-session`).

### Pages

1. **Landing** — Full-viewport botanical hero welcoming the user to FRUIT ATLAS. Displays main title, tagline ("寻找你的本命水果"), brief description, and primary "Begin Your Journey" call to action. Displays a conditional "Resume Session" card when a persisted session is detected.
2. **Select Four Fruits** — Searchable, filterable 60-fruit catalog. Category tab filters, live name and keyword search bar, selection counter ("X / 4 selected"), and confirmation CTA enabled strictly at 4 selections. Includes back link to Landing.
3. **Discover** — Full-screen transitional interstitial demonstrating the candidate generation engine across six weighted strategies (Similarity, Flavor, Texture, Visual, Season/Context, Serendipity). Automatically transitions to Compare.
4. **Compare** — Adaptive pairwise comparison arena. Two opposing botanical fruit cards with action controls (Choose A, Choose B, Both, Neither, Skip). Displays current progress, provisional status warning if applicable, and running top-contender scoreboard.
5. **Final Reveal** — Dramatic full-screen outcome sequence displaying the winning fruit with suspenseful reveal animations and a provisional confidence badge if evidence was narrow.
6. **Fruit Personality Card** — Archival parchment-style presentation card organized in two distinct content layers: the fruit's fixed personality profile (Chinese title as the prominent heading, English title as a secondary line, literary description, three keyword chips, closing English tagline) and, visually separated, the user's personal result narrative with preference signals, runner-up, and unexpected discovery. Export, share, and restart controls sit alongside an entertainment-only disclaimer.

### Navigation Intent

Single-page section navigation through internal view state management. The primary flow is strictly progressive: Landing → Select Four Fruits → Discover → Compare → Final Reveal → Fruit Personality Card. Backward navigation is permitted only from the Select step back to Landing; once comparisons commence, navigation is linear to maintain algorithm integrity. Session restart from the final card wipes state and returns to Landing.

### Core Conversion Path

Landing CTA → 4-fruit selection confirmed → Discover interstitial → 12–24 adaptive comparisons → Final Reveal → Fruit Personality Card (fruit identity plus personal reading, download PNG / share link).

## Visual Feel

Warm parchment and ivory surfaces carry antique botanical engravings and deep sepia typography, accented with muted botanical green, soft olive, and aged burgundy — evoking an archival botanical compendium discovered in a naturalist's library. The first viewport establishes an immediate promise of scholarly craft and tactile nostalgia: an engraved title plate and delicate vine flourishes assure the user of a thoughtful, collectible experience before the first fruit is selected, and the final card extends that same archival composure to its two-layer reading.
