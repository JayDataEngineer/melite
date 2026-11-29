---
name: voice-lines
description: One-line-per-call VO discipline with locked voice DNA per character
genre: audio
---

# Voice Lines

## Serial law

One line per call. A dialogue scene is N serial cards — never one card
carrying a whole script.

## Voice DNA

Per character, lock the TWO halves separately: the .qvoice embedding
(WHO — built once from the character instruct on the VoiceDesign
lane) AND the style instruction (HOW — the emotion instruct on the
performing CustomVoice lane). Both identical across every line the
character speaks — that is what makes them recognisable.

## The take (deterministic by design)

The voice is a SEED-locked sampler. With `seed` unstated the card
derives it from the voice artifact — same voice ⇒ same seed (the
voice-lock law) — so re-pressing the same line with the same voice,
style and knobs re-renders the SAME take: measured on this estate, the
same text and voice twice came back with the same duration and the
same speech-span map. Pressing again is not a variation.

A different take is a STATED change, never a re-press: your own `seed`
(a stated seed wins over the lock), a different style instruction, or
a re-spelled text (the words the voice reads — the same script word can
be spelled `"Dwoah!"` or `"Doh"` and renders differently). Short
filler-only lines are the loose end: a bare `"I, erm,"` can run away
into a minute or more of babble, so give a filler a seed you keep, and
cut at the last voiced span.

## Delivery

Write style instructions about DELIVERY (pace, weight, edge), not about
the scene. The text carries the scene.
