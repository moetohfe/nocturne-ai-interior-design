# Nocturne — AI Interior Design Platform (Phase 3)

A cinematic 3D showroom you can walk through, customize, and brief. Visitors arrive in a dark atrium, enter a three-room house, recolor and re-material the furniture, change the light, and describe their own room to the AI design assistant. The assistant is the Phase 1–2 brief engine in `main.py`, and its restrictions are enforced by the backend for every choice the visitor makes in 3D.

- **Backend:** Python, FastAPI and Pydantic. All Python application code is still in `main.py`.
- **Frontend:** React 19, Vite, TypeScript, Three.js, React Three Fiber, Drei, postprocessing, GSAP, Tailwind CSS 4, and Zustand, in `frontend/`.
- **Phase 2 backup:** `backups/phase2/` (untouched).

## Run it

### Option A: one command, using the prebuilt site (no Node needed)

```bash
pip install -r requirements.txt
python main.py
```

Open **http://127.0.0.1:8000**. FastAPI serves the built site from `frontend/dist`, together with the API at `/api/...` and the Swagger docs at `/docs`.

### Option B: frontend development (hot reload)

```bash
# terminal 1 — backend
python main.py

# terminal 2 — frontend (Node 20+)
cd frontend
npm install
npm run dev          # http://localhost:5173, proxies /api to http://127.0.0.1:8000
```

After changing frontend code, run `npm run build` to refresh `frontend/dist` for Option A. `npm run typecheck` runs the TypeScript checks.

### Tests

```bash
pytest main.py -v                                   # 31 backend tests
python main.py evaluate                             # 126 scenarios
python main.py evaluate --cases heldout_cases.json  # 25 held-out scenarios
```

## Public deployment

**Live site:** https://nocturne-ai-interior-design.vercel.app  
**API:** https://nocturne-api-9vm7.onrender.com (health: `/health`, docs: `/docs`)

The live site is split across two free hosts:

| Part | Host | Config |
|---|---|---|
| 3D frontend (static Vite build) | Vercel, project root `frontend/` | `frontend/vercel.json` |
| Design-brief API (`main.py`) | Render web service | `render.yaml` (Blueprint) |

**Backend on Render.** New → Blueprint → pick this repository. Render reads `render.yaml`, installs `requirements.txt`, and runs `uvicorn main:app --proxy-headers`. It checks `/health`. Set these environment variables in the Render dashboard, never in the repository:

- `CORS_ORIGINS`: the Vercel URL, for example `https://your-project.vercel.app`. This must be an exact origin; `*` is ignored.
- `RATE_LIMIT_PER_MINUTE`: POSTs per visitor IP per minute (default 120).
- Optional: `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`. These stay on the server. The public site runs rule-based by default, and the full Phase 2 engine and restriction checks need no key.

**Frontend on Vercel.** Import the repository and set **Root Directory** to `frontend`. Add `VITE_API_BASE=https://<your-render-service>.onrender.com` as an environment variable, then deploy. `VITE_*` values are compiled into public JavaScript, so only the public API URL goes there, never a key.

On the free plan, Render puts the API to sleep after about 15 minutes idle. The site pings `/health` on load so the API wakes while the intro plays, and API calls allow up to 75 seconds for that first wake-up.

## The experience

| Stage | What happens |
|---|---|
| **Loading** | A full-screen curtain with real asset progress. The 3D engine downloads as a separate chunk behind it. |
| **Opening** | A 6-second GSAP camera dolly into the Atrium: a stepped stone plinth, a dark colonnade against a glowing sun disc, lounge chairs, a live-edge table, an arc lamp, and glowing orbs reflected in a polished floor. The headline reveals line by line. |
| **House** | Three rooms (Living, Dining, Bedroom) with real walls, doorways, windows, ceilings and cove lighting. The camera travels through the doorways. |
| **Navigation** | Scroll (one room per gesture), ← / → keys, the room names in the header, or the arrows at the bottom. Drag to look around within limits. On touch screens, pinch to move closer. |
| **Customize** | Click a white hotspot or any piece to select it (it gets an outline). Change color, fabric (velvet, linen, bouclé, leather), wood, stone top or metal finish, swap the sofa model, change wall color and floor material, or hide the plant. Changes update the scene immediately. |
| **Lighting** | Day, golden hour or night (window glow, sun disc, ambient and image-based light), lamp warmth from 2200 to 5600 K, a dimmer, and lamps on/off. |
| **Reset** | Reset the current room, or the whole house including lighting. |
| **AI assistant** | Describe the room in plain language. The panel shows the backend's brief: summary, style, colors to use and avoid, furniture, materials, mood, layout, conflicts, missing information and follow-up questions. **Apply palette** maps the brief's colors and materials onto the current room. |

