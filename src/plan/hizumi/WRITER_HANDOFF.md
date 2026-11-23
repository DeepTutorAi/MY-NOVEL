# Hizumi Writer Handoff & Pre-Flight Protocol

Operational brief for external AI writing sessions drafting chapters of **Hizumi (歪み)**.

---

## 1. Mandatory Reading Order (Before Drafting Any Scene)

Load files from `src/plan/hizumi/` in this order. Do **NOT** read `src/content/hizumi/story_concept.md` (archived v2.5 draft superseded by this directory).

1. [kb/canon_specification.md](kb/canon_specification.md) — Hard canon locks, **February 2020** timeline, vessel/corporate names, Reika's hallucination arc, Extra 1–3 order.
2. [kb/story_concept.md](kb/story_concept.md) — Master overview synced with current canon.
3. [kb/voice-matrix.md](kb/voice-matrix.md) — Thai pronouns, dyad table, situational bands, lexicon exceptions.
4. [kb/vocab.md](kb/vocab.md) — Canonical Thai spelling (**ชิราอิชิ เรย์กะ**), technical terms, classifiers, and settled canon locks.
5. [kb/styles/hizumi_prose_style.md](kb/styles/hizumi_prose_style.md) — Accordion psychic distance, POV sensory filters, anti-AI-slop rules.
6. [kb/characters/cast_biography.md](kb/characters/cast_biography.md) — 8-dimension character profile & full cast.
7. [kb/worldbuilding/machine_and_vessel.md](kb/worldbuilding/machine_and_vessel.md) & [kb/worldbuilding/vessel_layout.md](kb/worldbuilding/vessel_layout.md) — AETHEL Core physics and ship deck layout.
8. [kb/timeline.md](kb/timeline.md) & [work/outline/chapter_outlines.md](work/outline/chapter_outlines.md) — 5-day timeline and chapter structure.

---

## 2. Settled Pre-Draft Locks (Zero Open Blockers)

All canon locks are finalized in [kb/vocab.md](kb/vocab.md) and [work/outline/chapter_outlines.md](work/outline/chapter_outlines.md) §4:
- **Setting & Timing**: `M.V. Shinonome`, `Seiran Holdings`, `Tokiwa Medical Logistics`, **February 2020**, and the `72-hour runaway threshold`.
- **Day 1 Setups**: Haruto passing mention matches *Tsukinomi*'s quiet older brother (no INTP/science caricature); Shinji gives a plain fatherly Deck 2 breaker-station meeting point; Nao's dropped notebook has awful, rushed handwriting and confusing `???` scribbles that Reika fails to decode.
- **Night 4 Hazards & Extra 2**: Fires start accidentally in the Galley/Banquet Pantry during crowd panic while secondary explosions come from Deck 2 electrical overload; Extra 2 psychiatrist is **Dr. Ando Keiko (อันโด เคย์โกะ, age 44)** at a Tokyo clinic.

Before drafting full 750–1,200 line chapters, expand each target chapter in `work/outline/` into scene-by-scene beat cards (entry L1–L2, causal pressure `ดังนั้น / แต่ทว่า`, change at exit).

---

## 3. Mandatory Post-Draft Anti-Slop Verification

Every drafted chapter (`work/drafts/`) must pass both automated quantitative checks and human/critic close reading before moving to final:

1. **Run the Thai analyzer script** (installed in `creative-writing-skills`):
   ```bash
   python "C:/Users/super/.gemini/config/plugins/creative-writing-skills/skills/prose-critique/resources/analyze_th.py" <draft.md> --names "เรย์กะ,ฮินะ,นาโอะ,เรียวยะ,ชินจิ,โคฮารุ,ยามาซากิ,โอตะ"
   ```
2. **Verify quantitative & craft thresholds**:
   - Subject-first paragraph openers `< 35%`; zero runs of 3+ identical openers.
   - Zero staccato runs (3+ short unbeated lines outside physical crisis).
   - Zero `ไม่ใช่ A แต่เป็น B` negation scaffolds in narration.
   - Zero `"เสียงของ [ชื่อ] พูด/ตอบ/ถาม"`, zero em-dashes (`—`), zero `มัน` for people, zero archaic hits from `thai-lexicon.md`.
   - Every scene opens at L1–L2 within ~150 words, avoids spatial tunnels, and ends on physical action or L1–L2 scale rather than thesis summary.
3. **Verify continuity**:
   - Track A characters cannot know Track B facts (and vice versa) until Day 5 convergence.
   - Shinji dies unseen Day 3; Reika's hallucinations only occur when alone until Takai/Kanae observes her whispering in Act III.
   - AETHEL Core is never jettisoned; the hull floods Deck 2 and sinks with the core while Nakamura's Portable EPIRB transmits clear of the hull.
