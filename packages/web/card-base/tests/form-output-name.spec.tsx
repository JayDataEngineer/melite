// @vitest-environment happy-dom
// @contract cards-output-name-estate-seat
// form-output-name.spec.tsx — THE ESTATE NAMING SEAT'S FACE (queue
// 12's A2 remainder, judged at the hop the operator feels, 2026-11-29).
//
// The seat is served end to end and every OTHER hop already has a
// wall: `specBody` serves `naming` on every family whose envelope
// declares no `output_name` row, and refuses to on the families that
// do (melite-tools' discovery.spec.ts owns the wire); `fieldsOf`
// appends exactly one row off it and never doubles a declared row
// (spec-walker.spec.ts owns the walk). What none of them judge is
// whether that row is a REAL FIELD ON THE CARD — painted, labelled,
// editable, and writing the reserved key the settle mints labels from.
// A walk that returns a row plus a form that never paints it is the
// operator's 2026-11-08 burn intact ("there is no place for the ai
// agent or the user through the card UI to label output names"): the
// row would ride invisibly, green on every other wall.
//
// Toggle proofs (receipt 2026-11-29-cards-output-name-seat): dropping
// the row's group bucket in `groupFields` leaves the wire and walk
// arms green and reds arm 1 here; dropping the reserved key from
// `resolveValue`'s undeclared pass-through reds arm 2.
import assert from 'node:assert/strict'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement as h } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import type { FormSpecDoc, SpecValues } from '../src/spec.ts'
import { CardForm } from '../src/form.tsx'

afterEach(cleanup)

/** The seat's whole contract, spelled as the door serves it
 *  (ESTATE_NAMING_ROW): a visible label, the label-plane tooltip,
 *  and the gallery label's cap. */
const SEAT = {
  label: 'Output name',
  tooltip: 'Labels this run\'s gallery rows — the files keep their machine names.',
  max: 64,
}

type Ref = { type: string; meta?: Record<string, unknown>; extra?: Record<string, unknown>; dict?: Record<string, number> }

/** A family whose envelope declares ONE ordinary knob — the shape
 *  every non-h3 card serves, so the estate seat is the only source of
 *  an output_name row. */
function seatDoc(over: Record<string, unknown> = {}): FormSpecDoc {
  const refs: Record<number, Ref> = {
    0: { type: 'object', dict: { prompt: 1 } },
    1: { type: 'string', meta: { description: 'Prompt' } },
  }
  return { form: 'tts', model: 'qwen3-tts', schema: { uid: 0, refs }, naming: SEAT, ...over } as unknown as FormSpecDoc
}

function mount(spec: FormSpecDoc, user: SpecValues = {}): { onSet: ReturnType<typeof vi.fn>; onUnset: ReturnType<typeof vi.fn> } {
  const onSet = vi.fn()
  const onUnset = vi.fn()
  render(h(CardForm, { spec, user, onSet, onUnset, onPick: vi.fn() }))
  return { onSet, onUnset }
}

test('THE SEAT IS A FIELD ON THE CARD: the served row paints a real input, and its edit writes the reserved output_name key verbatim', () => {
  const { onSet } = mount(seatDoc())
  const input = screen.getByLabelText(SEAT.label) as HTMLInputElement
  assert.equal(input.tagName, 'INPUT', 'the seat is an editable field, not a caption')
  assert.equal(input.value, '', 'unset paints blank — no machine name leaks into the label seat')
  assert.equal(input.title, SEAT.tooltip, 'the label-plane tooltip voices on the face (gallery rows, never file names)')
  fireEvent.change(input, { target: { value: 'my-film' } })
  assert.deepEqual(onSet.mock.calls, [['output_name', 'my-film']],
    'the write carries the reserved key VERBATIM — the door lifts it beside the graph and the settle mints the label')
})

test('THE SAVED LABEL PAINTS BACK: a user-held output_name arrives in the seat on every reopen', () => {
  mount(seatDoc(), { output_name: 'kept-label' })
  assert.equal((screen.getByLabelText(SEAT.label) as HTMLInputElement).value, 'kept-label',
    'the resolver passes undeclared user keys through — the saved label is the face\'s truth')
})

test('THE DECLARED FAMILY OWNS ITS ONE ROW: a doc carrying both truths renders ONE label seat (the estate never doubles h3\'s slug)', () => {
  const refs: Record<number, Ref> = {
    0: { type: 'object', dict: { prompt: 1, output_name: 2 } },
    1: { type: 'string', meta: { description: 'Prompt' } },
    // h3's declared slug: the SAME visible words, its own row — the
    // declared row always wins and the estate seat stays home.
    2: { type: 'string', meta: { description: 'Output name', extra: { wtype: 'text' } } },
  }
  mount({ form: 'h3', model: 'h3', schema: { uid: 0, refs }, naming: SEAT } as unknown as FormSpecDoc)
  assert.equal(screen.getAllByLabelText(SEAT.label).length, 1,
    'one family, one name seat — a twin would write two homes for one label')
})

test('NO SEAT, NO ROW: a doc the door serves without naming renders no output_name field (the legacy card is untouched)', () => {
  const refs: Record<number, Ref> = {
    0: { type: 'object', dict: { prompt: 1 } },
    1: { type: 'string', meta: { description: 'Prompt' } },
  }
  mount({ form: 'tts', model: 'qwen3-tts', schema: { uid: 0, refs } } as unknown as FormSpecDoc)
  assert.equal(screen.queryByLabelText(SEAT.label), null,
    'presence-gated on the wire — a pre-seat server grows no phantom field')
})
