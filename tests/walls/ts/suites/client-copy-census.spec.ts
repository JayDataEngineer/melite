/**
 * THE CLIENT-COPY CENSUS WALL (TRIAGED-1/2 cure, 2026-11-05).
 *
 * The law (AGENTS MD BASE, mirrored from DSH's
 * `verify-client-ui-i18n` decision): client UI copy is locale-owned —
 * presentation code owns no product-copy literals; copy rides typed
 * dictionaries (`squareCopy` for the input squares, `studioCopy` for
 * the h3 studio, `motionCopy` for the motion studio). This wall is
 * OUR battery's equivalent of the reference gate: an AST walk over
 * every card-facing client tree that reports product copy embedded in
 * presentation sources, with locale files exempt as the copy owners.
 *
 * Walk adapted from
 * `references/deepseek-harness/scripts/verify-client-ui-i18n.ts`
 * (COPY_ATTRIBUTES/COPY_NAME/COPY_SUFFIX, the collectExpression
 * descent, and the natural-text heuristics carry over verbatim in
 * spirit; the reference's desktop-only arms do not apply here).
 *
 * THE RATCHET: the census pins the current violation count per tree
 * exactly. The count only MOVES with an argument in this file — a new
 * product literal fires red until it either joins a dictionary or the
 * pin is re-argued. Zero is the destination; the pinned non-zero
 * trees carry their debt argument inline.
 */
import { globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '../../../..')

// The AST engine: typescript is a PACKAGE-LOCAL seat in this repo
// (every card package owns node_modules/typescript; the root hoists
// none — the same shape models-lib-sync rides with per-package tsc).
// Resolving through card-base's seat keeps the wall version-floating
// with the workspace (no pinned .pnpm path).
import type * as tsType from 'typescript'
const ts: typeof import('typescript') = createRequire(
  resolve(ROOT, 'packages/web/card-base/node_modules/typescript/package.json'),
)('typescript')

/** The card-facing client trees this census seats (TRIAGED-2's scope:
 *  "all card + shared client sources"). The viewer family
 *  (viewer/viewer-base/three-client) and melite-estate are seated by
 *  their own audits — they are not card surfaces; adding a tree here
 *  is a scope move argued in this comment.
 *
 *  SCOPE MOVE (2026-11-05, the copy-scope extension): the three
 *  pattern-wall trees outside the original seven join — infer-gallery
 *  (the media sidebar client), web-kit/timeline (the timeline UI kit),
 *  comfyui action_cards (the motion/ui viewers) — each with its own
 *  typed dictionary (galleryCopy/timelineCopy/actionCopy) and its own
 *  pin row below.
 *
 *  EXEMPT BY THIS LIST, NOT BY ACCIDENT (audit LOW-1, 2026-11):
 *  packages/estate/provisioning/src/contracts.ts hosts the download
 *  face's operation words (the formatByteSize/formatWeightProgress
 *  byte and percent strings, the fold story's counts) — estate-side
 *  provisioning vocabulary the deck imports and re-renders, not a
 *  card surface. It is NOT walked here; its copy is census-exempt by
 *  that absence, now written law in this comment. Moving card-facing
 *  copy INTO the estate tree later is a scope move argued here. */
const TREES = [
  'packages/motion/motion/src/ui',
  'packages/video/h3-timeline/src/ui',
  'packages/image/mask-studio/src/ui',
  'packages/web/card-base/src',
  'packages/web/melite-card-view/src',
  'packages/web/melite-card-deck/src',
  'packages/web/melite-run-wire/src',
  // the copy-scope extension (2026-11-05): the 3 pattern-wall trees
  'packages/web/infer-gallery/src',
  'packages/web-kit/timeline/src',
  'packages/engines/comfyui/src/action_cards',
] as const

/** Copy-bearing JSX attribute names (reference COPY_ATTRIBUTES). */
const COPY_ATTRIBUTES = new Set([
  'alt', 'aria-description', 'aria-label', 'aria-valuetext', 'cancelLabel',
  'closeLabel', 'confirmLabel', 'copyLabel', 'description', 'emptyLabel',
  'label', 'placeholder', 'title', 'truncatedLabel',
])
const COPY_ATTRIBUTE_SUFFIX = /(?:Aria|Copy|Description|Heading|Label|Message|Placeholder|Summary|Text|Title|Tooltip)$/
const COPY_NAME = /(?:^|_)(?:aria|copy|description|empty|heading|label|message|placeholder|summary|text|title|tooltip)(?:s|_.*)?$/i
const COPY_SUFFIX = /(?:aria|copy|description|empty|heading|label|labels|message|placeholder|summary|text|title|tooltip|tabs)$/i
/** Tokens that are language syntax, never product copy (reference IMMUTABLE_LANGUAGE_TOKENS). */
const IMMUTABLE_LANGUAGE_TOKENS = new Set(['B', 'Function', 'GB', 'K', 'KB', 'M', 'MB', 'Symbol', 'false', 'function()', 'n', 'null', 'true', 'undefined'])
/** Locale-key-shaped strings (e.g. `seed_extra`) are ids, not copy. */
const LOCALE_KEY = /^[a-z][a-zA-Z0-9]*(?:[._-][a-zA-Z0-9]+)+$/