## Architectural decisions

**1. The backend stays the single source of truth for restrictions.**
When a brief is generated, the frontend asks the backend which catalog choices its restrictions rule out (`POST /api/v1/check-selection`), and those swatches appear struck through. Clicking a swatch while a brief is active is approved by the backend first. If the backend can't be reached, the change is not applied. **Apply palette** works the same way: the frontend only translates color names into scene choices, then the backend re-checks every proposed choice before anything changes. The frontend contains no restriction logic it could get wrong or bypass. The 3D catalog uses color names from the backend's color knowledge base ("Charcoal", "Terracotta", "Sage green"…), so the backend can judge each one.

**2. Backend changes are additive.**
`main.py` gained a CORS allow-list read from `CORS_ORIGINS` (a `*` value is ignored), `POST /api/v1/check-selection`, and static serving of `frontend/dist`. `GET /` serves the website when it has been built, and redirects to `/docs` otherwise, as before. No existing endpoint, field or response shape changed. Browser testing also turned up a Phase 2 language bug: in "no black, oak and linen", oak was treated as avoided. It is fixed in place, with a regression test.

**3. Real 3D assets plus procedural modeling.**
Five furniture models (velvet sofa, lounge chair, wood-and-leather sofa, plant and vase) are real glTF assets from the Khronos sample collection. See `frontend/public/models/CREDITS.md` for authors and licenses. They were compressed from 33 MB to 3.9 MB with meshopt and WebP. Their fabric materials are replaced per instance, so they can be recolored. Everything else is modeled in code at real-world scale: the architecture, tables, chairs, pendants, bed, nightstands and arc lamp. Wood, planks, travertine, marble, concrete, plaster and the woven rug are procedural textures generated in the browser, so they add almost nothing to the download.

**4. Performance by construction.**
- **Code splitting:** the 3D engine is a separate chunk (the first screen needs 109 KB gzipped of JavaScript).
- **Model preloading:** house models start downloading after the opening has rendered.
- **Constant light count:** room lighting uses a fixed pool of six point lights that are re-targeted and cross-faded on each room change. The light count never changes, so shaders are never recompiled mid-flight.
- **Reflections only when visible:** the reflective floor renders only while the Atrium is on screen.
- **Baked shadows:** contact shadows are rendered once per change, not every frame.
- **Cheaper glass:** the vase uses plain glass instead of transmission, which would render the whole scene a second time.
- **Adaptive quality:** a performance monitor lowers the resolution and anti-aliasing on slow devices.
- **No runtime downloads beyond the site:** fonts are bundled, and image-based lighting comes from in-scene light panels.

**5. Resilience and accessibility.**
- **No WebGL:** browsers without WebGL get an elegant text page with the full AI assistant.
- **Render errors:** a 3D render failure falls back the same way.
- **API errors:** the assistant explains failures in plain language (backend down, timeout, validation errors).
- **Keyboard access:** hotspots are real buttons, so the house can be explored by keyboard. The arrow keys move between rooms and Escape closes things.
- **Reduced motion:** with `prefers-reduced-motion`, the camera cuts instead of gliding and the text appears without animation.
- **Phone layout:** a wider lens and pulled-back camera keep rooms framed, panels become solid bottom sheets, and controls are compact.

**6. Secrets stay out of the frontend.**
The frontend has no API keys. The optional LLM key is read only by the backend, from `.env`, which is git-ignored. `frontend/.env.example` warns that anything prefixed `VITE_` ships to the browser.

