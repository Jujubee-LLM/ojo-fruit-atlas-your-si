# FRUIT ATLAS — Theme Guide

## Visual Direction
Create an elegant vintage botanical encyclopedia aesthetic. The core visual tone relies on warm parchment (`#F7F0E6`) and ivory (`#FDFAF5`) backgrounds, paired with deep botanical green (`#2D5016`), muted olive (`#4A7C2F`), and burgundy (`#6B1E2E`) accents. Typography uses refined serifs: Playfair Display for headings and EB Garamond for body text. The layout is editorial with generous whitespace. Avoid childish cartoons, generic SaaS layouts, excessive gradients, and generic AI aesthetics. Fruit illustrations are large emojis (3–4rem) centered in styled circular/oval botanical frames with antique brass (`#8B7355`) borders. Smooth transitions use 400ms ease.

## Typography & Composition
- **Display & Headings**: Playfair Display for dramatic reveals, titles, and fruit names.
- **Body & Captions**: EB Garamond for descriptions, lists, and context.
- **Rhythm**: Editorial margins with a max reading width.
- **Borders & Decorations**: Vintage engravings style, with double borders and corner flourishes.

## Page Visual Structure

### 1. Landing
- **Form**: Full-viewport hero experience.
- **Focal Hierarchy**: 
  - Primary: "FRUIT ATLAS" in large vintage serif (Display).
  - Secondary: Tagline "寻找你的本命水果" in elegant script/serif styling.
  - Tertiary: Brief one-line description.
- **Controls**: "Begin Your Journey" CTA in deep botanical green.
- **Conditional States**: Secondary "Resume" prompt card if local storage session exists.
- **Decoration**: Botanical engraving border or corner flourishes in muted olive/antique brass.

### 2. Select Four Fruits
- **Form**: Searchable, filterable grid.
- **Focal Hierarchy**:
  - Top: Search bar and category tab-pills.
  - Content: Grid of 60 fruit cards. 
  - Floating/Sticky: Selection counter "X / 4 selected" and "Confirm" CTA.
- **Card Structure**: Ivory background, large emoji in botanical frame, serif fruit name, subtle category tag.
- **Interaction**: Selection state adds a burgundy highlighted border and a subtle checkmark.
- **Validation**: Confirm button only active when exactly 4 are selected.

### 3. Discover
- **Form**: Full-screen animated interstitial.
- **Focal Hierarchy**: Centered botanical motif.
- **Motion/State**: Text cycles through 6 discovery strategies with fade in/out transitions (400ms). Auto-advances after ~3s total.
- **Progress**: Dots indicator at the bottom.

### 4. Compare
- **Form**: The core pairwise arena.
- **Layout**: Two large fruit panels side by side (stacked on mobile).
- **Focal Hierarchy**:
  - Main: Fruit panels (Botanical illustration, name, 2-3 descriptors).
  - Actions: "Choose A" (Left, Green), "Choose B" (Right, Green), "Both ♡" (Center secondary), "Neither" (Secondary), "Skip →" (Tertiary).
  - Status: Progress bar "Round X of ~Y" and top-3 mini-scoreboard at the bottom.
- **Motion**: Smooth transition animation between rounds.

### 5. Final Reveal
- **Form**: Dramatic full-screen reveal.
- **Focal Hierarchy**: Large serif fruit name and tagline.
- **Motion/State**: Countdown (3…2…1…), winning fruit zooms in with botanical petal burst confetti animation.
- **Actions**: "Reveal Your Personality Card →" appears after 2s.

### 6. Fruit Personality Card
- **Form**: Elegant botanical monograph card on warm parchment with double-line antique brass borders.
- **Two Distinct Content Layers**:
  - **Layer A: Fruit Personality Profile (Fixed Identity)**:
    - Botanical Frame: Centered fruit illustration within ornamental oval/circle frame.
    - Title Group: Fruit name and prominent Chinese personality title (`personalityTitleZh`), paired with refined English personality title (`personalityTitleEn`).
    - Literary Vignette: Distinctive anthropomorphic personality description (`personalityDescriptionZh`, 40–70 characters), styled in warm serif type.
    - Sensory Keyword Chips: Three concise Chinese keyword tags (`personalityKeywordsZh`) in muted olive/ivory pills.
    - English Tagline: Memorable closing tagline (`personalityTaglineEn`) in italic serif.
  - **Layer B: User's Personal Result (Dynamic Match Interpretation)**:
    - Dedicated narrative section visually demarcated by botanical hairline dividers.
    - Personal Match Rationale: 2–4 playful, warm sentences derived dynamically from comparison history, highlighting why this fruit triumphed over alternatives and reflecting the user's preference signals.
    - Discovery Callouts: Distinct badges for Runner-up defeated (`runnerUp`) and Unexpected Discovery (`unexpectedDiscovery`) when a discovered fruit outranks initial selections.
- **Disclaimer**: Unobtrusive footnote in muted caption typography stating personality descriptions are playful fictional metaphors for entertainment only.
- **Controls & Actions**: Primary actions for "Export as Image" (rendering high-resolution canvas with botanical frame, bilingual titles, and tagline) and "Share Result", alongside a quiet "Start Over" reset action.