/** A dictionary file — the copy OWNER, exempt from the census.
 *  (reference localeOwner: locale.ts/locales.ts//locales/; ours also
 *  seats the tenant dict idiom `*Copy.ts` beside the components —
 *  studioCopy/motionCopy/chromeCopy are owners, case-insensitively.) */
function localeOwner(file: string): boolean {
  const normalized = file.replaceAll('\\', '/')
  const base = normalized.slice(normalized.lastIndexOf('/') + 1)
  return base === 'locale.ts' || base === 'locales.ts' || normalized.includes('/locales/') || /copy\.ts$/i.test(base)
}

function containsProductText(text: string): boolean {
  const normalized = text.replace(/\s+/g, ' ').trim()
  return normalized !== ''
    && !IMMUTABLE_LANGUAGE_TOKENS.has(normalized)
    && !LOCALE_KEY.test(normalized)
    && /\p{L}/u.test(normalized)
}

function looksLikeNaturalText(text: string): boolean {
  const normalized = text.replace(/\s+/g, ' ').trim()
  return /\s|[\u3400-\u9fff]/u.test(normalized) || /^[A-Z]/.test(normalized)
}

function propertyName(node: tsType.PropertyName | tsType.BindingName): string | undefined {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : undefined
}

function copyAttribute(name: string): boolean {
  return !name.endsWith('Key') && (COPY_ATTRIBUTES.has(name) || COPY_ATTRIBUTE_SUFFIX.test(name))
}

export interface CopyViolation {
  file: string
  line: number
  reason: string
  text: string
}

/** Find hardcoded product copy in one client source (the adapted
 *  reference walk). @returns violations in source order. */