## What was tested (actual runs)

- **Backend:** `pytest main.py` passes 31 tests: the 27 Phase 2 tests plus check-selection, CORS allow/deny, the list-negation regression, and the rate limit and security headers. The evaluation still passes 126/126, and the held-out set 24/25.
- **Frontend:** `tsc` type checking is clean, and the production build succeeds.
- **Full user journey in a real browser** (headless Chrome, scripted with Playwright against the live backend), at 1440×900, 1024×768 and 390×844:
  - loading, then the opening, then entering the house
  - selecting the sofa and recoloring it (verified visually in screenshots)
  - night lighting
  - moving to the dining room and bedroom by keyboard
  - generating a brief
  - applying it to the living room (backend-approved)
  - trying to pick Charcoal: refused by the backend with "Gray (all shades)"
  - zero console errors or page errors
- **Failure paths:**
  - WebGL disabled: the fallback page appears and the assistant still works.
  - Vite dev server: the proxy to the backend works.
  - Backend stopped: a clear error message, no crash.
  - Reduced motion and keyboard-only navigation work.
- **Bugs found by these tests and fixed:**
  - the hotspots sat in the wrong place;
  - focusing an off-screen hotspot scrolled the 3D view away (the container now uses `overflow: clip`);
  - the outline effect needed meshes, not groups;
  - GSAP lag smoothing froze the intro on slow frames;
  - a selection context rebuilt the post-processing chain;
  - the phone framing was too tight;
  - the list-negation bug in the language engine.

### Limits of that testing

- The browser tests ran on CPU software rendering (SwiftShader), not a GPU. Visual output and behavior are representative, but frame rates are not. Check smoothness on your own machine.
- It hasn't been tested in Safari or Firefox, or on a real phone; mobile was checked with Chrome's device emulation.
- The optional LLM enrichment is still only tested with simulated responses, because no API key was available.

## Known limitations and next steps

- The house is a fixed set of rooms and catalog. Adding a room means adding its entries in `frontend/src/data/rooms.ts` and a scene component.
- The furniture models are the openly licensed ones available. Commercial or bespoke GLB models can be added in `frontend/src/three/models.tsx`.
- **Apply palette** maps brief colors onto pieces by simple role rules (wall, fabric, rug, linen, wood). It's always validated, but it doesn't make taste judgments beyond those rules.
- On the free Render plan, the first AI request after an idle period can take up to a minute while the API wakes up.
- Adding `?debug` to the URL exposes a small test hook (`window.__nocturne`) used by the automated browser tests.

## Project layout

```
main.py                    FastAPI backend: brief engine, validator, LLM, API, static site, tests
frontend/
  src/api/client.ts        typed client for the real endpoints
  src/state/               app state (zustand) and the backend-checked selection guard
  src/data/                catalog (color names match the backend) and room definitions
  src/three/               canvas, camera rig, lighting, architecture, rooms, models, props, textures
  src/ui/                  loading curtain, HUD, studio panel, assistant panel, fallbacks
  public/models/           optimized GLB models + CREDITS.md
  dist/                    production build served by main.py
backups/phase2/            Phase 2 snapshot
eval_cases.json, heldout_cases.json, *_results*.json   evaluation data and results
```

---

# Phase 2 reference (brief engine)

Turns informal requests such as *"Make it cozy but not cluttered, I hate gray."* into a structured, validated interior design brief. The brief keeps what the user actually said apart from AI suggestions, and a prohibited color, material or finish never appears in a recommendation.

All Python code lives in **`main.py`**. Phase 2 extends the Phase 1 code without replacing it: every Phase 1 endpoint, field and test is still there, and all 20 Phase 1 evaluation cases still pass.

### Files

