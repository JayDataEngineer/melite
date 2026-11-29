import { axisPickPatch, type FormSpecDoc } from "@melite/card-base/client"
import { FILM_ONLY_KEYS } from "@melite/contracts/timelineContract"

/**
 * THE FILM-ONLY ROW GATE (2026-11-15, the lane-law retirement's
 * residue; originally the row half of the Final-Cut brick cure,
 * 2026-10-16, audit 0be61df8 F1). The t4r half of that cure is dead:
 * the t4r arm now mounts the post chain, so a Final Cut stamp
 * (sr_switch / second_pass_enabled / upscale_route) lands and fires
 * on a keyframe doc. What survives is the MIX's own knob:
 * duck_depth_db is read only by computeFilmMix, composed exactly when
 * an audio row rides the doc (the walk's film-only gate judges that
 * row — B26). This rail keys on the family SHAPE: a single-window
 * doc has no rows in the ordinary case, so its row would stamp a knob
 * the run door refuses; the pill is withheld one hop earlier. (A
 * one-call doc WITH rows is promoted to the film path and reads the
 * dial — this withhold still hides it there; the walk is the law.)
 *
 * @param spec the served form spec (the same doc the pick composes
 *   against at the compose gate); `null` never omits — the caller's
 *   spec-null render hands the gate to CardForm only when spec'd.
 * @param row the recipe row (a FormVariantRow from the DECL).
 * @returns true when the row's stamp intersects FILM_ONLY_KEYS.
 */
export function omitFilmRecipeRow(spec: FormSpecDoc | null, row: unknown): boolean {
  if (spec === null) return false
  const stamp = axisPickPatch(spec, row as never, {})
  return Object.keys(stamp).some((k) => (FILM_ONLY_KEYS as readonly string[]).includes(k))
}

/** THE FIELDS the single-window lanes must not serve: `duck_depth_db`
 *  is read only by computeFilmMix over the film's audio rows (the
 *  walk's film-only gate refuses it loud when no row rides the doc —
 *  B26), so a t4r or t4_open rail omits it; in the ordinary case the
 *  run door would refuse the stamp anyway.
 *
 * @param name the field name the omit predicate is judging.
 * @returns true when the field is film-only.
 */
export function omitFilmOnlyField(name: string): boolean {
  return (FILM_ONLY_KEYS as readonly string[]).includes(name)
}