export function findCopyViolations(file: string, sourceText: string): CopyViolation[] {
  if (localeOwner(file)) return []
  const source = ts.createSourceFile(
    file, sourceText, ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  // The same-file copy-named-parameter index (the D2 arm's pre-pass):
  // function NAME → its copy-named parameter positions (declaration
  // order). Parameters whose names carry a copy suffix/name are the
  // positions product copy may sit at; everything else is structure.
  const copyParamIndices = new Map<string, number[]>()
  const copyParamNames = new Map<string, string[]>()
  const indexCopyParams = (node: tsType.Node): void => {
    if (ts.isFunctionDeclaration(node) && node.name !== undefined && ts.isIdentifier(node.name)) {
      const indices: number[] = []
      const names: string[] = []
      node.parameters.forEach((parameter, index) => {
        if (ts.isIdentifier(parameter.name)) {
          const parameterName = parameter.name.text
          if (COPY_NAME.test(parameterName) || COPY_SUFFIX.test(parameterName)) {
            indices.push(index)
            // aligned by parameter position (not compacted) — the call
            // site looks the name up by the argument's own position.
            names[index] = parameterName
          }
        }
      })
      if (indices.length > 0) {
        copyParamIndices.set(node.name.text, indices)
        copyParamNames.set(node.name.text, names)
      }
    }
    ts.forEachChild(node, indexCopyParams)
  }
  indexCopyParams(source)
  const violations = new Map<number, CopyViolation>()
  const report = (node: tsType.Node, text: string, reason: string, naturalOnly = false): void => {
    if (!containsProductText(text) || (naturalOnly && !looksLikeNaturalText(text)) || violations.has(node.getStart(source))) return
    const position = source.getLineAndCharacterOfPosition(node.getStart(source))
    violations.set(node.getStart(source), {
      file,
      line: position.line + 1,
      reason,
      text: text.replace(/\s+/g, ' ').trim().slice(0, 80),
    })
  }
  const collectExpression = (node: tsType.Expression, reason: string, naturalOnly = false): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      report(node, node.text, reason, naturalOnly)
      return
    }
    if (ts.isTemplateExpression(node)) {
      report(node, [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(''), reason, naturalOnly)
      return
    }
    if (ts.isCallExpression(node)) return
    // THE COPY-POSITION ARROW (arm E of the D1 re-aim): the sidebar/tab
    // registries take `title: (): string => …` SEATS — the literal sits
    // in the arrow's body, one hop past the copy-named property. A copy
    // position owns its function body's expression; block-bodied seats
    // are still judged by the return arm through enclosingFunctionName.
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
      if (ts.isExpression(node.body)) collectExpression(node.body, reason, naturalOnly)
      return
    }
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) {
      collectExpression(node.expression, reason, naturalOnly)
      return
    }
    if (ts.isConditionalExpression(node)) {
      collectExpression(node.whenTrue, reason, naturalOnly)
      collectExpression(node.whenFalse, reason, naturalOnly)
      return
    }
    if (ts.isBinaryExpression(node)) {
      if (node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) collectExpression(node.right, reason, naturalOnly)
      else if (node.operatorToken.kind === ts.SyntaxKind.PlusToken || node.operatorToken.kind === ts.SyntaxKind.BarBarToken || node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
        collectExpression(node.left, reason, naturalOnly)
        collectExpression(node.right, reason, naturalOnly)
      }
      return
    }
    if (ts.isArrayLiteralExpression(node)) {
      for (const element of node.elements) {
        if (ts.isExpression(element)) collectExpression(element, reason, naturalOnly)
      }
      return
    }
    if (ts.isObjectLiteralExpression(node)) {
      for (const property of node.properties) {
        if (ts.isPropertyAssignment(property)) {
          const name = propertyName(property.name)
          const propertyOwnsCopy = name !== undefined && (COPY_NAME.test(name) || COPY_SUFFIX.test(name))
          collectExpression(property.initializer, reason, naturalOnly || !propertyOwnsCopy)
        }
      }
    }
  }
  const enclosingFunctionName = (node: tsType.Node): string | undefined => {
    let current = node.parent
    while (!ts.isSourceFile(current)) {
      if (ts.isFunctionDeclaration(current) || ts.isMethodDeclaration(current)) {
        return current.name === undefined ? undefined : propertyName(current.name)
      }
      if (ts.isArrowFunction(current) || ts.isFunctionExpression(current)) {
        const parent = current.parent
        // arm F of the D1 re-aim: the function may sit at a PROPERTY
        // position (`title: (address: string): string => { … }` in an
        // object literal, or a class property arrow) — the property's
        // own name names the seat, same as a variable declaration.
        if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent) || ts.isMethodDeclaration(parent)) {
          return propertyName(parent.name)
        }
        return undefined
      }
      current = current.parent
    }
    return undefined
  }
  const hasExplicitStringReturn = (node: tsType.Node): boolean => {
    let current = node.parent
    while (!ts.isSourceFile(current)) {
      if (ts.isFunctionDeclaration(current) || ts.isMethodDeclaration(current) || ts.isArrowFunction(current) || ts.isFunctionExpression(current)) {
        return current.type?.kind === ts.SyntaxKind.StringKeyword
      }
      current = current.parent
    }
    return false
  }
  const visit = (node: tsType.Node): void => {
    if (ts.isJsxText(node)) report(node, node.text, 'JSX text')
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source)
      if (copyAttribute(name) && node.initializer !== undefined) {
        if (ts.isStringLiteral(node.initializer)) report(node.initializer, node.initializer.text, `${name} attribute`)
        else if (ts.isJsxExpression(node.initializer) && node.initializer.expression !== undefined) {
          collectExpression(node.initializer.expression, `${name} attribute`)
        }
      }
    }
    if (file.endsWith('.tsx') && ts.isJsxExpression(node) && node.expression !== undefined && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
      collectExpression(node.expression, 'JSX child')
    }
    // h()-child arm (card-base's non-JSX render idiom — the 2026-11-05
    // card-base cure found the JSX-only walk blind to it): string
    // children of h(tag, props, ...children) calls are copy just like
    // JSX children. Only the child positions (index 2+) count — the
    // tag and props arguments are structure, never prose.
    if (ts.isCallExpression(node) && node.arguments.length > 2
      && (node.expression.kind === ts.SyntaxKind.Identifier && (node.expression as tsType.Identifier).text === 'h')) {
      for (const arg of node.arguments.slice(2)) {
        if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
          report(arg, arg.text, 'h() child', true)
        } else if (ts.isTemplateExpression(arg)) {
          report(arg, [arg.head.text, ...arg.templateSpans.map((span) => span.literal.text)].join(''), 'h() child', true)
        }
      }
    }
    // THE .TS-ENTRY ARMS (the nativity audit's D1 re-aim, 2026-11-05):
    // dictionaries are .ts files, and the seats that read them live in
    // .ts entries (apply()/register()/title resolvers) — a walker that
    // only judges .tsx property positions is blind to exactly the file
    // kind the D1 cure touches. The property arm and the string-return
    // arm both fire in .ts now; a literal planted in a .ts entry seat
    // reds this wall (the red-proof receipt lives in the cure report).
    if (ts.isPropertyAssignment(node)) {
      const name = propertyName(node.name)
      if (name !== undefined && (COPY_NAME.test(name) || COPY_SUFFIX.test(name))) {
        collectExpression(node.initializer, `${name} property`)
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer !== undefined) {
      const name = propertyName(node.name)
      if (name !== undefined && (COPY_NAME.test(name) || COPY_SUFFIX.test(name))) {
        collectExpression(node.initializer, `${name} value`)
      }
    }
    if (ts.isBindingElement(node) && node.initializer !== undefined) {
      const name = propertyName(node.name)
      if (name !== undefined && (COPY_NAME.test(name) || COPY_SUFFIX.test(name))) {
        collectExpression(node.initializer, `${name} default value`)
      }
    }
    if (ts.isReturnStatement(node) && node.expression !== undefined) {
      const name = enclosingFunctionName(node)
      if (name !== undefined && (COPY_NAME.test(name) || COPY_SUFFIX.test(name))) {
        collectExpression(node.expression, `${name} return value`)
      } else if (hasExplicitStringReturn(node)) {
        collectExpression(node.expression, 'string return value', true)
      }
    }
    // THE COPY-NAMED-ARGUMENT ARM (D2 of the re-aim): a call to a
    // function DECLARED IN THE SAME FILE whose parameters carry copy
    // names (title/description/label…) is a copy POSITION — a literal
    // passed there is product copy, exactly like the property arm.
    // This is what catches the deck register()-helper pattern (its
    // title/guideDescription arguments) without the over-collection
    // the broader call arms caused (the rejection note above the
    // pins). Same-file declarations only: an imported callee's
    // parameter names are not visible here, so dictionary reads and
    // wire calls never fire this arm.
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const indices = copyParamIndices.get(node.expression.text)
      if (indices !== undefined) {
        for (const index of indices) {
          const arg = node.arguments[index]
          const param = copyParamNames.get(node.expression.text)![index]
          if (arg !== undefined && ts.isExpression(arg)) collectExpression(arg, `${node.expression.text}() ${param} argument`)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return [...violations.values()].sort((left, right) => left.line - right.line)
}

/** Walk one tree; @returns its violations. */
function treeViolations(tree: string): CopyViolation[] {
  const files = globSync(`${tree}/**/*.{ts,tsx}`, { cwd: ROOT })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => !f.endsWith('.d.ts'))
    .sort()
  expect(files.length, `${tree} narrowed to zero files — discovery broke`).toBeGreaterThan(0)
  const out: CopyViolation[] = []
  for (const f of files) out.push(...findCopyViolations(f, readFileSync(resolve(ROOT, f), 'utf8')))
  return out
}

describe('THE CLIENT-COPY CENSUS WALL (locale-owned copy, TRIAGED-1/2)', () => {
  it('every tree sits at its pinned census — a new product literal fires red until it joins a dictionary', () => {
    const actual: Record<string, number> = {}
    const detail: string[] = []
    for (const tree of TREES) {
      const violations = treeViolations(tree)
      actual[tree] = violations.length
      detail.push(`== ${tree} (${violations.length}) ==`)
      detail.push(...violations.map((v) => `${v.file.replace(tree + '/', '')}:${v.line} ${v.reason}: ${v.text}`))
    }
    expect(actual, `copy census:\n${detail.join('\n')}`).toEqual(PINS)
  })
})

/** The ratchet pins. Zero is the destination; every non-zero tree
 *  carries its debt argument here. */
// THE RATCHET (per tree, 2026-11-05 close): every card-facing tree
// owns its typed dictionary and sits at 0 — except card-base, whose
// 25 carries TWO argued residues (the copy-census campaign's close
// census, /tmp/copy-final.log):
// (1) THREE data sites, never prose: wire.ts 'manage/<action>
//     refused' (a refusal-identity detail code callers match —
//     localizing forks the identity per locale), estate-remote.ts
//     ': refused' (the wire-layer refusal fallback discriminated by
//     code, outside the chrome seat), preview.tsx 'poser-figure:'
//     (a namespaced viewport id consumed as a data-viewport
//     attribute, never rendered prose).
// (2) The law-wording h() children held at their seats under the
//     studioCopy computed-wording bound (the reference tree's own
//     law-wording exemption, applied to card-base's non-JSX render
//     idiom): the compose-gate sentences, the glb viewer states
//     (loading mesh…/Shaded/Wireframe/Skeleton/Weights), the mods
//     leaf labels (— pick —/Strength/Region/Remove), the preview
//     history/failure lines, the spec/studio loading+empty states,
//     the axes 'Extensions' and form 'Inputs' headings. One-of-a-
//     kind per seat, wording law-earned; converging them onto the
//     dict is polish debt recorded in CONTRACTS §4, not silent
//     drift — the count above pins them VISIBLE.
//
//     RE-PIN 25→36 (2026-11-05, the S7j/class-4 merge — adjudicated
//     literal-by-literal, not bumped blind): the same triaged
//     wording moved from h()-children into COMPONENT PROPS through
//     the sanctioned conversions — Pill children (glb layer votes,
//     the preview stale badge + return verb), EmptyState title:
//     faces (the preview rendering/No-render pairs count BOTH
//     conditional arms; glb loading-mesh; spec/studio empties),
//     SpecMenuSelect label props (the catalog pick ghost + the
//     unregistered row). poser-figure's two load states (figure
//     failed:/loading figure…) ENTER the count — the EmptyState
//     conversion formalized a seat the old walk under-counted (the
//     class-4 report's "missed seat"). Every literal remains
//     one-of-a-kind law-wording at its seat; the dictionary
//     convergence debt is unchanged, still CONTRACTS §4.
//
// THE D1 RE-AIM RE-PIN (nativity audit 2026-11-05, the web-cards cure):
// the walker gained the .ts-entry arms — property positions in .ts
// (arm A), string-returning functions in .ts (arm B), copy-position
// arrow bodies (arm E), property-position enclosing names (arm F), and
// same-file copy-named call arguments (arm D2). The arms were chosen
// against two REJECTED broader arms, argued here so nobody re-tries
// them:
//   - REJECTED (probe C): descending collectExpression into EVERY call
//     argument. It over-collects: dictionary READ positions (`t('key')`,
//     `squareCopy.forceSentence({...})`) become violations and every
//     wire helper call sprays noise (card-base 42 -> 72, action_cards
//     0 -> 4 in the probe). Copy positions are structural (property
//     names, declared parameter names), so only those two faces collect.
//   - REJECTED (probe D): collecting all arguments at every call whose
//     NAME merely looks copy-ish. 22-57 per tree, mostly log voices —
//     the ratchet's signal dies.
// D2's shape is the narrow survivor: the callee must be a function
// DECLARED IN THE SAME FILE (its parameter names are visible evidence),
// and only the copy-named parameters' positions collect.
const PINS: Record<string, number> = {
  'packages/motion/motion/src/ui': 0,
  // h3-timeline re-pinned 5 -> 4 (2026-11-05, the timeline
  // completion, Phase-0 row F-B1): docCalls.ts's strip clip-header
  // `C${i+1} · ${s}s — ` came home to studioCopy.clipHeader — the
  // re-adjudication the 5-pin's own comment promised. Remaining 4:
  // the CallCard.tsx countTitle attribute pair (S-A1, computed law
  // wording with live numbers — studioCopy.ts:10-13's own bound),
  // the docModel.ts:376 seed prompt (S-A2, document data, never
  // presentation copy), and the docModel.ts:409 trackColor rgb
  // template (S-A3, a style value the walker's arm B over-collects).
  // Re-pinned 4 -> 5 (2026-10-17, B5's pick gate): RunRecipeEngine's
  // onPick face pushes the door's verbatim clause as an arm-A `message`
  // property ("card_compose: " + family) — the wire-refusal-voice
  // triage class (wire.ts:84 ×2, estate-remote.ts:216, the spec.ts
  // triad), not presentation copy.
  // Re-pinned 5 -> 6 (2026-11-08, h¹'s flip-settlement): the
  // settlement's RE-JUDGE pushes the same clause class on the reseated
  // candidate ("card_compose: " + reFam) — the same arm-A refusal
  // voice at the same gate, not presentation copy. The settlement's
  // USER-FACING voice rides studioCopy.gateSettled (the dictionary).
  // STEPPED 6 -> 4 (2026-11-15, the lane dead-letter retirement): the
  // flip settlement and its reseat machinery are DELETED (the lane
  // fires the post quartet everywhere; no per-lane dead letter, no
  // re-judge) — the settlement's two arm-A literals died with it.
  // The remaining 4 are the pre-existing S-A1/S-A2/S-A3 seats above.
  // RE-PIN 4 -> 7 (2026-11-16, the per-row split seats): +3 computed
  // aria-label suffixes in V2vLeafFace.tsx — the row split seat's
  // input/button pair and the seam seat's group all append " — W${i+1}"
  // (the window ordinal) to DICTIONARY-CARRIED copy
  // (v2vFormSplitLabel/v2vFormCutAria/seamModeAria). The words ride
  // studioCopy; only the live ordinal is inline — the S-A1 computed
  // law-wording class (the countTitle pair's own bound), zero is
  // reached only by forking the ordinal into a per-seat dictionary
  // entry, which buys nothing the ordinal isn't already saying.
  'packages/video/h3-timeline/src/ui': 7,
  'packages/image/mask-studio/src/ui': 0,
  // card-base: 36 (the S7j/class-4 merge, argued above) + 6 from the
  // D1 .ts arms — all arm A `message` properties in .ts: the wire
  // refusal voices wire.ts:84 ×2 and estate-remote.ts:216, and the
  // spec.ts:1339/1361/1384 compose-refusal triad. The form/preview/
  // studio .tsx residue is unchanged.
  // RE-PIN 42→45 (2026-11-08, the drill null-set cure): +3 arm A
  // segments of the composeValidate MIRROR CLAUSE (spec.ts:1731) —
  // the door's own field-named refusal voice ("fires nothing on this
  // lane") spelled verbatim so the mirror and the admission gate
  // cannot drift; localizing it would fork the door's identity per
  // locale (the wire.ts data-site argument, class 1).
  // RE-PIN 45→48 (2026-11-08, the inject-keys pre-validation cure):
  // +3 fragments of the composeValidate FAMILY CLAUSE (spec.ts:1799) —
  // the t4r lane's own field-named refusal voice ("fires nothing on
  // the t4r lane — the lane refuses it (unsanctioned inject keys); the
  // estate walk refuses the same key at the door") spelled verbatim so
  // the gesture's gate and the estate walk speak one law; same class
  // as the mirror clause above (the wire.ts data-site argument,
  // class 1 — the voice IS the door's identity).
  // RE-PIN 48→49 (2026-11-09, E2-11 the mod-surface sanction): +1
  // law-wording h() child — form.tsx:430's OVER-CAP REFUSAL paragraph
  // ("'<field>': <n> stated, this lane admits <cap> — remove <k>
  // before the write (the capacity follows the boarded model)"). The
  // sentence IS the compose door's over-cap refusal mirrored at the
  // seat (the schema-contract law: the form renders the law a past-cap
  // draft arrives under), computed with the lane's live counts — the
  // door-voice mirror class (class 1), localized only by forking the
  // door's identity per locale.
  // RE-PIN 49→50 (2026-11-12, the resize order's final shape): +1
  // arm-A `message` voice — composeValidate's deliverable-size law
  // ("card_compose: " + the shared size law's flip/refusal voice).
  // The surface sanctions the pair, so the mirror must still speak
  // its VALUES — the same class as the clause triads above (the
  // wire.ts data-site argument, class 1 — the voice IS the door's
  // identity; localizing it forks the door per locale).
  // RE-PIN 50→51 (2026-11-12, a7a5b1a05 the playable-hero split): +1
  // arm-A title — preview.tsx:444's qvoice data-condition voice
  // ("voice embedding — not audio; load it in the voice field"). The
  // preview tree's standing residue class (the rendering/No-render
  // data-condition titles above): the sentence names the media-kind
  // mismatch the seat refuses — joined to the same adjudicated
  // residue, localized only by forking the media-kind voice.
  // RE-PIN 51→53 (2026-11-12, 64f64a552 the chain-run picker seat):
  // +2 SpecMenuSelect label values — the chain-run picker's ghost row
  // ('— pick —') and its drifted-pick marker (' (unregistered)') at
  // mods.tsx's chain-run field. The SAME adjudicated pair-class the
  // S7j merge ruled for the catalog picker (the ghost row + the
  // unregistered row): the new seat renders the same picker row law
  // over the estate's chain-store runs, and its ghost/drift markers
  // must speak the catalog picker's VALUES verbatim — localizing one
  // seat's pair would fork the two pickers' row identity. The served
  // row labels themselves ride chromeCopy.chainRunOptionLabel (the
  // dictionary); only the ghost and drift markers are residue.
  'packages/web/card-base/src': 53,
  // card-view: 13 — the D1 dictionary moves landed (the cards-tab
  // title/guide trio + the mention title now ride chromeCopy), so the
  // residue is two DEBT classes, every seat computed law-voiceing:
  // cards-resource.ts failure() message arguments ×8 (arm D2 — the
  // resource rows' stream/failure frames) and draft.ts:517-520
  // unlandedWriteVoice ×5 (arm B string returns — the write-gate's
  // voice assembly). Dictionary convergence stays CONTRACTS §4.
  // RE-PIN 13→15 (2026-11-08, the P5 rescue-honesty cure): +2 arm B
  // string returns in run-rescue-core.ts:195/:197 — the
  // acquiredDetailOf ONE-HOME success voice (the "no declared total"
  // honesty face); one assembly seat, the tracker's own words.
  // RE-PIN 15→17 (2026-11-09, the SD-7 unstamp cure): +2 string
  // returns in stage-drill.tsx:123-124 — gateRefusalVoice's
  // COMPOSE-GATE refusal voice ("THE COMPOSE GATE REFUSED — / — the
  // write never left the studio…"), the string-contract helper's own
  // words; the same class as card-base's compose-refusal triad (the
  // wire.ts data-site argument, class 1 — the voice IS the door's
  // identity; localizing would fork the drill's identity per locale).
  // The affordance verb itself rides chromeCopy (unstampWord), never
  // a raw literal.
  // RE-PIN 17→22 (2026-10-20, the F10 seats-slice census proof): +5
  // arm B string returns in run-rescue-core.ts — the tracker's
  // format helpers' own words (formatByteSize's "0 B" at :221;
  // formatRateLine's "stalled — no bytes landing" at :248; the ETA
  // unit trio "s left"/"min left"/"h left" at :251/:253/:254). These
  // rode in with the human-face cure (the rate/ETA line) UNACCOUNTED
  // — the census proof ran for the first time on the seats-voice
  // slice and caught the drift; the slice's own diff adds ZERO
  // literals (the stuck verdict rides chromeCopy.stuckNote, one home
  // for both seats). Data-unit seats in the tracker's own words, the
  // same class as the acquiredDetailOf assembly (arm B).
  // RE-PIN 22→21 (2026-11, audit download-stack-audit-2026-10-20 F10
  // last remainder): −1 — formatByteSize and formatWeightProgress
  // re-homed verbatim to @melite/estate-provisioning/contracts (the
  // shared byte vocabulary the deck's declared-resources face also
  // imports — ONE spelling for "4.8 GB/6.8 GB (71%)", never a
  // second one on the deck); run-rescue-core re-exports them so the
  // popup's call sites are untouched. formatRateLine stays (its 4
  // literals remain). The provisioner's contracts module is
  // locale-owner territory for wire-shaped vocabulary (the same
  // class as state words), not product copy.
  // RE-PIN 21→23 (2026-10-21, the frictionless-authoring cure, row
  // cards-authoring-writes-land): +2 arm B string returns in
  // stage-drill.tsx — gatePendingVoice's PENDING voice ("THE COMPOSE
  // GATE WILL REFUSE AT RUN — / — the write landed; complete the pair
  // or unstamp before Run."), the authoring writes' Run-gate preview.
  // The same string-contract class as gateRefusalVoice's SD-7 re-pin
  // above: the voice IS the door's identity (its bare message is the
  // E2-12 standdown key beside the refusal template — gateRefusalMessage
  // strips BOTH templates to the same bare words); localizing would
  // fork the drill's identity per locale.
  // RE-PIN 23→27 (2026-10-31 debt 5, the press-wedge curable face):
  // +4 arm B string returns in client/draft.ts — curableGhostSentence's
  // fragments (the ghost sentence's head at :611, its body at :612/:613,
  // and the curable-action tail at :615). The ledger row's OWN
  // curable-face voice: spelled once in the ledger so the run fence,
  // the flush-failure seat, and the strip affordance cannot drift (the
  // debt's cure demands the refusal NAME the curable action — a face
  // forked per seat is the old dead-end grammar again). The same
  // string-contract class as gateRefusalVoice's SD-7 re-pin above: the
  // voice IS the ledger's identity; localizing would fork it per
  // locale. The affordance verb itself rides chromeCopy
  // (reofferNullWord), never a raw literal.
  'packages/web/melite-card-view/src': 27,
  // deck: 2 — the register() title/guideDescription positions now ride
  // assetsCopy (D2's proof seat: a literal at those arguments fires
  // this wall). Residue: index.ts:41 + :50 `message` embed notices
  // (arm A) — the embed's degraded-mode voices; next dictionary pass.
  'packages/web/melite-card-deck/src': 2,
  'packages/web/melite-run-wire/src': 0,
  // ── the copy-scope extension (2026-11-05) ──
  // gallery: 23 — the D1 moves landed (mediaTabTitle, mediaTabGuide,
  // artifactFallbackTitle ride galleryCopy; 27 -> 23). The residue is
  // ONE class: the media door's served-plane refusal voices (HTTP 404/
  // 405/422 error strings in index.ts ×18, decode.ts drop counters ×4,
  // media-kinds.ts fallback word ×1) — wire grammar the fetch caller
  // reads, never sidebar chrome.
  // RE-PIN 23→24 (2026-10-28, the gallery rename-law cure): +1 the
  // extension_changed refusal voice (index.ts:656 — "rename keeps the
  // file extension (the extension is the kind — a re-type unlists the
  // artifact)"). The sentence IS the door's refusal identity (the
  // 400's machine key travels beside it; the contract row
  // cards-gallery-rename-law pins the wording) — same class as the
  // ×18 above; localizing forks the door's identity per locale.
  // RE-PIN 24→36 (2026-11-02, the mass-archive cure, ruling item
  // (a)): +12 the archive/restore refusal voices (index.ts — POST
  // {path} ×1, run-relative ×1, already_archived ×1, sidecar ×1,
  // no-such-artifact ×2, already_exists ×1, not_archived ×1,
  // no-such-archived ×2, archive-dir-itself ×1, live-collision ×1).
  // Same class as the ×18+1: each message is the door's refusal
  // identity (its machine code — already_archived, not_archived,
  // already_exists — travels beside it; the contract row
  // gates-gallery-mass-archive pins the wording); localizing forks
  // the door's identity per locale. Next dictionary pass owns only
  // sidebar chrome (galleryCopy), never these wire voices.
  // 36→39 (2026-11-06, the browse face): the disk-walk door's three
  // voices join the same wire-voice class above — cross-host 502 (the
  // browse face walks this tree's own disk), forbidden_path (browse
  // route only walks run-relative directories), no_artifact (no such
  // run directory). Machine codes travel beside them; the client
  // banners ride galleryCopy (browseFailed), never these literals.
  // 39→41 (2026-11-11 re-pin; the all-files face landed at 229cd1359
  // two commits before this row caught up): the same disk-walk door's
  // two wire voices on the all-files route — gateway_media_unavailable
  // (cross-host has no upstream listing to relay; refuses loud, never
  // synthesizes) and bad_kind (the walk classifies with mediaKindOf —
  // the kind filter speaks the contract's five or refuses). Same
  // wire-voice class — machine codes travel beside them; no
  // dictionary fork.
  // 41→43 (2026-11-22 re-pin; the media search face landed ed8a73ecd
  // two commits before this row caught up): the search route's
  // malformed-window wire voices — since/until must be epoch
  // milliseconds (the 400 bad_window refusal spells its own bound at
  // the door, machine code beside it). Same wire-voice class — the
  // fetch caller reads the bound verbatim; no dictionary fork.
  'packages/web/infer-gallery/src': 43,
  // action_cards: 0 — the pose stage, motion poster/viewer and poster
  // shell ride actionCopy.ts.
  'packages/engines/comfyui/src/action_cards': 0,
  // timeline: 7 — the ENTIRE residue is the vendored `viser-timeline/`
  // subtree, NVIDIA upstream kept pull-diff-clean (its barrel: "files
  // keep upstream's structure so later upstream pulls diff clean"), so
  // its rendered faces stay upstream's: the zoom aria names + "fit"
  // (timeline-overlays.tsx ×3), the canvas seconds unit + "(Empty)"
  // placeholder (timeline-render-background.ts ×2) — plus TWO DATA
  // SITES that are never prose: styles.ts PROMPT_TEXT_SHADOW and
  // HIGHLIGHT_TEXT_SHADOW_COLOR are canvas shadow COLOR constants the
  // walker's copy-NAME heuristic matches on `_TEXT_`. Every
  // melite-authored timeline file sits at 0 riding timelineCopy.ts; a
  // new literal anywhere in the tree (vendored files included) still
  // fires red against this pin.
  // timeline re-pinned 7 -> 4 (2026-11-05, F2 of the nativity
  // audit): the zoom cluster (aria names + "fit") re-homed OUT of
  // the vendored viser-timeline/ into melite-authored
  // TimelineScrollbar.tsx riding timelineCopy, returning the
  // subtree to 1:1 upstream (its barrel's pull-diff-clean promise
  // made true). Residue: the canvas seconds unit + "(Empty)" in
  // upstream's own timeline-render-background.ts, plus the two
  // data sites (styles.ts canvas shadow COLOR constants).
  // timeline re-pinned 5 -> 4 (2026-11-05, the timeline completion,
  // Phase-0 row F-B4 + the F-B5 comment cure): the one melite seat
  // the 5-pin admitted — store/timelineAudio.ts:41's `Audio ${n}`
  // fallback — now consumes timelineCopy.audioTrackFallback. The
  // TRUE residue composition (the F-B5 reword): FOUR seats, ALL
  // vendored-upstream faces or data — the canvas seconds unit +
  // "(Empty)" in upstream's own timeline-render-background.ts ×2
  // and the styles.ts canvas shadow COLOR constants ×2 (data,
  // matched on `_TEXT_`). No melite-authored literal remains
  // outside the dictionaries.
  'packages/web-kit/timeline/src': 4,
}