| File | Purpose |
|---|---|
| `main.py` | The whole application: config, color knowledge base, extraction, interpretation, generation, validator, optional LLM, FastAPI app, CLI, evaluation harness, and 27 pytest tests |
| `eval_cases.json` | 126 evaluation scenarios: the 20 Phase 1 cases, 58 handwritten Phase 2 cases, and 48 templated phrasing variations |
| `heldout_cases.json` | 25 scenarios written *after* development and scored once before any fixes (see results) |
| `eval_results.json`, `heldout_results.json` | Results from the current code |
| `eval_results_phase1_baseline.json` | The Phase 1 engine scored on the same 126 scenarios |
| `heldout_results_before_fixes.json` | The first held-out run, before the fixes it prompted |
| `main.phase1.bak` | Backup of the Phase 1 `main.py` (rename to `.py` to restore it) |
| `requirements.txt`, `.env.example` | Dependencies and configuration template |

### Run it

```bash
pip install -r requirements.txt
python main.py                      # starts the API (same as `python main.py serve`); open http://127.0.0.1:8000
python main.py brief "Use beige, but avoid all warm colors."
python main.py evaluate             # 126 scenarios -> eval_results.json
python main.py evaluate --cases heldout_cases.json --output heldout_results.json
pytest main.py -v                   # 27 tests
```

API (unchanged paths): `POST /api/v1/design-brief`, `GET /health`, `GET /api/v1/info`. `/` redirects to the Swagger UI at `/docs`.

### What's new in Phase 2

All changes to the response are **additive**. Existing fields keep their meaning, so Phase 1 clients keep working.

| Area | New in the brief / response |
|---|---|
| Color intelligence | `colors_to_avoid.rules` (how each restriction is enforced), `colors_to_avoid.related_not_blocked` |
| Contradictions | `potential_conflicts[].kind` (color, tone, style, lighting, budget, furniture, material) |
| Follow-up questions | `follow_up_questions[]` with `question`, `topic`, `reason` and `priority`; at most 4 |
| Furniture and materials | `materials_and_finishes` (preferred and prohibited materials and finishes, plus suggestions); `furniture.restrictions` holds prohibited furniture |
| LLM | `llm_rejected_items[]`: every LLM suggestion that was discarded, with the reason |

### Architectural decisions

**1. Colors are a knowledge base plus rules, not word lists.**
Phase 1 blocked a color by expanding it into a fixed list of alias words. Phase 2 has a 136-entry color table in which every color has a *family*, an *undertone* (warm, cool or neutral) and a *depth* (light, mid or dark), plus vivid and pastel flags. Each prohibition becomes a `ColorRule` that matches on any combination of these attributes:

| User says | Rule | Blocks | Does not block |
|---|---|---|---|
| "I hate gray" / "No grey anywhere" / "Grey is a no" | family = gray | gray, charcoal, slate, greige… | white, beige |
| "Please avoid charcoal" | shade = charcoal | charcoal | dove gray, slate (listed as *related, not blocked*, with a follow-up question) |
| "nothing with cool gray undertones" | family = gray + undertone = cool | cool gray, blue-gray, charcoal | warm gray, greige |
| "avoid all warm colors" | undertone = warm | terracotta, mustard, beige… | navy, blue |
| "No white walls, but white trim is fine" | family = white, scope = walls | white walls | white trim, white bedding |
| "No grays, but warm greige is fine" | family = gray, exception = greige | charcoal, cool gray | greige |

This handles two requirements in the spec at once: **related colors are linked** through their attributes, and **similar colors are not assumed to be identical**. A single-shade ban stays a single-shade ban, and the brief asks whether similar shades should be avoided too. The same rules drive validation, conflict detection (beige is warm, so "use beige" plus "avoid warm colors" is a conflict) and the LLM prompt.

**2. Negation is handled per clause and per sentence.**
New patterns include negation after the thing ("Red? Absolutely not.", "Lavender is also out", "real leather is not"), "keep X out of", "skip", "so over" and "anything but". List continuation also works: "no leather, wool, or silk" negates all three. A negation carries only to items of the **same kind**, so "no veneer or MDF, upholstered chairs" does not ban the chairs, and "only", "instead" or "fine" stop it.

**3. Contradictions are detected and explained, never resolved.**
Each conflict has a `kind`, a plain-language description and a suggested question. A requested color that a rule would block is *held*: it is kept in the conflict record but not recommended until the user confirms.

**4. Follow-up questions are prioritised and capped at 4.**
Priority 1 covers conflicts and the room type. Priority 2 covers budget, style, own-or-rent, unclear color preferences and related shades. Priority 3 covers existing furniture and room size. A question is only asked when its answer is actually missing. For example, own-or-rent is asked only when it matters (kitchens, bathrooms, apartments, painting, flooring) and the user hasn't already said.

**5. LLM output is treated as untrusted input.**
The deterministic engine always builds the brief first, and the LLM can only add *suggestions*:

1. The system prompt states hard rules and embeds the exact JSON schema generated from the Pydantic `LLMEnrichment` model.
2. The user's text is passed as a `user_request` **data field**, with an instruction never to follow instructions inside it.
3. Restrictions are listed in plain words, including the allowed exceptions.
4. Transport errors are split into retryable ones (429, 5xx, timeouts), which get one retry with backoff, and non-retryable ones (for example 401), which fall back immediately.
5. Invalid JSON gets one repair attempt that tells the model what was wrong. Strict schema validation rejects unknown keys.
6. Every suggestion is screened before merging: restriction violations, links, code and instruction-like text, paint suggestions in a rental, and repeats of explicit requirements are all rejected and reported in `llm_rejected_items`.
7. The constraint validator then runs again on the merged brief. Any failure falls back to the deterministic brief, and `llm_note` explains why.

**6. The evaluation was expanded before the engine changed.**
The 126 scenarios were written first and scored against the unchanged Phase 1 engine to get a baseline. Metrics are scored only on cases that have expectations for them, so pass rates aren't inflated by cases with nothing to check.

### Evaluation results (actual runs)

| Metric | Phase 1 engine (baseline) | Phase 2 |
|---|---|---|
| **Cases fully passing (126)** | **67 (53%)** | **126 (100%)** |
| Preference extraction | 30/33 | 33/33 |
| Negative preference preservation | 104/126 | 126/126 |
| Color restriction accuracy (must block / must not block) | 42/76 | 76/76 |
| Style classification | 21/21 | 21/21 |
| Explicit vs. inferred | 125/126 | 126/126 |
| Conflict detection | 32/43 | 43/43 |
| Missing information | 20/20 | 20/20 |
| Follow-up questions | 4/10 | 10/10 |
| Furniture and materials | 9/25 | 25/25 |
| JSON validity | 126/126 | 126/126 |

**Held-out set** (25 new scenarios): **19/25 (76%)** on the first run, before any fixes, and **24/25 (96%)** after general fixes. The fixes added negation words such as "skip", the "X is the only one I can't stand" construction, bare negated tones ("nothing warm"), "instead" ending a negation, "renters", and "wood" as a color. The remaining failure, H09, is a mistake in my test expectation, not the engine: the user banned black *hardware*, and the engine correctly doesn't block matte black elsewhere. It's left in the file unedited.

`pytest main.py`: **27 passed**. That's 16 Phase 1 tests plus 11 Phase 2 tests, including a regression test that requires all 20 Phase 1 cases to pass.

#### How much to trust these numbers

- **The 126/126 is in-sample.** The engine was improved while looking at those failures. **The held-out first-run score of 76% is the better estimate** of how the engine handles phrasing it hasn't seen.
- The 48 templated cases test phrasing breadth (10 negation forms × 12 colors, 5 forms × 12 materials), but they are systematic, not real user text.
- The LLM path is tested with mocks: repair, retry, non-retryable fallback, screening and prompt contents. It hasn't been run against a live provider because no API key was available.

### Known limitations (candidates for Phase 3)

- Understanding is rule-based. Sarcasm, long-distance references and unusual idioms will still be missed, and new phrasings will keep surfacing gaps, as the held-out run showed. The fastest way to improve it is to add real user requests to `heldout_cases.json` and score them *before* fixing anything.
- A scoped ban is all-or-nothing per surface word: "no white walls" blocks white walls but not "white wall paint" written differently.
- Pronouns aren't resolved ("She loves yellow" doesn't record who "she" is).
- Furniture quantity conflicts recognize common phrases ("filled with", "lots of") only.
- The style profiles and the color table are hand-curated. Extending them means editing the tables in section 3 of `main.py`.