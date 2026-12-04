window.__ModuleLoader__.load({
	id: "@melite/video-h3-timeline",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __esmMin = (fn, res, err) => () => {
			if (err) throw err[0];
			try {
				return fn && (res = fn(fn = 0)), res;
			} catch (e) {
				throw err = [e], e;
			}
		};
		var __exportAll = (all, no_symbols) => {
			let target = {};
			for (var name in all) __defProp(target, name, {
				get: all[name],
				enumerable: true
			});
			if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
			return target;
		};
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		react = __toESM(react, 1);
		let _melite_card_base_client = require("@melite/card-base/client");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		let _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
		// ../../web-kit/contracts/src/stageView.ts
		function recordOf$2(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
		}
		function nonEmptyString$1(value) {
			return typeof value === "string" && value !== "" ? value : "";
		}
		function stringsOf$1(value) {
			return Array.isArray(value) ? value.filter((entry) => typeof entry === "string" && entry !== "") : [];
		}
		/** THE STATUS FOLD — the one owner of "what does this raw status word
		*  mean" (2026-10-13, the card-UI duplication audit: five seats folded
		*  the same words privately and disagreed — 'cached' rendered as `done`
		*  in one and a failure-looking `stopped` in another, and a stage the
		*  estate settles as 'completed' matched no branch at all in one of
		*  them). Every seat asks THIS. */
		function statusOf$1(value) {
			switch (value.toLowerCase()) {
				case "done":
				case "completed":
				case "succeeded":
				case "success": return "done";
				case "failed":
				case "error": return "error";
				case "stopped":
				case "interrupted":
				case "unknown": return "stopped";
				case "stopping": return "running";
				case "running":
				case "live": return "running";
				case "pending":
				case "queued":
				case "ready": return "queued";
				case "stale": return "stale";
				case "cached": return "cached";
				case "skipped": return "skipped";
				case "reused": return "reused";
				case "": return "pending";
				default: {
					const known = [...RUN_STATUS_WORDS$1].join(", ");
					throw new Error(`statusOf: unknown run-status word ${JSON.stringify(value)} — the vocabulary is RUN_STATUS_WORDS (${known}); add the word to the fold and the set together, never fold garbage to 'pending'`);
				}
			}
		}
		/** THE TERMINAL JUDGEMENT — the other half of the same question ("is
		*  this run finished?"), which five seats also spelled privately with
		*  DISAGREEMENT: one set treated `unknown` as terminal and `error` as
		*  live, the other the reverse, so a run in either word never stopped
		*  a poller on one plane. The estate's own vocabulary is the node
		*  truth (`RunStatus = queued|running|completed|failed|stopped|
		*  stopping`, estate-queue/src/runsTypes.ts); `error` and `unknown`
		*  additionally ride the wire (melite-run-wire documents `error` as
		*  the run record's own failure stamp; runStatusContract lists
		*  `unknown` as a schema value), so both belong on the terminal side
		*  here. */
		function isTerminalStatus$1(value) {
			return TERMINAL_RUN_STATUSES$1.has(value.toLowerCase());
		}
		/** The terminal word set, exported so a seat that needs to SHOW it
		*  (a poll's stop condition, a doc) reads the same list. Reconciled
		*  with the backend's RUN_STATUSES (catalog/src/runStatusContract.ts)
		*  2026-10-01: `interrupted` joined, and the file-era done words
		*  (`succeeded`, `success`) became terminal — a poller handed either
		*  previously ran to its ceiling. The card-plane words (done, cached,
		*  reused, skipped, stale) stay out: runs are never stamped with
		*  them; they describe artifacts, not run lifecycle. */
		const TERMINAL_RUN_STATUSES$1 = /* @__PURE__ */ new Set([
			"completed",
			"failed",
			"stopped",
			"error",
			"unknown",
			"interrupted",
			"succeeded",
			"success"
		]);
		/** THE LIVE JUDGEMENT — the third question seats spelled privately
		*  ({running,queued} in one file, {running,queued,pending} in another,
		*  both omitting the wire's `live` and the estate's `stopping`): is
		*  this word a run still in motion? LIVE words are the KNOWN live
		*  vocabulary only — an unrecognized word is NOT live (spinning on a
		*  word we cannot read is a fake state; every private set this
		*  replaces already excluded strangers). Pollers that must keep
		*  watching unknown words read !isTerminalStatus, not this. */
		const LIVE_RUN_STATUSES$1 = /* @__PURE__ */ new Set([
			"running",
			"live",
			"stopping",
			"queued",
			"pending"
		]);
		function isLiveRunStatus$1(value) {
			return !isTerminalStatus$1(value) && LIVE_RUN_STATUSES$1.has(value.toLowerCase());
		}
		/** The fold's whole input domain — every run-level word `statusOf` and
		* the terminal/live judgements branch on, in ONE list. Boundary readers
		* (readRunStatus) throw on words outside it: garbage must fail loud at
		* the read, never fold to 'pending' or pass through raw (the
		* schema-strictness audit's fix 3, 2026-10-01). Kept in lockstep with
		* statusOf's case list by the walls spec (a word in one and not the
		* other fails the test). */
		const RUN_STATUS_WORDS$1 = /* @__PURE__ */ new Set([
			"done",
			"completed",
			"succeeded",
			"success",
			"failed",
			"error",
			"stopped",
			"interrupted",
			"unknown",
			"stopping",
			"running",
			"live",
			"pending",
			"queued",
			"ready",
			"stale",
			"cached",
			"skipped",
			"reused"
		]);
		/** THE VIEW-SIDE READ (the shared seam, 2026-10-12): a projection
		*  answers "what should this row show", and a word outside the
		*  vocabulary has no answer to show — it is the no-information home,
		*  not a crash. `statusOf` above stays the strict classifier (it
		*  refuses, because a caller asking it for a classification deserves
		*  the truth); every view seat reads through THIS so the membership
		*  law lives once instead of per seat. Absence ('') folds the same
		*  way, which is why it needs no case of its own downstream. */
		function statusOrPendingOf$1(value) {
			return RUN_STATUS_WORDS$1.has(value.toLowerCase()) ? statusOf$1(value) : "pending";
		}
		function galleryOf$1(value) {
			if (!Array.isArray(value)) return void 0;
			const gallery = value.flatMap((entry) => {
				const row = recordOf$2(entry);
				const name = nonEmptyString$1(row["name"]);
				const url = nonEmptyString$1(row["url"]);
				return name !== "" && url !== "" ? [{
					name,
					url
				}] : [];
			});
			return gallery.length > 0 ? gallery : void 0;
		}
		function previewsOf$1(value) {
			if (!Array.isArray(value)) return void 0;
			const previews = value.flatMap((entry) => {
				const row = recordOf$2(entry);
				const label = nonEmptyString$1(row["label"]);
				const artifact = nonEmptyString$1(row["artifact"]);
				const url = row["url"] === null || typeof row["url"] === "string" ? row["url"] : null;
				return label !== "" && artifact !== "" ? [{
					label,
					url,
					artifact
				}] : [];
			});
			return previews.length > 0 ? previews : void 0;
		}
		function cardResultFromRecord$1(value) {
			const result = recordOf$2(value);
			const artifacts = {};
			for (const [name, url] of Object.entries(recordOf$2(result["artifacts"]))) {
				const clean = nonEmptyString$1(url);
				if (clean !== "") artifacts[name] = clean;
			}
			const assetUrls = stringsOf$1(result["assetUrls"]);
			const metadata = recordOf$2(result["metadata"]);
			const heroUrl = nonEmptyString$1(result["url"]);
			if (heroUrl === "" && Object.keys(artifacts).length === 0 && assetUrls.length === 0) return null;
			return {
				artifacts,
				assetUrls,
				metadata,
				...heroUrl === "" ? {} : { url: heroUrl },
				...typeof result["durationSec"] === "number" ? { durationSec: result["durationSec"] } : {},
				...galleryOf$1(result["gallery"]) === void 0 ? {} : { gallery: galleryOf$1(result["gallery"]) },
				...previewsOf$1(result["motionPreviews"]) === void 0 ? {} : { motionPreviews: previewsOf$1(result["motionPreviews"]) }
			};
		}
		function inputBindingsOf$1(value) {
			const bindings = [];
			for (const [slot, raw] of Object.entries(recordOf$2(value))) {
				const ref = recordOf$2(raw);
				const stage = nonEmptyString$1(ref["stage"]);
				if (stage !== "") {
					const output = nonEmptyString$1(ref["output"]);
					bindings.push({
						slot,
						source: output === "" ? { stage } : {
							stage,
							output
						}
					});
				} else if (typeof ref["initial"] === "string") bindings.push({
					slot,
					source: { initial: true }
				});
			}
			return bindings;
		}
		function projectStageView$1(owner, options = {}) {
			const row = owner.row;
			const resolved = recordOf$2(row["resolved"]);
			const rowParams = recordOf$2(row["params"]);
			const params = owner.effective?.params ?? rowParams;
			const card = nonEmptyString$1(row["card"]) || owner.cardName;
			const kind = options.kind ?? (card || "stage");
			const service = options.service ?? (nonEmptyString$1(row["service"]) || kind);
			const model = nonEmptyString$1(owner.effective?.model) || nonEmptyString$1(resolved["model"]) || nonEmptyString$1(row["model"]) || nonEmptyString$1(params["model"]) || service;
			const inputSlots = (owner.effective?.inputSlots ?? []).filter((slot) => typeof slot === "string" && slot !== "");
			const inputBindings = inputBindingsOf$1(row["inputs"]);
			const inputs = inputBindings.flatMap((binding) => "stage" in binding.source ? [binding.source.stage] : []);
			const inputOutputs = inputBindings.map((binding) => "stage" in binding.source ? binding.source.output ?? null : null);
			const priorStageIds = owner.priorStageIds ?? owner.upstream.map((stage) => stage.id);
			const inputIndices = inputs.map((id) => priorStageIds.indexOf(id));
			const result = cardResultFromRecord$1(row["result"]);
			const harvested = options.result === void 0 ? result : options.result(row, result);
			const resultRecord = recordOf$2(row["result"]);
			const metadata = recordOf$2(harvested?.metadata);
			const error = nonEmptyString$1(row["error"]) || nonEmptyString$1(resultRecord["error"]) || nonEmptyString$1(metadata["error"]);
			const runId = owner.runId || nonEmptyString$1(row["runId"]) || nonEmptyString$1(resultRecord["runId"]) || nonEmptyString$1(resultRecord["run_id"]) || nonEmptyString$1(metadata["runId"]) || null;
			const tags = Array.isArray(row["tags"]) ? row["tags"].filter((tag) => tag === "ai_generated") : void 0;
			return {
				id: owner.stageId,
				title: nonEmptyString$1(row["title"]) || card || owner.stageId,
				kind,
				service,
				model,
				...options.genre === void 0 ? {} : { genre: options.genre },
				...tags === void 0 ? {} : { tags },
				params,
				...inputSlots.length === 0 ? {} : { inputSlots },
				...inputBindings.length === 0 ? {} : { inputBindings },
				inputs,
				...inputOutputs.length === 0 ? {} : { inputOutputs },
				inputIndices,
				result: harvested,
				...Array.isArray(row["history"]) ? { history: row["history"] } : {},
				status: statusOrPendingOf$1(owner.runStatus),
				...error === "" ? {} : { error },
				runId,
				...typeof row["saveToAssets"] === "boolean" ? { saveToAssets: row["saveToAssets"] } : {}
			};
		}
		function projectUpstreamStages$1(owner, options = {}) {
			return owner.upstream.map((upstream) => ({
				id: upstream.id,
				title: upstream.title,
				kind: options.kind ?? "image",
				service: options.service ?? "",
				genre: options.genre ?? "image",
				params: {},
				inputs: [],
				inputIndices: [],
				result: {
					artifacts: upstream.title === "" ? {} : { [upstream.title]: upstream.url },
					assetUrls: upstream.url === "" ? [] : [upstream.url],
					metadata: {}
				},
				status: "done"
			}));
		}
		// \0dsh-css:packages/video/h3-timeline/src/ui/studio/studio.module.css.mjs
		const css$1 = ".ezL1Ba_tabular{font-variant-numeric:tabular-nums}.ezL1Ba_sz10{width:10px;height:10px}.ezL1Ba_sz12{width:12px;height:12px}.ezL1Ba_studioRoot.ezL1Ba_studioRoot>:first-child{grid-area:1/1;min-width:0;min-height:0}.ezL1Ba_studioRoot.ezL1Ba_studioRoot>:nth-child(2){flex-direction:column;grid-area:1/2;min-width:0;min-height:0;display:flex;overflow:hidden}.ezL1Ba_studioRoot.ezL1Ba_studioRoot>:nth-child(3){grid-area:2/1/auto/-1;min-width:0;min-height:0;max-height:none;overflow:visible}.ezL1Ba_studioRoot{box-sizing:border-box;height:100%;min-height:0;color:var(--dsw-alias-label-primary);gap:8px;padding:12px}.ezL1Ba_railCol{flex-direction:column;gap:8px;min-width:0;height:100%;min-height:0;padding:10px 12px;display:flex;overflow:clip auto}.ezL1Ba_docBlock{border-bottom:1px solid var(--dsw-alias-border-l1);flex:none;min-width:0;padding-bottom:10px}.ezL1Ba_railCol>*{min-width:0}.ezL1Ba_docLines{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;flex-direction:column;gap:4px;padding:0 4px;font-size:10px;line-height:1.625;display:flex}.ezL1Ba_runFold{border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}.ezL1Ba_runBody{flex-direction:column;gap:8px;padding-bottom:10px;display:flex}.ezL1Ba_panel{flex:none}.ezL1Ba_focusHead{align-items:center;gap:8px;padding-bottom:6px;display:flex}.ezL1Ba_compactList{flex-direction:column;gap:4px;display:flex}.ezL1Ba_focusList{flex-direction:column;gap:8px;display:flex}.ezL1Ba_kfRow{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:6px;align-items:center;gap:8px;padding:4px 8px;display:flex}.ezL1Ba_kfTime{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);flex:none;font-size:9px}.ezL1Ba_kfDel{width:20px;height:20px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:6px;flex:none;justify-content:center;align-items:center;transition:background-color .15s,color .15s;display:flex}.ezL1Ba_kfDel:hover{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary)}.ezL1Ba_callCard{padding:6px 2px;transition:color .15s}.ezL1Ba_callCardSel .ezL1Ba_cardId,.ezL1Ba_callCardSel .ezL1Ba_cardSpan{color:var(--dsw-alias-label-primary)}.ezL1Ba_cardHead{align-items:center;gap:8px;padding-bottom:4px;display:flex}.ezL1Ba_cardId{text-transform:uppercase;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);flex:none;font-size:9px;font-weight:600}.ezL1Ba_cardSpan{text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums;min-width:0;color:var(--dsw-alias-label-tertiary);flex:auto;font-size:9px;overflow:hidden}.ezL1Ba_knobTag{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);text-transform:uppercase;letter-spacing:.06em;color:var(--dsw-alias-brand-primary);border-radius:6px;flex:none;padding:1px 4px;font-size:8px;font-weight:600}.ezL1Ba_delBtn{border:1px solid var(--dsw-alias-border-l2);text-transform:uppercase;letter-spacing:.06em;height:20px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border-radius:6px;flex:none;align-items:center;gap:4px;margin-left:auto;padding:0 6px;font-size:9px;transition:border-color .15s,background-color .15s,color .15s;display:flex}.ezL1Ba_delBtn:hover{border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 60%, transparent);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary)}.ezL1Ba_spanRow{align-items:center;gap:6px;padding:4px 0;display:flex}.ezL1Ba_spanRow>span{min-width:0}.ezL1Ba_spanRow input{width:100%;max-width:100%}.ezL1Ba_spanLabel{text-transform:uppercase;letter-spacing:.06em;color:var(--dsw-alias-label-tertiary);flex:none;font-size:9px}.ezL1Ba_spanDash{color:var(--dsw-alias-label-tertiary);font-size:9px}.ezL1Ba_callRefs{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:6px;padding:6px}.ezL1Ba_refCountOver{color:var(--dsw-alias-state-warn-primary)}.ezL1Ba_seamModeRow{align-items:center;gap:4px;padding:2px 2px 0;display:flex}.ezL1Ba_seamModeBtn{flex:none}.ezL1Ba_callRefsBody{flex-direction:column;gap:4px;margin-top:4px;display:flex}.ezL1Ba_knobFold{margin-top:4px}.ezL1Ba_knobCount{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);color:var(--dsw-alias-brand-primary);border-radius:6px;padding:0 4px;font-size:8px}.ezL1Ba_knobGrid{border-top:1px solid var(--dsw-alias-border-l1);grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 16px;margin-top:4px;padding-top:6px;display:grid}.ezL1Ba_knobGrid>*,.ezL1Ba_knobGrid label>span{min-width:0}.ezL1Ba_knobGrid input,.ezL1Ba_knobGrid select{max-width:100%}.ezL1Ba_knobGrid select{color-scheme:light}.ezL1Ba_beatsWrap{flex-direction:column;gap:4px;display:flex}.ezL1Ba_beatsWrap>*{min-width:0}.ezL1Ba_railCol input,.ezL1Ba_railCol select,.ezL1Ba_railCol textarea{box-sizing:border-box}.ezL1Ba_beatErr{color:var(--dsw-alias-state-error-primary);font-size:8px;line-height:1.25}.ezL1Ba_textHead{justify-content:space-between;align-items:center;display:flex}.ezL1Ba_textLabel{text-transform:uppercase;letter-spacing:.06em;color:var(--dsw-alias-label-tertiary);font-size:9px}.ezL1Ba_enhanceRow{align-items:center;gap:4px;display:flex}.ezL1Ba_enhanceBtn{text-transform:uppercase;letter-spacing:.06em;color:var(--dsw-alias-brand-primary);cursor:pointer;background:0 0;border:none;border-radius:6px;padding:2px 4px;font-size:9px;font-weight:500;transition:background-color .15s}.ezL1Ba_enhanceBtn:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent)}.ezL1Ba_enhanceBtn:disabled{opacity:.3}.ezL1Ba_undoBtn{color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:6px;padding:2px 4px;font-size:9px;transition:background-color .15s,color .15s}.ezL1Ba_undoBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.ezL1Ba_promptBox{resize:vertical;border:1px solid var(--dsw-alias-border-l2);background:color-mix(in srgb, var(--dsw-alias-bg-base) 30%, transparent);width:100%;height:auto;min-height:2.25rem;color:var(--dsw-alias-label-primary);border-radius:6px;outline:none;padding:4px 8px;font-size:11px;line-height:1.5}.ezL1Ba_promptBox::placeholder{color:var(--dsw-alias-label-tertiary)}.ezL1Ba_promptBox:focus{border-color:var(--dsw-alias-brand-primary)}.ezL1Ba_promptBoxEmpty{border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);color:var(--dsw-alias-state-warn-primary)}.ezL1Ba_promptBoxEmpty::placeholder{color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent)}.ezL1Ba_promptBoxEmpty:focus{border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 70%, transparent)}.ezL1Ba_fileErr{color:var(--dsw-alias-state-error-primary);font-size:8px;line-height:1.25}.ezL1Ba_refRow{flex-direction:column;gap:2px;display:flex}.ezL1Ba_chips{flex-wrap:wrap;gap:4px;display:flex}.ezL1Ba_declaredChip{border:1px dashed var(--dsw-alias-border-l2);min-width:0;max-width:100%;color:var(--dsw-alias-label-secondary);border-radius:6px;align-items:center;gap:4px;padding:2px 6px 2px 2px;font-size:9px;display:inline-flex}.ezL1Ba_declaredThumb{object-fit:cover;border-radius:4px;flex:none;width:24px;height:24px;display:block}.ezL1Ba_declaredThumbBtn{border:0;flex:none;padding:0;line-height:0}.ezL1Ba_declaredName{text-overflow:ellipsis;white-space:nowrap;flex:auto;min-width:0;overflow:hidden}.ezL1Ba_declaredTag{text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-tertiary);flex:none;font-size:8px}.ezL1Ba_uploadBtn{flex:none;justify-content:center;align-items:center;width:22px;height:22px;padding:0;display:inline-flex}.ezL1Ba_uploadBtn:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary)}.ezL1Ba_stripTools{flex-wrap:wrap;align-items:center;gap:4px;padding:0 0 4px;display:flex}.ezL1Ba_stripTools>button{flex:none}.ezL1Ba_splitAtInput{flex:0 72px;min-width:0}.ezL1Ba_kfEmpty{color:var(--dsw-alias-label-tertiary);padding:8px 2px;font-size:10px}.ezL1Ba_clipsRow{align-items:center;gap:8px;display:flex}.ezL1Ba_clipsNote{text-overflow:ellipsis;white-space:nowrap;min-width:0;color:var(--dsw-alias-label-tertiary);flex:1;font-size:10px;overflow:hidden}.ezL1Ba_clipsHint{text-overflow:ellipsis;white-space:nowrap;border-left:1px solid var(--dsw-alias-border-l2);max-width:46%;color:var(--dsw-alias-label-tertiary);opacity:.85;flex-shrink:0;padding-left:8px;font-size:10px;overflow:hidden}.ezL1Ba_filmBox{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover);border-radius:6px;flex-direction:column;flex:1;min-height:0;padding:8px 10px;display:flex}.ezL1Ba_histRow{flex-wrap:wrap;flex:none;align-items:center;gap:4px;padding-bottom:6px;display:flex}.ezL1Ba_histChip{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover);font-family:var(--dsw-alias-font-mono,ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);color:var(--dsw-alias-label-secondary);border-radius:6px;padding:2px 6px;font-size:9px;text-decoration:none;transition:border-color .15s,color .15s}.ezL1Ba_histChip:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}.ezL1Ba_heroRow{flex:1;align-items:center;gap:8px;min-height:0;padding-bottom:4px;display:flex;overflow-x:auto}.ezL1Ba_finalCut{box-sizing:border-box;border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent);min-width:0;height:100%;box-shadow:0 0 18px -6px color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent);border-radius:6px;flex-direction:column;flex:1;gap:4px;padding:6px;display:flex}.ezL1Ba_player{object-fit:contain;background:color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent);border-radius:6px;flex:1;width:100%;height:100%;min-height:0}.ezL1Ba_cutBar{align-items:center;gap:4px;padding:0 2px;display:flex}.ezL1Ba_cutIcon{width:12px;height:12px;color:var(--dsw-alias-brand-primary);flex:none}.ezL1Ba_cutTime{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);margin-left:4px;font-size:9px}.ezL1Ba_cutOpen{color:var(--dsw-alias-brand-primary);text-underline-offset:2px;margin-left:auto;font-size:9px}.ezL1Ba_cutOpen:hover{text-decoration:underline}.ezL1Ba_winTile{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover);border-radius:6px;flex-direction:column;flex:none;gap:4px;width:9rem;height:100%;padding:6px;transition:border-color .15s;display:flex}.ezL1Ba_winTile:hover{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent)}.ezL1Ba_winVid{background:color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent);object-fit:cover;border-radius:6px;flex:1;width:100%;min-height:0}.ezL1Ba_winName{text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);padding:0 2px;font-size:9px;overflow:hidden}.ezL1Ba_emptyGlyph{width:20px;height:20px;color:var(--dsw-alias-label-tertiary)}.ezL1Ba_laneInspector{border-top:1px solid color-mix(in srgb, var(--dsw-alias-label-tertiary) 25%, transparent);flex-direction:column;gap:4px;padding:6px 0 2px;display:flex}.ezL1Ba_laneRow{align-items:center;gap:6px;display:flex}.ezL1Ba_laneName{text-overflow:ellipsis;white-space:nowrap;max-width:160px;color:var(--dsw-alias-label-secondary);flex:none;font-size:10px;overflow:hidden}.ezL1Ba_laneSelect{border:1px solid color-mix(in srgb, var(--dsw-alias-label-tertiary) 40%, transparent);color:var(--dsw-alias-label-primary);background:0 0;border-radius:4px;flex:none;padding:1px 4px;font-size:10px}.ezL1Ba_laneText{border:1px solid color-mix(in srgb, var(--dsw-alias-label-tertiary) 40%, transparent);min-width:120px;color:var(--dsw-alias-label-primary);background:0 0;border-radius:4px;flex:1;padding:2px 6px;font-size:10px}.ezL1Ba_laneDelete{color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;flex:none;padding:0 4px;font-size:12px}.ezL1Ba_laneDelete:hover{color:var(--dsw-alias-state-danger-primary)}.ezL1Ba_blockerWrap{display:block}.ezL1Ba_laneBlocker{border:1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);color:var(--dsw-alias-label-primary);border-radius:8px;margin-bottom:6px;padding:6px 10px;font-size:11px;line-height:1.45}.ezL1Ba_gateFace{color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere;font-size:11px;line-height:1.45}.ezL1Ba_spanInfo{color:var(--dshtx2);cursor:help;user-select:none;font-size:12px;line-height:1}.ezL1Ba_v2vPromptRow{flex-wrap:nowrap;align-items:center;gap:6px;padding:0 0 4px;display:flex}.ezL1Ba_v2vPromptLabel{color:var(--dsw-alias-label-secondary);white-space:nowrap;flex:none;font-size:10px}.ezL1Ba_v2vPromptInput{flex:auto;min-width:0}";
		const tagId$1 = "@melite/video-h3-timeline/studio.module.css@cc20f87c";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@melite/video-h3-timeline";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var studio_module_css_default = {
			"beatErr": "ezL1Ba_beatErr",
			"beatsWrap": "ezL1Ba_beatsWrap",
			"blockerWrap": "ezL1Ba_blockerWrap",
			"callCard": "ezL1Ba_callCard",
			"callCardSel": "ezL1Ba_callCardSel",
			"callRefs": "ezL1Ba_callRefs",
			"callRefsBody": "ezL1Ba_callRefsBody",
			"cardHead": "ezL1Ba_cardHead",
			"cardId": "ezL1Ba_cardId",
			"cardSpan": "ezL1Ba_cardSpan",
			"chips": "ezL1Ba_chips",
			"clipsHint": "ezL1Ba_clipsHint",
			"clipsNote": "ezL1Ba_clipsNote",
			"clipsRow": "ezL1Ba_clipsRow",
			"compactList": "ezL1Ba_compactList",
			"cutBar": "ezL1Ba_cutBar",
			"cutIcon": "ezL1Ba_cutIcon",
			"cutOpen": "ezL1Ba_cutOpen",
			"cutTime": "ezL1Ba_cutTime",
			"declaredChip": "ezL1Ba_declaredChip",
			"declaredName": "ezL1Ba_declaredName",
			"declaredTag": "ezL1Ba_declaredTag",
			"declaredThumb": "ezL1Ba_declaredThumb",
			"declaredThumbBtn": "ezL1Ba_declaredThumbBtn",
			"delBtn": "ezL1Ba_delBtn",
			"docBlock": "ezL1Ba_docBlock",
			"docLines": "ezL1Ba_docLines",
			"emptyGlyph": "ezL1Ba_emptyGlyph",
			"enhanceBtn": "ezL1Ba_enhanceBtn",
			"enhanceRow": "ezL1Ba_enhanceRow",
			"fileErr": "ezL1Ba_fileErr",
			"filmBox": "ezL1Ba_filmBox",
			"finalCut": "ezL1Ba_finalCut",
			"focusHead": "ezL1Ba_focusHead",
			"focusList": "ezL1Ba_focusList",
			"gateFace": "ezL1Ba_gateFace",
			"heroRow": "ezL1Ba_heroRow",
			"histChip": "ezL1Ba_histChip",
			"histRow": "ezL1Ba_histRow",
			"kfDel": "ezL1Ba_kfDel",
			"kfEmpty": "ezL1Ba_kfEmpty",
			"kfRow": "ezL1Ba_kfRow",
			"kfTime": "ezL1Ba_kfTime",
			"knobCount": "ezL1Ba_knobCount",
			"knobFold": "ezL1Ba_knobFold",
			"knobGrid": "ezL1Ba_knobGrid",
			"knobTag": "ezL1Ba_knobTag",
			"laneBlocker": "ezL1Ba_laneBlocker",
			"laneDelete": "ezL1Ba_laneDelete",
			"laneInspector": "ezL1Ba_laneInspector",
			"laneName": "ezL1Ba_laneName",
			"laneRow": "ezL1Ba_laneRow",
			"laneSelect": "ezL1Ba_laneSelect",
			"laneText": "ezL1Ba_laneText",
			"panel": "ezL1Ba_panel",
			"player": "ezL1Ba_player",
			"promptBox": "ezL1Ba_promptBox",
			"promptBoxEmpty": "ezL1Ba_promptBoxEmpty",
			"railCol": "ezL1Ba_railCol",
			"refCountOver": "ezL1Ba_refCountOver",
			"refRow": "ezL1Ba_refRow",
			"runBody": "ezL1Ba_runBody",
			"runFold": "ezL1Ba_runFold",
			"seamModeBtn": "ezL1Ba_seamModeBtn",
			"seamModeRow": "ezL1Ba_seamModeRow",
			"spanDash": "ezL1Ba_spanDash",
			"spanInfo": "ezL1Ba_spanInfo",
			"spanLabel": "ezL1Ba_spanLabel",
			"spanRow": "ezL1Ba_spanRow",
			"splitAtInput": "ezL1Ba_splitAtInput",
			"stripTools": "ezL1Ba_stripTools",
			"studioRoot": "ezL1Ba_studioRoot",
			"sz10": "ezL1Ba_sz10",
			"sz12": "ezL1Ba_sz12",
			"tabular": "ezL1Ba_tabular",
			"textHead": "ezL1Ba_textHead",
			"textLabel": "ezL1Ba_textLabel",
			"undoBtn": "ezL1Ba_undoBtn",
			"uploadBtn": "ezL1Ba_uploadBtn",
			"v2vPromptInput": "ezL1Ba_v2vPromptInput",
			"v2vPromptLabel": "ezL1Ba_v2vPromptLabel",
			"v2vPromptRow": "ezL1Ba_v2vPromptRow",
			"winName": "ezL1Ba_winName",
			"winTile": "ezL1Ba_winTile",
			"winVid": "ezL1Ba_winVid"
		};
		// src/ui/studio/studioCopy.ts
		/**
		* studioCopy.ts — THE STUDIO COPY DICTIONARY (the rail-law audit's
		* H8, 2026-10-31). Client UI copy is locale-owned (the estate's
		* decision, mirrored from card-base's square.ts): presentation code
		* owns no copy literals; it consumes them here through the typed
		* seat. A second locale plugs into this dictionary without touching
		* a single studio component.
		*
		* THE BOUND: static user-visible FACES live here (labels, titles,
		* placeholders, aria names). Computed LAW WORDINGS — a hover title
		* that narrates its lane's own rule with live numbers ("3 claimed —
		* the loader holds 8 slots…") — are one-of-a-kind per seat and ride
		* the seat; the dictionary would only rename them, not own them.
		* The refusal/error literals that EVERY seat shares live in
		* refUtils (FOREIGN_URL_REFUSAL, REF_READ_ERROR) — one law, one
		* home, not two.
		*/
		/** The typed dictionary. Keys are stable copy ids. */
		// v8 ignore next -- exercised key-by-key by the copy wall's census arm
		const studioCopy = {
			/** Image-bus label (terse face law, 2026-11-05: the anchor-slot
			*  prose died with the anchor face — the cap tail carries the
			*  count; labels are faces, prose lives in hint seats). */
			imagesBusLabel: "Images",
			/** THE SETTLEMENT VOICE (h¹, the flip-settlement law): the pick
			*  gate reseated the family-dead strand to land the pick — it
			*  names the cleared keys and the lane that refuses them. A
			*  settlement is VOICED, never silent and never a bare refusal:
			*  the silent strand was the bricked-doc burn (the four keys
			*  stranded under a hidden tab until the pick gate gang-refused). */
			gateSettled(dropped) {
				return "THE COMPOSE GATE SETTLED — cleared " + dropped.join(", ") + ": the reference lane (t4r) doesn't sanction them. The pick landed.";
			},
			/** Ref-videos lane label (terse, symmetric with the sister lanes). */
			refVideos: "Videos",
			/** Ref-audios lane label (terse, symmetric with the sister lanes). */
			refAudios: "Audios",
			/** Ref-mods lane label (engine-side packs). */
			refMods: "Ref mods",
			/** The mods path door's placeholder (the wire's example path). */
			/** The mods path door's accessible name. */
			/** The anchor slot's square caption (the bus's slot 1). */
			/** The strip pane's head. */
			timelineTitle: "Timeline",
			/** The preview pane's head. */
			previewTitle: "Preview",
			/** The preview's empty state (the run order, in one line). */
			previewEmpty: "No render yet — author the calls below, then Run.",
			/** Focused mode's back door. */
			backToGlobal: "Back to global parameters",
			backToGlobalTip: "Back to the run's global parameters — or click any empty spot in the timeline",
			audioSubTitle: "Audio",
			audioSubHint: "positioned clips · per-lane wiring",
			/** The prompt lane's enhance action. */
			enhanceAction: "Rewrite this call's prompt in H3 cinematic style",
			/** The prompt lane's empty-state placeholder (and its refusal hint). */
			promptPlaceholder: "describe the action, camera, and mood for this call — empty calls refuse the plan",
			/** The recipe engine's frame-rate seat. */
			fps: "FPS",
			/** (operator 2026-11-05) the GENERAL head — the studio-owned
			*  clock rides here above the generic knobs (fps is a doc
			*  control, not a card param; CardForm cannot seat it). */
			generalTitle: "General",
			/** (operator 2026-11-05: "THE FPS DIDN'T GET MOVED TO THE GENERAL
			*  knobs below it. */
			/** The refs-clips lane's per-clip removal. */
			removeClip: "remove the clip",
			/** The declared chip's card tag (the inherit arm's marker). */
			declaredCardTag: "card",
			/** The bucket door-guard's stand-down default (a pinned window owns its audio). */
			pinnedStanddown: "pinned window — this input stands down",
			/** The bus-count tail's pinned dot. */
			countPinnedTail: " · pinned",
			/** The bus-count tail's override dot (the refs bus lanes' replace law). */
			countOverridesTail: " · overrides",
			/** The bus-count tail's merge dot (the mods seat's merge law, G7 2026-11-08: the call's chips ride WITH the card mods). */
			countMergedTail: " · merged",
			/** The declared chip's hover law (card-level defaults ride until a stated lane replaces them). */
			declaredChipTitle: (url) => `card-level default — rides this window while the call states no chips of its own (a stated lane replaces it; edit via the card params)\n${url}`,
			/** The mods bucket's declared chip hover (the merge law: the card mods ride every window; a call's chips merge with them). */
			modDeclaredChipTitle: (url) => `card-level mod — rides every window; a call's own chips merge with it (the compose dedupes by value)\n${url}`,
			/** The declared mod chip's detach verb (G7's writer seat, 2026-11-09: the run-level lane is authored by the studio — the press writes the DOC verb). The detach button's accessible name. */
			modDeclaredRemoveTitle: (url) => `detach ${url} — the run's declared mod lane drops this card-level pack`,
			/** The mod chip's hover law (the any-media seat: media bakes, stems reuse). */
			modChipTitle: (chip) => `refmod seat — media bakes into a pack at the run (the system handles the conversion); .safetensors stems reuse the engine's loader\n${chip}`,
			/** The call head shared by the focused card and the compact row (one face, two seats). */
			modelCallHead: (index) => `#${index} · Model call ${index + 1}`,
			/** The card header's span readout (frames, span seconds, seam-carried delivery). */
			spanReadout: (start, end, spanSec, deliveredSec) => `frames ${start}–${end} · span ${spanSec}s → delivered ${deliveredSec}s`,
			/** The knob badge (per-call override count). */
			knobTag: (count) => `${count} knob${count === 1 ? "" : "s"}`,
			/** The call Delete button's accessible name. */
			deleteCallAria: (index) => `Delete call ${index}`,
			/** The call Delete button's visible verb. */
			deleteAction: "Delete",
			/** The span row's head. */
			spanWord: "Span",
			/** The span start field's label. */
			callStartLabel: (index) => `Call ${index} start frame`,
			/** The span end field's label. */
			callEndLabel: (index) => `Call ${index} end frame`,
			/** The span row's ripple note. */
			spanNote: "the frame where this call ends — the next call starts there",
			/** The reference bundle's head. */
			refsHead: "Reference bundle (this call)",
			/** THE CONTEXT-CARRY MODES (the window editor's seam seat, spelled
			*  whole — three states, one seat; the strip's chip stays the
			*  quick cut toggle, this modal owns the full vocabulary). */
			seamModeHead: "Context carry (the seam into this call)",
			seamModeStock: "Stock",
			seamModeCarry: "Carry",
			seamModeCarryKeyframe: "Carry + keyframe",
			seamModeStockTip: "stock — no context carry: this window renders independent, a true butt against the last (the operator's manual escape hatch — NEVER the default, never agent-authored; H3 hard-cuts on its own when a shot must start fresh)",
			seamModeCarryTip: "carry — the latent tail continues across the seam at the proven 22-frame overlap (the default)",
			seamModeCarryKeyframeTip: "carry + keyframe — the latent tail carries AND the previous window's final frame is pinned as this window's first frame (more consistent shots)",
			seamModeAria: "Context carry mode",
			/** The image lane's add-row verb. */
			addRefImage: "+ image",
			/** The add-row faces, one per lane (symmetric law, 2026-11-05). */
			addRefVideo: "+ video",
			addRefAudio: "+ audio",
			/** The knob fold's head. */
			knobsHead: "Call knobs",
			/** A knob row's accessible name. */
			callKnobAria: (index, knob) => `Call ${index} knob: ${knob}`,
			/** The data-URL chip's slot label. */
			uploadChipLabel: (slot) => `upload ${slot}`,
			/** (D2) The thumb's accessible name — opens the DSH lightbox. */
			imagePreviewAria: (name) => `preview ${name}`,
			/** (D2) ImageLightbox's dialog name — locale-owned copy for the
			*  DSH primitive's own labels, never hardcoded at the seat. */
			imagePreviewDialog: "image preview",
			/** (D2) ImageLightbox's close-control label. */
			imagePreviewClose: "close preview",
			/** The prompt lane's head. */
			promptHead: "the prompt this call sends to H3",
			/** The enhance button's accessible name. */
			enhanceCallPromptLabel: (index) => `Enhance call ${index} prompt`,
			/** The enhance button's in-flight face. */
			enhancingNow: "enhancing…",
			/** The enhance button's rest face. */
			enhanceStyleAction: "✨ H3 style",
			/** The undo-enhance button's accessible name. */
			undoEnhanceCallPromptLabel: (index) => `Undo enhance call ${index} prompt`,
			/** The undo-enhance button's visible verb. */
			undoAction: "↩ undo",
			/** The prompt textarea's accessible name. */
			callPromptAria: (index) => `Call ${index} prompt`,
			/** The rail's head in global mode. */
			/** The rail's hint (rows, prompts, guides, the compiler's cut law). */
			/** The focused mode's back action. */
			globalAction: "Global",
			/** The compact row's empty-prompt face. */
			/** A duration in whole seconds with its unit (call rows, keyframe times). */
			secondsLabel: (value) => `${value}s`,
			/** The keyframes panel's head (operator 2026-11-05: keyframes ARE
			*  the surface — never "legacy", never an escape hatch). */
			keyframesTitle: "Keyframes",
			/** The keyframes panel's hint: the pin contract, terse. */
			keyframesHint: "image pins — endpoint pins anchor the window's first/last frame",
			/** A keyframe row's frame field label. */
			keyframeFrameLabel: (index) => `Keyframe ${index} frame`,
			/** A keyframe row's pick icon accessible name (defect B, operator
			*  2026-11-06: the rows work like the audio upload inputs — an icon
			*  that opens the source picker, never an image square). */
			kfRowPickAria: (index) => `Keyframe ${index} source`,
			/** A keyframe row's Delete button accessible name. */
			deleteKeyframeAria: (index) => `Delete keyframe ${index}`,
			/** A keyframe row's Delete tooltip (the pin channel has one kind). */
			deleteKeyframeTip: "Delete this keyframe",
			/** The strip head's door into the keyframes subview (defect B,
			*  operator 2026-11-06: the keyframe editor is its OWN standalone
			*  submenu — the door rides the strip head, named for the subview). */
			keyframesDoor: "Keyframes",
			/** The strip head door's tooltip. */
			keyframesDoorTip: "Open the keyframes editor",
			/** The subview's add-door aria — the pin lands at the playhead. */
			kfAddAria: "Add keyframe at playhead",
			/** The subview's add-door tooltip: the three doors, named. */
			kfAddTip: "Pick the pin's image — from flow, from media, or from file; the pin lands at the playhead",
			/** The subview's empty face — the pin doors, named. */
			kfEmptyNote: "No pins yet — double-click the keyframes lane, or use the add door beside the title",
			/** A guide square's label. */
			guideSlotLabel: (kind) => `${kind} guide`,
			/** The strip clip's chrome head: index · seconds — prompt text (F-B1;
			*  consumed at docCalls.ts clip-header; the spanReadout class). */
			clipHeader: (index, seconds, text) => `C${index + 1} · ${seconds}s — ${text}`,
			/** The bus-count tail's over-cap arm (F-B2; consumed CallCard ×2). */
			overCapTail: "over cap",
			/** The bus-count tail's over-bus arm (F-B2; consumed CallCard). */
			overBusTail: "over bus",
			/** The image guide lane's gutter name (F-B3; VIDEO_TIMELINE_TRACKS). */
			imageGuideLane: "Keyframes",
			/** A keyframe-lane chip's accessible name (F-B6; slice 3's lane UI). */
			keyframeLaneChipAria: (frame) => `Image pin at frame ${frame}`,
			/** A keyframe-lane chip's visible frame readout (F-B6; slice 3). */
			keyframeFrameReadout: (frame) => `${String(frame)}`,
			/** The drop hint when a pin will snap to a window boundary (F-B6). */
			dropSnapHint: "snap to window edge",
			/** The drop hint when a pin stays interior to its window (F-B6). */
			dropInteriorHint: "interior guide",
			/** The strip refusal when a pin lands outside every window (F-B6;
			*  the plan door's own refusal, surfaced). */
			gapRefusal: "that frame is outside every call window — pins ride inside a window",
			/** (§0.5, the window split) the strip refusal when the split finds
			*  no legal frame (the 22f base / 17f step windows): the grid's
			*  shortest halves don't fit — the shared laneErr slot's voice. */
			splitRefusal: "this window is too short to split — its shortest legal halves don't fit; lengthen it first",
			/** (D-19, the v2v lane-mirror cure 2026-11-18) the derived
			* whole-film window's OWN readout — the one span the armed edit
			* composes when no windows are authored, painted in the authoring
			* lane so the cut doors have their object. The words mirror the
			* commission row's carry seat (the same truth, the lane's voice). */
			v2vDerivedWindowText: "whole film — derived join (Add cut authors the first spans)",
			/** (D-19) the derived window is READ-ONLY: a geometry gesture on it
			*  (drag body / drag edge / delete) answers LOUD in the shared
			*  laneErr slot — never a silent snap-back. The cut doors (Add cut,
			*  the divide seat) are the verbs that author real spans. */
			v2vDerivedReadonly: "the whole-film window is derived — it mirrors the run; Add cut (or the divide seat) authors the first real spans",
			/** (queue 11 reopened, the FORM seat) the video2video leaf face's
			*  own words — the windows list + the split-by-timestamp seat the
			*  operator named ("NO WINDOWS IN THE FORM!"): the same copy law
			*  as the strip head's atoms, this dictionary's own census. */
			/** (queue 11 reopened) the windows list's row label — a
			*  parameterized face (W-index + the span's seconds + the seam +
			*  the text), riding OUTSIDE the flat single-line census by
			*  construction. */
			v2vWindowRow: (index, startSec, endSec, seam, text) => `W${index} · ${startSec}s–${endSec}s${seam === "" ? "" : ` · ${seam}`}${text === "" ? "" : ` · ${text}`}`,
			v2vFormHead: "Windows — the video-to-video spans this edit composes",
			v2vFormHint: "each window is one span of the run; the split seat below cuts one in two",
			v2vFormSplitLabel: "Split at (seconds)",
			v2vFormSplitTip: "the timestamp to split at — 2 splits the containing window at 2s (snapped to the authoring lattice)",
			v2vFormSplitPlaceholder: "at sec",
			v2vFormCutAria: "Split the window",
			v2vFormRefusal: "state a timestamp first — the form splits at the seconds you name, or the window is too short to halve",
			v2vFormEmptyNote: "no windows yet — the timeline strip's calls section owns the spans; this list reads them",
			/** (C6, the imageless pin) a PENDING pin's chip faces — the
			*  double-click authors the frame first; the image rides only
			*  through the picker doors. Until it does, the chip NAMES its
			*  state on every face: the row the card cannot compose never
			*  looks settled (the run door's "image is required" refusal is
			*  the loud backstop). */
			keyframePendingAria: (frame) => `Image pin at frame ${frame} — PENDING: no image yet (the run refuses it)`,
			/** A pending pin's visible readout — the frame plus the state word. */
			keyframePendingReadout: (frame) => `${frame} · pending`,
			/** The pending chip's drop hint / tooltip law — the repair and the backstop. */
			keyframePendingHint: "no image yet — pick one in the keyframes editor; the run door refuses an imageless pin",
			/** The keyframe lanes' hint when no pins exist (F11; strip prop). */
			keyframeLaneHint: "double-click a lane to pin an image at that frame",
			/** The strip's empty-calls hint (F11; strip prop, was a raw literal). */
			stripEmptyPromptsHint: "No calls — double-click the timeline to add one",
			/** The preview pane's empty face hint (F11; StudioPreview). */
			previewEmptyHint: "render a run to see the film",
			/** The preview pane's frames meta (F11; StudioPreview). */
			previewFramesMeta: (frames, fps) => `${String(frames)} frames · ${String(fps)} fps`,
			/** The preview pane's cut meta (F11; StudioPreview). */
			previewCutMeta: (index, count) => `cut ${String(index + 1)} / ${String(count)}`,
			/** A guide square's accessible name. */
			callGuideSlotLabel: (callIndex, kind) => `Call ${callIndex} ${kind} guide`,
			/** The recipe group's head. */
			/** The clips row's head. */
			clipsTitle: "Clips",
			/** The clips count face (clips present). */
			clipsCountNote: (count) => `${count} clip${count === 1 ? "" : "s"} on the audio lanes — drag to move, × to remove`,
			/** The clips count face (no clips yet). */
			clipsEmptyHint: "none — add from a lane's ⤴ in the timeline, or drop a file on any lane",
			/** The door-guard hint (clips pin their windows). */
			clipsGuardHint: "pinned windows own their audio: music clip ⇒ no bed there · dialogue/sfx clip ⇒ ref audios mute there — no accidental overlap",
			/** The lane inspector's head. */
			lanesInspectorTitle: "Lanes — words & events",
			/** The dialogue lane's option face. */
			laneDialogue: "Dialogue",
			/** The music lane's option face. */
			laneMusic: "Music",
			/** The sfx lane's option face. */
			laneSfx: "SFX",
			/** The lane picker's accessible name: the clip's own name leads. */
			laneSelectLabel: (name) => `${name} lane`,
			/** The dialogue lane's text placeholder. */
			dialoguePlaceholder: "the exact spoken words (verbatim, unabridged — they move the mouth)",
			/** The sfx lane's text placeholder. */
			sfxPlaceholder: "the event the soundscape times (e.g. a sudden explosion rocks the room)",
			/** The music lane's text placeholder. */
			musicPlaceholder: "music description (rides non_diegetic_music)",
			/** The run-history row's head. */
			runsTitle: (count) => `Runs (${count})`,
			/** A run-history chip's visible face (short id + duration). */
			historyChipLabel: (shortId, duration) => `${shortId} · ${duration}s`,
			/** The final-cut bar's head. */
			finalCutTitle: "Final cut",
			/** The final-cut bar's time readout. */
			cutTimeLabel: (sec, frame, total) => `${sec}s · frame ${frame}/${total}`,
			/** The final-cut bar's open action. */
			openAction: "open",
			/** A window tile's fallback name word. */
			windowTileWord: "window",
			/** The strip's meta line (calls, frames, clock, seconds). */
			stripMeta: (args) => `${args.calls} call${args.calls === 1 ? "" : "s"} · ${args.frames} fr · ${args.fps} fps · ${args.seconds}s`,
			/** The strip's hint (one card = one call, edges, extend, knobs dot). */
			stripHint: "one card = one model call · drag an edge = move the cut · double-click a card = edit it · double-click the ruler or empty lane = add a window · pull the tail = extend · cyan dot = knobs override · click a call = open it in the left panel",
			/** The lane blocker (reference audio locks the D-M-E lanes). */
			laneBlockedMessage: "reference audio is wired on a call — the dialogue / music / SFX lanes are LOCKED (the clips and the audio inputs are mutually exclusive; clear the call's Ref audios to place clips)",
			/** The bar's calls lane label. */
			callsLabel: "Calls",
			/** ── THE MOD-MODE CALLS FACES (operator 2026-11-14: "there is
			*  still the default call in the timeline bar that tells them to
			*  describe their video there, when that isn't used at all") — the
			*  lane names its calls-readership under an armed commission, so
			*  the default invitation never lies about the armed run. */
			/** The calls lane head under a NON-reading armed commission (the
			*  run composes from the bag alone — the lane is not read). */
			callsDormantLabel: (kind) => `Calls — dormant under ${studioCopy.commissionKindLabel(kind)}`,
			/** The calls lane's empty hint under a NON-reading armed
			*  commission: why the starter stood down (the armed commission
			*  owns this run's inputs). */
			callsDormantHint: (kind) => `${studioCopy.commissionKindLabel(kind)} is armed — this run composes from the mod's own inputs and does not read this lane (disarm the mod to author the film here)`,
			/** The calls lane head under a READING armed commission (reshoot,
			*  loras): the lane's text rides the run. */
			callsPromptSeatLabel: (kind) => `Calls — the ${studioCopy.commissionKindLabel(kind)} run's prompt`,
			/** The calls lane's empty hint under a READING armed commission:
			*  describe the shot here — this text IS the run's prompt. */
			callsPromptSeatHint: (kind) => `${studioCopy.commissionKindLabel(kind)} is armed — describe the shot here: this lane's text is the run's prompt`,
			/** ── THE VIDEO-TO-VIDEO AND CUTS FACE (queue 11, operator
			*  2026-11-08, verbatim: "WHEN YOU ADD THE MOD FOR VIDEO TO
			*  VIDEO, IT CHANGES THE TIMELINE BAR UNDER THE 'CALLS' SECTION
			*  FOR THE VIDEO TO VIDEO AND CUTS.") — the edit mod's presence
			*  swaps the calls lane into the cut-authoring face: the windows
			*  are the video-to-video spans, the ADD CUT door is visible on
			*  the strip's own head. */
			/** The calls lane head under the armed edit bag (the windows are
			*  the run's own video-to-video spans). */
			callsV2vLabel: "Video-to-video — windows & cuts",
			/** THE V2V PROMPT SEAT (the no-UI burn, operator 2026-11-10:
			* "THERE IS NO USER INTERFACE FOR THE ACTUAL PROMPT THAT GOES —
			* THE AGENT MAKES ONE, THEN I GET NO UI FOR IT"): the edit's
			* prompt — the ONE text the run carries — renders on the strip
			* itself, first row under the header, the agent's authored text
			* visible and editable. Under v2v the calls' prose stands down;
			* THIS seat is the prose's lawful home on the user's surface. */
			v2vPromptLabel: "Edit prompt — the text this run carries",
			v2vPromptPlaceholder: "what happens in the edit (the agent's text lands here — edit it freely)",
			v2vPromptTip: "The edit's own prompt seat — the one text the video-to-video run carries (the lane's windows and cuts read; each call's prose does not). What the agent composed shows here verbatim; typing edits the same seat.",
			/** The calls lane's empty hint under the armed edit bag. (D-19
			*  re-word 2026-11-18: the pre-cure sentence promised "Add cut
			*  divides the window" while the empty doc held no window — a verb
			*  with no object. The hint now states the whole-film truth; with
			*  the derived window painting, the lane is empty only when the
			*  axis itself has no extent — the belt, never the working state.) */
			callsV2vHint: "Video edit is armed — the run edits the whole film as one window; author spans with Add cut (each window is one video-to-video span, cut seams only — never a chain)",
			/** The strip head's visible cut door (the queue-11 law: the
			*  ability to add cuts is a CONTROL on the face, never a hidden
			*  gesture). */
			addCutDoor: "Add cut",
			/** The cut door's tip. */
			addCutDoorTip: "Cut the window at the playhead into two (cut seam)",
			/** ── THE TIMESTAMP SPLIT SEAT (queue 11's second block, operator
			*  2026-11-08: "the video2video form that would allow clips to
			*  split by timestamp. I.e. split at 2 seconds, with the option
			*  to select how context is carried.") — the seconds input + the
			*  carry-mode menu beside the Add cut door. */
			/** The timestamp input's label. */
			splitAtLabel: "Split at (seconds)",
			/** The timestamp input's tip. */
			splitAtTip: "State a timestamp — the cut lands at that second instead of the playhead",
			/** The timestamp input's placeholder. */
			splitAtPlaceholder: "at sec",
			/** The carry-mode menu's label. */
			splitCarryLabel: "Context carry across the split",
			/** The carry-mode menu's tip. */
			splitCarryTip: "How context carries across the new seam",
			/** The carry menu's stock row (no carry — the split's default). */
			splitCarryStock: "Stock — no carry",
			/** The carry menu's carry row. */
			splitCarryCarry: "Carry — 22-frame overlap",
			/** The carry menu's carry+keyframe row. */
			splitCarryKeyframe: "Carry + keyframe",
			/** The prose doors' refusal under the v2v face: the edit composes
			*  from the mod's own prompt seat — the lane's TEXT is not read
			*  (its windows and cuts are). */
			callsV2vProseHint: "Video edit composes from the mod's own prompt seat — this lane's windows and cuts are read, its prose is not",
			/** ── THE COMMISSION RAIL (§9's mod projection) ────────────────────
			*  One row per ARMED mod bag. The kind's face is the operator's own
			*  word for the door; the seats line names what the entry states;
			*  the geometry line names the windows the extend will build. */
			commissionKindLabel: (kind) => {
				switch (kind) {
					case "edit": return "Video edit";
					case "replace": return "Replace";
					case "repair": return "Repair";
					case "extend": return "Extend";
					case "reshoot": return "Reshoot";
					case "loras": return "LoRAs";
					default: return kind;
				}
			},
			/** A commission's armed row voice (what the row means). */
			commissionRowTitle: (kind) => `${studioCopy.commissionKindLabel(kind)} is armed — this row is the commission the compose will build (agent-authored; edit the mod bag to change it)`,
			/** A present bag that is not an entry list: the run door refuses it
			*  (a bag is an array of exactly one entry), so the row says so. */
			commissionMalformed: (kind) => `${studioCopy.commissionKindLabel(kind)} bag is present but is not an entry list — the run door refuses this arm (a bag is an array holding exactly one entry)`,
			/** A bag whose entry is not an object: armed, and the door refuses
			*  its missing seats — the row says so instead of hiding the arm. */
			commissionBadEntry: (kind) => `${studioCopy.commissionKindLabel(kind)} bag's entry is not an object — the run door refuses this arm (an entry states the arm's seats)`,
			/** The seats↔geometry join on a commission row (punctuation owned
			*  by the dictionary, like the seats' own middle dot). */
			commissionDetailJoin: " — ",
			/** The seats line: "source_clip clips/a.mp4 · strength 2". */
			commissionSeats: (seats) => seats.map((s) => `${s.key} ${s.value}`).join(" · "),
			/** The composition line: "4 × 243f · 12.730s". */
			commissionGeometry: (args) => `${args.windows} × ${args.windowFrames}f · ${(args.deliveredFrames / 24).toFixed(3)}s`,
			/** One window segment's face on the drawn window strip. */
			commissionWindowSegment: (index, windowFrames) => `w${index + 1} · ${windowFrames}f`,
			/** The document readout (calls, seconds, guides, knobbed calls). */
			docReadout: (args) => `${args.calls} call${args.calls === 1 ? "" : "s"} · ${args.seconds}s · ${args.guides} guide${args.guides === 1 ? "" : "s"}${args.knobs > 0 ? ` · ${args.knobs} call${args.knobs === 1 ? "" : "s"} with knobs` : ""}`,
			/** The unwired-keyframes warning (C6: the studio's gate face names
			*  the PENDING state before the run — the door's refusal is the
			*  backstop, named here). */
			unwiredWarning: (count) => `${count} keyframe source${count === 1 ? "" : "s"} unwired — the pin${count === 1 ? " is" : "s are"} PENDING until an image rides; wire them below or the run door refuses loud ("image is required")`,
			/** The run fold's head. */
			runParametersTitle: "Run parameters",
			/** The run fold's layer note. */
			runLayerNote: "Layer A — global · calls inherit",
			/** The Steps knob's face. */
			knobSteps: "Steps",
			/** The Denoise knob's face. */
			knobDenoise: "Denoise",
			/** The Sampler knob's face. */
			knobSampler: "Sampler",
			/** The Scheduler knob's face. */
			knobScheduler: "Scheduler",
			/** The Video shift knob's face. */
			knobShiftVideo: "Video shift",
			/** The Audio shift knob's face. */
			knobShiftAudio: "Audio shift",
			/** The SLA sparsity knob's face. */
			knobSlaSparsity: "SLA sparsity",
			/** The SLA block size knob's face. */
			knobSlaBlockSize: "SLA block size",
			/** The SLA min seq len knob's face. */
			knobSlaMinSeqLen: "SLA min seq len",
			/** The SLA dense last steps knob's face. */
			knobSlaDenseLastSteps: "SLA dense last steps",
			/** The SLA protect audio knob's face. */
			knobSlaProtectAudio: "SLA protect audio",
			/** The SLA stabilize motion knob's face. */
			knobSlaStabilizeMotion: "SLA stabilize motion",
			/** The SLA ref protection knob's face. */
			knobSlaRefProtection: "SLA ref protection",
			/** The SLA dense backend knob's face. */
			knobSlaDenseBackend: "SLA dense backend",
			/** The SLA dense steps knob's face. */
			knobSlaDenseSteps: "SLA dense steps",
			/** The SLA full-prec accum knob's face. */
			knobSlaFullPrecAccum: "SLA full-prec accum",
			/** The Sharpen knob's face. */
			knobSharpen: "Sharpen",
			/** The Sharpen method knob's face. */
			knobSharpenMethod: "Sharpen method",
			/** The Sharpen strength knob's face. */
			knobSharpenStrength: "Sharpen strength",
			/** The Sharpen radius knob's face. */
			knobSharpenRadius: "Sharpen radius",
			/** The Sharpen noise gate knob's face. */
			knobSharpenNoiseGate: "Sharpen noise gate",
			/** The Sharpen iterations knob's face. */
			knobSharpenIterations: "Sharpen iterations",
			/** The Interpolate knob's face. */
			knobInterpolate: "Interpolate",
			/** The Interp model knob's face. */
			knobInterpModel: "Interp model",
			/** The Interp multiplier knob's face. */
			knobInterpMultiplier: "Interp multiplier",
			/** The Window length knob's face. */
			knobWindowLength: "Window length (frames)"
		};
		// src/ui/studio/RailBackButton.tsx
		/**
		* RailBackButton — the submenu law's exit door, ONE spelling
		* (Sahar-conformance R2, 2026-11-06: the button was triplicated
		* byte-identical inside this package — component.tsx's audio
		* submenu + CallCardsPanel's kf subview and call submenu — safe
		* only by view mutual exclusion). Every submenu carries its back
		* to global at the top (operator 2026-11-06, order b); the rail
		* owns the verb, each door owns its onClick.
		*/
		/** The one back-to-global door: ghost chevron + the global verb,
		* tip explains the click-away shortcut (the bar's empty spot). */
		function RailBackButton({ onClick }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
				tip: studioCopy.backToGlobalTip,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Button, {
					variant: "outline",
					size: "sm",
					onClick: (e) => {
						e.stopPropagation();
						onClick();
					},
					"aria-label": studioCopy.backToGlobal,
					"data-testid": "tl-back-to-global",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronLeftOutlineRegular, { className: studio_module_css_default.sz12 }),
						" ",
						studioCopy.globalAction
					]
				})
			});
		}
		// ../../web-kit/contracts/src/familyLane.ts
		/** A key is present for the family derivation when it states
		*  something: null/undefined/blank/empty-array are absence. The
		*  presence grammar every family judge shares — the derivation,
		*  the drop math, and the client mirror's refusal clause read the
		*  same seats the same way (a private spelling elsewhere is a
		*  split family waiting to burn).
		*  @param v the stated value
		*  @returns true when the value states something */
		function familyKeyPresent$1(v) {
			if (v === null || v === void 0) return false;
			if (typeof v === "string") return v.trim() !== "";
			if (Array.isArray(v)) return v.length > 0;
			return true;
		}
		/** Derive the doc's family lane, generic over the declared law data
		*  (the DECL's own law, pinned to the family's derivation module by
		*  the contract wall): lanes in declared order, first match wins —
		*  minCalls against the calls length, guideKeys at the doc level,
		*  callGuideKeys inside each calls row; a lane with no qualifiers is
		*  the fallthrough. No match = the last declared lane.
		*  @param law the family's declared lane law.
		*  @param doc the doc-shaped params (calls/keyframes/ref surface).
		*  @returns the derived lane id ('' only for an empty law — a shape
		*    the declaration judge refuses at boot). */
		function deriveFamilyLane$1(law, doc) {
			const calls = Array.isArray(doc["calls"]) ? doc["calls"] : [];
			for (const lane of law.lanes) {
				if (lane.minCalls === void 0 && lane.guideKeys === void 0 && lane.callGuideKeys === void 0) return lane.lane;
				if (lane.minCalls !== void 0 && calls.length >= lane.minCalls) return lane.lane;
				if (lane.guideKeys?.some((k) => familyKeyPresent$1(doc[k]))) return lane.lane;
				if (lane.callGuideKeys?.some((k) => calls.some((c) => familyKeyPresent$1(c?.[k])))) return lane.lane;
			}
			return law.lanes[law.lanes.length - 1]?.lane ?? "";
		}
		/** Per-media reference caps — the max stack each declared ref lane admits. */
		const REF_CAPS = {
			images: 8,
			videos: 3,
			audios: 3,
			refmods: 8
		};
		/** The carry statement's admission (defect board row 4: "expose
		* exactly one new concept — carry: true"). ABSENT = carry, THE
		* DEFAULT — the gen seam's own law (docModel.ts: "'extend'
		* (ABSENT = carry, THE DEFAULT)"): the film splits on its own
		* timeline and every segment continues from the last frame of the
		* previous. Stated false = the cut join (each segment stands
		* alone; the engine's cut preset, context 0).
		* @param entry the edit-bag entry carrying the carry seat
		* @returns true when segments join with context carry */
		function entryCarries(entry) {
			const raw = entry["carry"];
			if (raw === void 0) return true;
			if (typeof raw === "boolean") return raw;
			throw new Error(`h3-timeline edit: carry must be a boolean (true = continue each segment from the last frame of the previous; false = cut the joins) — saw ${JSON.stringify(raw)}`);
		}
		/** The context frames a seam carries: 0 for the cut join, the
		*  SEAM_OVERLAP_FRAMES generation head for any other transition
		*  (unstated included — carry is the default).
		* @param transition the seam a call states (undefined = carry)
		* @returns the join's context overlap in frames */
		function transitionOverlap(transition) {
			return transition === "cut" ? 0 : 22;
		}
		/** THE LANE-LAW RETIREMENT (2026-11-15, the operator's gate-11 burn:
		*  "WHY DO I SEE THIS BUG … I. NEVER. WANT. TO SEE. THE TESTS GO ALL
		*  GREEN. AND THIS ERROR TO EVER APPEAR AGAIN") — THE DEAD-KEY LAW IS
		*  GONE. This module used to export `T4_ONLY_KEYS` (the 26 post-pass
		*  keys a derived-t4r doc was REFUSED for stating) and
		*  `t4rInjectRefusal` (the voiced spine every door spoke), because
		*  the t4r render arm wired NO post chain: it went straight from the
		*  decode to CreateVideo, so a doc that stated a finish knob composed
		*  it into no node. Keeping the operator's lawful state had required
		*  the studio to strip the keys, the rail to hide the fields, the
		*  recipe rows to withhold Final Cut, and every write door to refuse
		*  the stranded residue — four courts enforcing an engine omission.
		*  The engine now mounts the chain on every arm (actions.ts
		*  renderH3Window: the post block sits ABOVE the family branch; the
		*  t4r mux consumes its output), so EVERY one of those keys fires on
		*  EVERY lane and NO lane refuses any key: FAMILY_LAW.deadKeys is
		*  empty, and the second-pass group renders wherever the doc derives.
		*  A future key that genuinely cannot fire on a lane must be cured by
		*  making it fire (or by the FILM_ONLY gate's precedent: a walk gate
		*  whose repair is a different doc shape, never a lane's dead letter).
		*/
		/** The knobs only a MIX can honor (2026-10-16, audit
		*  3f0b7c1a ui-truth-gap #4; the walk leg closed B6,
		*  timeline-calls-burn §CURES-OWED 5; re-scoped to the knob's true
		*  readers by B26, 2026-11-29). `duck_depth_db` is read in exactly
		*  one seat — computeFilmMix's manifest — so a doc no mix is composed
		*  over rendered, persisted and composed it into NO node: the
		*  operator set a duck depth the mix desk never saw. The mix is
		*  composed exactly when an audio row rides the doc (see
		*  {@link audioRowsRide}): the old gate judged the FAMILY (refusing
		*  a one-call doc whose rows promote it to the film path — a knob
		*  that fires — while admitting a row-less chain film — the silent
		*  no-op it was built to kill). TWO judges read THIS set: the schema
		*  walk refuses it loud when no row rides (any lane), and the
		*  studio's served surface withholds it unless the doc derives
		*  t4_chain (the withhold is a convenience keyed on the family shape;
		*  the walk is the law). */
		const FILM_ONLY_KEYS = ["duck_depth_db"];
		/** THE FAMILY-LAW DATA (the ERROR g/h cure, 2026-11-08): the
		*  family-conditional key law in the SERVED spelling — the shape
		*  FormSpecDoc.familyLaw carries so the GENERIC seats (the
		*  composeValidate gate, the studio rail's omit) can judge the
		*  family WITHOUT importing this module. THE ONE-SEAT MIGRATION
		*  (2026-11-12): this const IS the derivation — deriveWindowFamily
		*  delegates to the shared evaluator over this data
		*  (@melite/contracts familyLane.ts), so a data copy CANNOT drift
		*  from the walk (the doc-level guide aliases image/image_name/
		*  ref_image are DECLARED here, closing the probe-cell gap where
		*  the walk read seats the data did not name). The lanes spell
		*  deriveWindowFamily's own derivation as data (minCalls →
		*  t4_chain, guideKeys → t4r, the trailing lane is the
		*  fallthrough); deadKeys would name keys a lane's renderer could
		*  not honor (empty for h3 since the 2026-11-15 retirement — the
		*  post chain mounts on every arm). `guideKeys` reads the doc level (the keyframe pin
		*  channel, the last_frame string, the ref surface, the doc-level
		*  guide aliases — presence, never count: a non-empty-after-trim
		*  string or a non-empty array), `callGuideKeys` reads inside each
		*  calls row (the per-call guide fields the derivation's hasGuide
		*  arm names). The evaluator's presence grammar mirrors
		*  normalizeDeclaredRefs's counting law closely enough that the
		*  probe arm pins the agreement on the blank/empty edges (a
		*  whitespace ref_images is ZERO refs on both spellings). */
		const FAMILY_LAW = {
			lanes: [
				{
					lane: "t4_chain",
					minCalls: 2
				},
				{
					lane: "t4r",
					guideKeys: [
						"keyframes",
						"last_frame",
						"ref_images",
						"ref_videos",
						"ref_audios",
						"image",
						"image_name",
						"ref_image"
					],
					callGuideKeys: [
						"image",
						"ref_images",
						"ref_image",
						"image_name",
						"last_frame"
					]
				},
				{ lane: "t4_open" }
			],
			deadKeys: {}
		};
		/** THE FAMILY-RESEAT MATH — DEAD SPINE, one spelling (the one-seat
		*  migration, 2026-11-12): the settlement math lives in
		*  @melite/contracts familyLane.ts (reseatDeadKeys), driven by the
		*  FAMILY_LAW data above. Every caller — the registry's reseat
		*  seat, the studio's pick settlement — rides that spelling. This
		*  module keeps only the family's own face: deriveWindowFamily
		*  (the typed derivation over the same data). */
		/** (2026-11-06, the family-reseat cure) the doc-level window family
		*  derivation, ONE spelling for every door that needs the family
		*  BEFORE the walk refuses: the walk derives the composed doc's
		*  family; the studio rail gates the second-pass group on the t4r
		*  lane; the reseat heal unstated post keys a family edit stranded
		*  (the live brick: a film legally stamped sr_switch lost its
		*  second call, derived t4r, and EVERY compose refused). Reads
		*  exactly the seats the walk reads — the guide-key union, the pin
		*  channel, the declared input surface (a private spelling elsewhere
		*  is the run-899a8448 disease: one seat missed, the family lies).
		*  @param raw the doc-shaped record (calls/keyframes/ref surface)
		*  @returns the derived window family */
		function deriveWindowFamily(raw) {
			return deriveFamilyLane$1(FAMILY_LAW, raw);
		}
		/** The nearest legal 22+17k length (round to the rung, clamp into
		*  [22,362]) — the "nearest legal" value refusal voices quote.
		* @param length the requested length in frames
		* @returns the nearest grid-legal length */
		function gridSnap(length) {
			const k = Math.round((length - 22) / 17);
			return Math.min(362, Math.max(22, 22 + 17 * k));
		}
		/** THE GRID PREDICATE, one owner: a length the engine can render is
		*  22+17k inside [22,362]. Every refusal door asks this question, so
		*  knob pins, single windows, cut windows, and carried windows cannot
		*  drift into different laws.
		* @param length the candidate length in frames
		* @returns true when length is 22+17k inside [22,362] */
		function isGridLength(length) {
			return Number.isInteger(length) && length >= 22 && length <= 362 && (length - 22) % 17 === 0;
		}
		/** The grid admission gate: a non-number or off-grid length refuses
		*  naming the nearest legal value; a legal length passes verbatim.
		* @param length the value under admission (a number is required)
		* @param where the refusal's voice (the calling door's name)
		* @returns the length, verbatim */
		function assertGridLength(length, where) {
			if (typeof length !== "number" || !isGridLength(length)) {
				const nearest = typeof length === "number" && Number.isFinite(length) ? gridSnap(Math.min(362, Math.max(22, Math.round(length)))) : 124;
				throw new Error(`${where}: length ${String(length)}f is off-grid — the engine renders 22+17k frames in [22,362] (nearest legal: ${nearest}f); the doc-proven geometry is 0→124→243→362`);
			}
			return length;
		}
		/** THE GRID'S TWO VIEWS (encoded 2026-11-10 from the lane burn —
		*  never re-derive this from a refusal string again). The window
		*  grid is ONE law seen from two doors:
		*  - AUTHORED SPAN (the calls rows, this module's law): a first or
		*    cut window authors 22+17k frames (56, 73, 90 … in [22,362]);
		*    a carried window authors 17k frames (17, 34, 51 …) because its
		*    22f seam is the generation head, not the span.
		*  - GENERATED LENGTH (the engine's own gate): the frames a carried
		*    window RENDERS are span + 22, and 17k + 22 ≡ 5 (mod 17) —
		*    which is why the engine's refusal reads "length % 17 == 5" and
		*    names a span five off the authored one. The refusal prints the
		*    GENERATED length; the calls row carries the AUTHORED span.
		*  A calculator in front of this law authored 141f as [0,90)+[90,141)
		*  (a 51f carried span the chain refused as generated 73) and a doc
		*  nearly ossified a "two grids" theory from one error string. There
		*  are not two grids. There is one grid and two views; this comment
		*  is the map. */
		/** Is this window's seam a carried join? Index-aware — index 0 is
		*  always a first window (no carry), and a 'cut' seam never
		*  carries.
		* @param index the window's position in the calls array (0-based)
		* @param call the window's own row (its transition seat)
		* @returns true when the seam rides the carry join */
		function isCarriedShape(index, call) {
			return index > 0 && transitionOverlap(call.transition) > 0;
		}
		/** Is this authored LENGTH legal for the window's shape? A carried
		*  window rides the 17k step (content + 22f carry head ≤ 362); a
		*  first/cut window rides the 22+17k grid.
		* @param length the authored length in frames
		* @param carried true when the window is a carried join
		* @returns true when the shape's own grid admits the length */
		function isLegalCallLength(length, carried) {
			if (carried) return Number.isInteger(length) && length >= 17 && length + 22 <= 362 && length % 17 === 0;
			return isGridLength(length);
		}
		/** The splice frame for a split where BOTH halves must be legal —
		*  the gesture's frame when it already qualifies, else the nearest
		*  one that does. NULL when no interior frame qualifies (the §0.5
		*  fence): a window at its shape's floor has no legal split at all
		*  — the caller refuses loud, never repairs.
		* @param start the containing window's first frame
		* @param end the containing window's end frame
		* @param leftCarried whether the left half keeps the carried shape
		* @param rightCarried whether the right half takes the carried shape
		* @param gesture the frame the split was asked at
		* @returns the legal frame nearest the gesture, or null */
		function snapSplitFrame(start, end, leftCarried, rightCarried, gesture) {
			let best = null;
			let bestDistance = Number.POSITIVE_INFINITY;
			for (let frame = start + 1; frame < end; frame++) {
				if (!isLegalCallLength(frame - start, leftCarried)) continue;
				if (!isLegalCallLength(end - frame, rightCarried)) continue;
				const distance = Math.abs(frame - gesture);
				if (distance < bestDistance) {
					bestDistance = distance;
					best = frame;
				}
			}
			return best;
		}
		/** The seam toggle's re-frame: the 22-frame carry moves from the
		*  generation head to (or from) the authored span. A first window
		*  has no carry either way, so its toggle never moves frames.
		* @param call the window row the toggle re-frames
		* @param index the window's position in the calls array (0-based)
		* @param next the seam state after the toggle
		* @returns the window's re-framed end frame */
		function reflowSeamSpan(call, index, next) {
			const wasCarried = isCarriedShape(index, call);
			const willCarried = isCarriedShape(index, { transition: next });
			if (wasCarried === willCarried) return call.end_frame;
			const length = call.end_frame - call.start_frame;
			return call.start_frame + (willCarried ? length - 22 : length + 22);
		}
		/** Split the doc's calls at a gesture frame with a selected carry —
		*  §0.5's split, verbatim: the gesture frame snaps to the authoring
		*  lattice, one window becomes its own two halves (the row carries
		*  whole into both; the seam the split births states CUT), everything
		*  downstream rebases, and a selected carry mode re-frames the NEW
		*  seam. A gesture with no legal split frame REFUSES (null): the doc
		*  keeps its identity. Generic over the row: the rest of the call
		*  (text, refs, knobs, anchors) carries whole by construction.
		* @param calls the doc's own windows (the calls rows)
		* @param gestureFrame the frame the split is asked at (doc space)
		* @param carry the seam state the NEW split births after the stock
		*  cut ("cut" keeps the split's own default seam)
		* @returns the next calls array, or null when no legal split exists. */
		function splitCallsAt(calls, gestureFrame, carry) {
			if (calls.length === 0) return null;
			const i = calls.findIndex((c) => gestureFrame > c.start_frame && gestureFrame < c.end_frame);
			if (i < 0) {
				const target = calls.find((c) => gestureFrame === c.start_frame) ?? calls[calls.length - 1];
				return splitCallsAt(calls, Math.round((target.start_frame + target.end_frame) / 2), carry);
			}
			const cur = calls[i];
			const split = snapSplitFrame(cur.start_frame, cur.end_frame, isCarriedShape(i, cur), true, gestureFrame);
			if (split === null) return null;
			const rightEnd = reflowSeamSpan({
				...cur,
				start_frame: split,
				transition: "extend"
			}, i + 1, "cut");
			const next = [...calls];
			next[i] = {
				...cur,
				end_frame: split
			};
			next.splice(i + 1, 0, {
				...cur,
				start_frame: split,
				end_frame: rightEnd,
				transition: "cut"
			});
			const delta = rightEnd - cur.end_frame;
			for (let j = i + 2; j < next.length; j++) next[j] = {
				...next[j],
				start_frame: next[j].start_frame + delta,
				end_frame: next[j].end_frame + delta
			};
			if (carry !== "cut") {
				const seam = { ...next[i + 1] };
				const end = reflowSeamSpan(seam, i + 1, carry);
				next[i + 1] = {
					...seam,
					transition: carry,
					end_frame: end
				};
				const rebase = end - rightEnd;
				for (let j = i + 2; j < next.length; j++) next[j] = {
					...next[j],
					start_frame: next[j].start_frame + rebase,
					end_frame: next[j].end_frame + rebase
				};
			}
			return next;
		}
		/** The largest 22+17k grid length ≤ x (floored at 22, capped 362). */
		const gridFloorFrames = (x) => Math.min(362, 22 + 17 * Math.floor((x - 22) / 17));
		/** The smallest 22+17k grid length ≥ x (capped at 362); null when x
		*  exceeds the grid — that window count cannot carry the total. */
		const gridCeilFrames = (x) => {
			const k = Math.ceil((x - 22) / 17);
			const length = Math.max(22, 22 + 17 * k);
			return length > 362 ? null : length;
		};
		/** THE COMPOSITION SOLVER (pure; the door's whole law beyond one
		*  window): across every legal window count, the grid lengths on
		*  both sides of the exact requirement — the smallest that delivers
		*  ≥ stated (ceil) and the largest that delivers ≤ stated (floor) —
		*  looking for an EXACT delivery; else a loud refusal naming the
		*  neighboring compositions (max under, min over).
		*
		*  It lives HERE, on the client-safe contract face, because TWO
		*  consumers ask the same question: the extend renderer (what to
		*  compose) and the studio's commission rail (what to DRAW — the
		*  multiwindow unification audit's §9: the operator could not see
		*  the N windows an agent had strung together).
		* @param totalFrames the stated extension, frames at the film clock
		* @param where the refusal's voice ('h3-timeline extend')
		* @param overlap the per-seam context overlap (the policy's 39)
		* @returns the exact composition */
		function solveWindowComposition(totalFrames, where, overlap = 39) {
			let bestUnder = null;
			let bestOver = null;
			for (let windows = 1; windows <= 32; windows++) {
				const exact = (totalFrames + (windows - 1) * overlap) / windows;
				for (const windowFrames of [gridFloorFrames(exact), gridCeilFrames(exact)]) {
					if (windowFrames === null) continue;
					const delivered = windows * windowFrames - (windows - 1) * overlap;
					if (delivered === totalFrames) return {
						windows,
						windowFrames,
						deliveredFrames: delivered
					};
					const composition = {
						windows,
						windowFrames,
						deliveredFrames: delivered
					};
					if (delivered < totalFrames) {
						if (bestUnder === null || delivered > bestUnder.deliveredFrames) bestUnder = composition;
					} else if (bestOver === null || delivered < bestOver.deliveredFrames) bestOver = composition;
				}
			}
			const neighbor = (c) => c === null ? "" : ` nearest: ${c.windows} windows of ${c.windowFrames}f deliver ${c.deliveredFrames}f (${(c.deliveredFrames / 24).toFixed(3)}s);`;
			throw new Error(`${where}: stated ${totalFrames}f composes nowhere exactly — N uniform 22+17k windows under the ${overlap}f context overlap compose exactly nowhere;${neighbor(bestUnder)}${neighbor(bestOver)} re-state extend_seconds as a composition's delivered seconds (D frames round-trips D/24 exactly; a single window keeps the 22+17k grid door)`);
		}
		/** The frames a window contributes to the delivered film: a first or
		*  cut window contributes its span verbatim; a carried window nets
		*  out the SEAM_OVERLAP_FRAMES it shares with the previous window.
		* @param call the window row
		* @param index the window's position in the calls array (0-based)
		* @returns the delivered frame count (never negative) */
		function deliveredFrames(call, index) {
			const span = call.end_frame - call.start_frame;
			if (index === 0 || call.transition === "cut") return span;
			return Math.max(0, span - 22);
		}
		/** Split a comma-separated reference string into entries, trimming
		*  separators and surrounding spaces; a data: URI's mime comma does
		*  not split its entry.
		* @param value the wire spelling (undefined = no refs)
		* @returns the entries, in order, without empties */
		function splitRefList(value) {
			if (!value) return [];
			const out = [];
			let i = 0;
			while (i < value.length) {
				while (i < value.length && (value[i] === "," || value[i] === " " || value[i] === "	")) i++;
				if (i >= value.length) break;
				const start = i;
				const isData = value.startsWith("data:", i);
				let mimeComma = false;
				while (i < value.length) {
					if (value[i] === ",") {
						if (isData && !mimeComma) {
							mimeComma = true;
							i++;
							continue;
						}
						break;
					}
					i++;
				}
				let end = i;
				while (end > start && (value[end - 1] === " " || value[end - 1] === "	")) end--;
				out.push(value.slice(start, end));
			}
			return out;
		}
		/** A declared ref seat's entries, either wire spelling: an array
		*  passes its non-empty strings; a comma string rides splitRefList;
		*  any other value is zero refs.
		* @param value the ref seat's raw value
		* @returns the reference entries, in order */
		function normalizeDeclaredRefs(value) {
			if (Array.isArray(value)) return value.filter((entry) => typeof entry === "string" && entry.trim() !== "");
			if (typeof value === "string") return splitRefList(value);
			return [];
		}
		/** The inverse wire spelling: entries join into one ", "-separated
		*  string; empty input yields undefined (no seat, never an empty string).
		* @param value an array of entries, a string, or absent
		* @returns the joined string, or undefined when nothing is stated */
		function joinRefList(value) {
			if (Array.isArray(value)) {
				const entries = value.map(String).map((entry) => entry.trim()).filter(Boolean);
				return entries.length > 0 ? entries.join(", ") : void 0;
			}
			if (typeof value === "string" && value.trim()) return value.trim();
		}
		/** A reference's media genre: the engine's video_w* naming first (its
		*  _last_frame/_prev faces are images), else the extension of the name
		*  or the URL's path (?path= decoded wins), else 'other'.
		* @param name the entry's file name
		* @param url the entry's URL, when one rides
		* @returns 'image' | 'video' | 'audio' | 'other' */
		function refGenreOf(name, url) {
			const lowerName = name.toLowerCase();
			if (/^video_w\d+_/.test(lowerName)) {
				if (lowerName.endsWith("_last_frame") || lowerName.includes("_prev")) return "image";
				return "video";
			}
			let urlFace = url?.toLowerCase() ?? "";
			const pathMatch = /(?:^|[?&])path=([^&]+)/.exec(urlFace);
			if (pathMatch !== null) try {
				urlFace = decodeURIComponent(pathMatch[1]);
			} catch {
				urlFace = pathMatch[1];
			}
			const extension = `${lowerName} ${urlFace.split("?")[0]}`.split(".").pop().split(/[^a-z0-9]/)[0];
			if ([
				"png",
				"jpg",
				"jpeg",
				"webp",
				"gif",
				"bmp",
				"avif"
			].includes(extension)) return "image";
			if ([
				"mp4",
				"webm",
				"mov",
				"mkv",
				"avi",
				"m4v"
			].includes(extension)) return "video";
			if ([
				"mp3",
				"wav",
				"flac",
				"ogg",
				"m4a",
				"aac",
				"opus"
			].includes(extension)) return "audio";
			return "other";
		}
		/** The per-call knob vocabulary in serve order — the studio renders a
		*  call's knob rows in this order; KnobKey and CALL_KNOB_KEYS derive
		*  from it. */
		const KNOB_ORDER = [
			"steps",
			"denoise",
			"sampler_name",
			"sched_name",
			"shift_video",
			"shift_audio",
			"sla_sparsity",
			"sla_block_size",
			"sla_min_seq_len",
			"sla_dense_last_steps",
			"sla_protect_audio",
			"sla_stabilize_motion",
			"sla_reference_protection",
			"sla_dense_backend",
			"sla_dense_steps",
			"sla_disable_fp16_accum",
			"sharpen_enabled",
			"sharpen_method",
			"sharpen_strength",
			"sharpen_radius",
			"sharpen_threshold",
			"sharpen_iterations",
			"interpolate_enabled",
			"interp_model",
			"interp_multiplier",
			"length"
		];
		/** The admitted per-call knob keys — KNOB_ORDER as a membership set. */
		const CALL_KNOB_KEYS = new Set(KNOB_ORDER);
		/** The master-gated nine (calls-stanza audit #3, 2026-10-16): these
		*  knobs' ONLY read seats live inside the post chain, whose only
		*  door is the DOC-level second_pass_enabled master — a switch the
		*  call plane cannot state. With the master off (the default) a
		*  per-call pin here composes to nothing, silently; the UI fold
		*  gates its rows on this set so a dead knob is never offered. */
		const SECOND_PASS_KNOBS = /* @__PURE__ */ new Set([
			"sharpen_enabled",
			"sharpen_method",
			"sharpen_strength",
			"sharpen_radius",
			"sharpen_threshold",
			"sharpen_iterations",
			"interpolate_enabled",
			"interp_model",
			"interp_multiplier"
		]);
		/** Legacy knob spellings → their current knob keys (a stored row
		*  carrying the left column reads under the right). */
		const LEGACY_KNOB_KEY = {
			sampling_steps: "steps",
			sampler: "sampler_name",
			scheduler: "sched_name",
			h3_sla_sparsity: "sla_sparsity",
			h3_sla_block_size: "sla_block_size",
			h3_sla_min_seq_len: "sla_min_seq_len",
			h3_sla_dense_last_steps: "sla_dense_last_steps",
			h3_sla_protect_audio: "sla_protect_audio",
			h3_sla_stabilize_motion: "sla_stabilize_motion",
			h3_sla_reference_protection: "sla_reference_protection",
			h3_sla_dense_backend: "sla_dense_backend",
			h3_sla_dense_steps: "sla_dense_steps",
			h3_sla_disable_fp16_accum: "sla_disable_fp16_accum",
			interpolate_model: "interp_model",
			interpolate_multiplier: "interp_multiplier"
		};
		/** Map a legacy knob spelling to its current knob key; an unknown key
		*  passes through verbatim.
		* @param key the stored or stated knob key
		* @returns the current knob key */
		function migrateCallKnobKey(key) {
			return LEGACY_KNOB_KEY[key] ?? key;
		}
		// ../../../clsx/dist/clsx.mjs
		function r(e) {
			var t, f, n = "";
			if ("string" == typeof e || "number" == typeof e) n += e;
			else if ("object" == typeof e) if (Array.isArray(e)) {
				var o = e.length;
				for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
			} else for (f in e) e[f] && (n && (n += " "), n += f);
			return n;
		}
		function clsx() {
			for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
			return n;
		}
		// ../../web-kit/timeline/src/timeline/motionTimelineState.ts
		const MOTION_TIMELINE_TRACKS = [
			{
				uuid: "fullbody",
				name: "Full-Body",
				track_type: "keyframe",
				color: [
					219,
					148,
					86
				],
				height_scale: .5
			},
			{
				uuid: "root2d",
				name: "2D Root",
				track_type: "keyframe",
				color: [
					150,
					100,
					200
				],
				height_scale: .5
			},
			{
				uuid: "left-hand",
				name: "Left Hand",
				track_type: "keyframe",
				color: [
					100,
					200,
					150
				],
				height_scale: .5
			},
			{
				uuid: "right-hand",
				name: "Right Hand",
				track_type: "keyframe",
				color: [
					200,
					100,
					150
				],
				height_scale: .5
			},
			{
				uuid: "left-foot",
				name: "Left Foot",
				track_type: "keyframe",
				color: [
					219,
					148,
					86
				],
				height_scale: .5
			},
			{
				uuid: "right-foot",
				name: "Right Foot",
				track_type: "keyframe",
				color: [
					150,
					100,
					200
				],
				height_scale: .5
			}
		];
		// ../../web-kit/timeline/src/timeline/MotionTimelineBarLayout.ts
		/**
		* MotionTimelineBarLayout — shared geometry + formatting atoms for
		* the motion timeline bar (split from MotionTimelineBar.tsx, pure move).
		*
		* Pure values only (no hooks, no JSX): row heights, the pinned gutter
		* width, zoom bounds, rgb/clamp/fmtTimecode. The bar re-exports this
		* surface, so the public import path never moves.
		*/
		const rgb = (c) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
		const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
		/** Zoom bounds: multiplier steps + the px-per-frame ceiling. */
		const ZOOM_STEP = 1.6;
		// ../../web-kit/timeline/src/timeline/MotionTimelineBarScale.ts
		/**
		* MotionTimelineBarScale — the bar's ABSOLUTE scale model (split from
		* MotionTimelineBar.tsx, pure move): measure-once pin, zoom,
		* playhead-anchored scroll, frame<->px. Bodies below are the bar's.
		*/
		/** Ruler ticks over the content (bar line 790): seconds coverage of
		*  the frames — BOUNDED AT THE AXIS END (D-19, the v2v lane-mirror
		*  audit 2026-11-18): the lead-out stays scrollable/droppable room,
		*  but its tick labels used to run to the content width, so a short
		*  axis under heavy lead-out read as a longer film — the ruler
		*  impersonated duration the film does not have. */
		function buildTicks(contentW, effPpf, totalFrames, fps) {
			const viewSec = totalFrames / Math.max(1, fps);
			const contentSec = contentW / Math.max(1, effPpf) / Math.max(1, fps);
			const fullSec = Math.min(contentSec, viewSec);
			const stepSec = viewSec <= 4 ? .5 : Math.max(1, Math.ceil(viewSec / 16));
			const ticks = [];
			for (let s = 0; s <= fullSec + 1e-6; s += stepSec) ticks.push(Math.round(s * 10) / 10);
			return {
				ticks,
				stepSec
			};
		}
		/** The bar's zoom/scroll state + converters (bar line 400). */
		function useTimelineScale(opts) {
			const { scrollRef, frameIdx, totalFrames, fps, initialSeconds } = opts;
			const [boxW, setBoxW] = (0, react.useState)(0);
			const [ppf, setPpf] = (0, react.useState)(null);
			const [basePpf, setBasePpf] = (0, react.useState)(null);
			const [dragScale, setDragScale] = (0, react.useState)(null);
			const anchorRef = (0, react.useRef)(null);
			const measure = () => {
				const el = scrollRef.current;
				if (el && el.getBoundingClientRect().width > 0) setBoxW(el.getBoundingClientRect().width);
			};
			(0, react.useEffect)(() => {
				measure();
				let ro = null;
				if (typeof ResizeObserver !== "undefined" && scrollRef.current) {
					ro = new ResizeObserver(() => measure());
					ro.observe(scrollRef.current);
				}
				window.addEventListener("resize", measure);
				return () => {
					ro?.disconnect();
					window.removeEventListener("resize", measure);
				};
			}, []);
			const T1 = Math.max(0, Math.floor(totalFrames) - 1);
			const fitPpf = boxW > 0 && T1 > 0 ? boxW / T1 : 10;
			(0, react.useEffect)(() => {
				if (boxW > 0 && T1 > 0 && ppf == null) {
					let mount = Math.max(1, fitPpf);
					if (initialSeconds != null && initialSeconds > 0 && fps > 0) mount = Math.max(1, boxW / (initialSeconds * fps));
					setPpf(mount);
					setBasePpf(mount);
				}
			}, [boxW, T1]);
			const effPpf = dragScale ?? ppf ?? Math.max(1, fitPpf);
			const LEAD_OUT = Math.max(240, boxW * .35);
			const contentW = Math.max(boxW, T1 * effPpf + LEAD_OUT);
			const frameToPx = (f) => f * effPpf;
			const zoom = (factor) => {
				const el = scrollRef.current;
				if (el) anchorRef.current = {
					frame: frameIdx,
					off: frameToPx(frameIdx) - el.scrollLeft
				};
				const next = (ppf ?? Math.max(1, fitPpf)) * factor;
				if (next <= fitPpf * 1.0001) {
					setPpf(Math.max(1, fitPpf));
					setBasePpf(Math.max(1, fitPpf));
				} else setPpf(Math.min(40, next));
			};
			(0, react.useLayoutEffect)(() => {
				const el = scrollRef.current;
				const a = anchorRef.current;
				if (el && a) el.scrollLeft = Math.max(0, a.frame * effPpf - a.off);
				anchorRef.current = null;
			}, [effPpf]);
			const frameAt = (clientX) => {
				const el = scrollRef.current;
				if (!el) return null;
				const r = el.getBoundingClientRect();
				if (r.width <= 0 && boxW <= 0) return null;
				const x = clientX - r.left + el.scrollLeft;
				return Math.round(x / effPpf);
			};
			const xToFrame = (clientX) => {
				const f = frameAt(clientX);
				return f == null ? null : clamp(f, 0, T1);
			};
			const keepTailVisible = (endFrame) => {
				const el = scrollRef.current;
				if (!el) return;
				const r = el.getBoundingClientRect();
				if (r.width <= 0) return;
				const rightPx = endFrame * effPpf;
				if (rightPx > el.scrollLeft + r.width - 24) {
					const max = Math.max(0, el.scrollWidth - r.width);
					el.scrollLeft = Math.min(max, rightPx - r.width + 24);
				}
			};
			return {
				boxW,
				ppf,
				setPpf,
				basePpf,
				setBasePpf,
				dragScale,
				setDragScale,
				anchorRef,
				T1,
				fitPpf,
				effPpf,
				contentW,
				frameToPx,
				frameAt,
				xToFrame,
				zoom,
				keepTailVisible
			};
		}
		// ../../web-kit/timeline/src/timeline/MotionTimelineBarDrag.ts
		/**
		* MotionTimelineBarDrag — the bar's one global pointer session (split
		* from MotionTimelineBar.tsx, pure move): scrub + clip drag/resize +
		* keyframe drag, the pose-studio pattern (window listeners + live-ref
		* drag state). Bodies below are the bar's.
		*/
		/** The bar's pointer-session state + gesture entry points (bar line 369). */
		function useTimelineDragSession(opts) {
			const { T1, effPpf, ppf, dragScale, setPpf, setBasePpf, setDragScale, prompts, audioLayers, packed, xToFrame, keepTailVisible, onFrameChange, onScrubStart, onScrubEnd, onSelect, onKeyframeMove, onPromptMove, onPromptResize, onExtend, onAudioClipMove } = opts;
			const [dragId, setDragId] = (0, react.useState)(null);
			const dragRef = (0, react.useRef)(null);
			const suppressClickRef = (0, react.useRef)(false);
			const lastPromptRef = (0, react.useRef)(null);
			lastPromptRef.current = prompts.length ? prompts.reduce((a, b) => b.end_frame > a.end_frame ? b : a).uuid : null;
			const firstPromptRef = (0, react.useRef)(null);
			firstPromptRef.current = prompts.length ? prompts.reduce((a, b) => b.start_frame < a.start_frame ? b : a).uuid : null;
			const promptsRef = (0, react.useRef)(prompts);
			promptsRef.current = prompts;
			const startDrag = (e, d) => {
				if (e.button !== 0) return;
				e.stopPropagation();
				e.preventDefault();
				dragRef.current = {
					...d,
					t1AtStart: T1
				};
				setDragScale(effPpf);
				setDragId(d.id);
			};
			(0, react.useEffect)(() => {
				const endDrag = () => {
					const d = dragRef.current;
					dragRef.current = null;
					setDragId(null);
					setDragScale(null);
					if (d?.moved) suppressClickRef.current = true;
					const grewDoc = d ? T1 > (d.t1AtStart ?? T1) : false;
					if (d && grewDoc && ppf == null && dragScale != null) {
						setPpf(dragScale);
						setBasePpf(dragScale);
					}
					if (d && d.kind === "scrub") onScrubEnd?.();
					if (d && d.kind === "kf" && !d.moved) onFrameChange(d.frame);
					if (d && (d.kind === "prompt-move" || d.kind === "prompt-l" || d.kind === "prompt-r") && !d.moved) onSelect?.(d.id);
					if (d && d.kind === "audio-clip" && !d.moved) suppressClickRef.current = true;
				};
				const onMove = (e) => {
					const d = dragRef.current;
					if (!d) return;
					if (e.pointerType === "mouse" && e.buttons === 0) {
						endDrag();
						return;
					}
					if (d.kind === "scrub") {
						if (Math.abs(e.clientX - d.startX) > 2) d.moved = true;
						const f = xToFrame(e.clientX);
						if (f != null) onFrameChange(f);
						return;
					}
					const dxF = (e.clientX - d.startX) / effPpf;
					if (Math.abs(e.clientX - d.startX) > 5) d.moved = true;
					if (d.kind === "kf") onKeyframeMove(d.id, clamp(Math.round(d.frame + dxF), 0, T1));
					else if (d.kind === "audio-clip") {
						const others = ((audioLayers?.find((x) => x.id === d.layerId))?.clips ?? []).filter((c) => c.id !== d.id);
						const prevEnd = others.filter((c) => c.start_frame < d.startF).reduce((m, c) => Math.max(m ?? 0, c.start_frame + c.dur_frames), null);
						const nextStart = others.filter((c) => c.start_frame > d.startF).reduce((m, c) => Math.min(m ?? T1, c.start_frame), null);
						let ns = clamp(Math.round(d.startF + dxF), 0, Math.max(0, T1 - d.durF));
						if (prevEnd != null) ns = Math.max(ns, prevEnd + 1);
						if (nextStart != null) ns = Math.min(ns, Math.max(0, nextStart - 1 - d.durF));
						onAudioClipMove?.(d.layerId, d.id, ns);
					} else {
						const neighborsOf = (id) => {
							const sorted = [...promptsRef.current].sort((a, b) => a.start_frame - b.start_frame);
							const i = sorted.findIndex((p) => p.uuid === id);
							if (i === -1) return {
								prevEnd: null,
								prevStart: null,
								nextStart: null,
								nextEnd: null
							};
							return {
								prevEnd: i > 0 ? sorted[i - 1].end_frame : null,
								prevStart: i > 0 ? sorted[i - 1].start_frame : null,
								nextStart: i < sorted.length - 1 ? sorted[i + 1].start_frame : null,
								nextEnd: i < sorted.length - 1 ? sorted[i + 1].end_frame : null
							};
						};
						if (d.kind === "prompt-move") {
							const live = promptsRef.current.find((x) => x.uuid === d.id);
							const endF = live?.end_frame ?? d.endF;
							const startF = live?.start_frame ?? d.startF;
							const dur = Math.max(1, endF - startF);
							const { prevEnd, prevStart, nextStart, nextEnd } = neighborsOf(d.id);
							let ns = Math.max(0, Math.round(d.startF + dxF));
							if (prevEnd != null) ns = Math.max(ns, packed ? (prevStart ?? 0) + 1 : prevEnd + 1);
							const ne = ns + dur;
							if (ne > T1 && d.id === lastPromptRef.current) {
								onExtend(ne + 1);
								onPromptMove(d.id, ns, ne);
								keepTailVisible(ne);
							} else {
								const maxNs = Math.max(0, T1 - dur);
								let c = clamp(ns, 0, maxNs);
								if (nextStart != null) c = Math.min(c, Math.max(0, packed ? (nextEnd ?? T1) - 1 - dur : nextStart - 1 - dur));
								onPromptMove(d.id, c, c + dur);
							}
						} else if (d.kind === "prompt-l") {
							const endF = promptsRef.current.find((x) => x.uuid === d.id)?.end_frame ?? d.endF;
							const { prevEnd, prevStart } = neighborsOf(d.id);
							let ns = clamp(Math.round(d.startF + dxF), 0, endF - 1);
							if (prevEnd != null) ns = Math.max(ns, packed ? (prevStart ?? 0) + 1 : prevEnd + 1);
							onPromptResize(d.id, ns, endF);
						} else {
							const startF = promptsRef.current.find((x) => x.uuid === d.id)?.start_frame ?? d.startF;
							const { nextStart, nextEnd } = neighborsOf(d.id);
							let ne = Math.round(d.endF + dxF);
							if (ne > T1 && d.id === lastPromptRef.current) onExtend(ne + 1);
							else {
								ne = clamp(ne, startF + 1, T1);
								if (nextStart != null) ne = Math.min(ne, Math.max(startF + 1, packed ? (nextEnd ?? T1) - 1 : nextStart - 1));
							}
							onPromptResize(d.id, startF, ne);
							if (d.id === lastPromptRef.current) keepTailVisible(ne);
						}
					}
				};
				window.addEventListener("pointermove", onMove);
				window.addEventListener("pointerup", endDrag);
				window.addEventListener("pointercancel", endDrag);
				return () => {
					window.removeEventListener("pointermove", onMove);
					window.removeEventListener("pointerup", endDrag);
					window.removeEventListener("pointercancel", endDrag);
				};
			}, [
				T1,
				effPpf,
				onFrameChange,
				onKeyframeMove,
				onPromptMove,
				onPromptResize,
				onExtend
			]);
			const grabPlayhead = (e) => {
				if (e.button !== 0) return;
				e.preventDefault();
				dragRef.current = {
					kind: "scrub",
					startX: e.clientX,
					moved: false
				};
				onScrubStart?.();
			};
			return {
				dragId,
				dragRef,
				suppressClickRef,
				lastPromptRef,
				firstPromptRef,
				promptsRef,
				startDrag,
				grabPlayhead
			};
		}
		// ../../web-kit/timeline/src/timeline/icons.tsx
		function base(name, className) {
			return {
				xmlns: "http://www.w3.org/2000/svg",
				width: 24,
				height: 24,
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: 2,
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": true,
				className: [
					"lucide",
					`lucide-${name}`,
					className
				].filter(Boolean).join(" ")
			};
		}
		function ListMusic({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				...base("list-music", className),
				...rest,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M16 5H3" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M11 12H3" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M11 19H3" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M21 16V5" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "18",
						cy: "16",
						r: "3"
					})
				]
			});
		}
		function Music({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				...base("music", className),
				...rest,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M9 18V5l12-2v13" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "6",
						cy: "18",
						r: "3"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "18",
						cy: "16",
						r: "3"
					})
				]
			});
		}
		function ZoomIn({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				...base("zoom-in", className),
				...rest,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "11",
						cy: "11",
						r: "8"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "21",
						x2: "16.65",
						y1: "21",
						y2: "16.65"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "11",
						x2: "11",
						y1: "8",
						y2: "14"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "8",
						x2: "14",
						y1: "11",
						y2: "11"
					})
				]
			});
		}
		function Mic({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				...base("mic", className),
				...rest,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M19 10v2a7 7 0 0 1-14 0v-2" }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "12",
						x2: "12",
						y1: "19",
						y2: "22"
					})
				]
			});
		}
		function Zap({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				...base("zap", className),
				...rest,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" })
			});
		}
		function ZoomOut({ className, ...rest }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				...base("zoom-out", className),
				...rest,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: "11",
						cy: "11",
						r: "8"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "21",
						x2: "16.65",
						y1: "21",
						y2: "16.65"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("line", {
						x1: "8",
						x2: "14",
						y1: "11",
						y2: "11"
					})
				]
			});
		}
		// \0dsh-css:packages/web-kit/timeline/src/timeline/timeline.module.css.mjs
		const css = ".t2WLSa_root{user-select:none;display:flex}.t2WLSa_gutter{border-right:1px solid var(--dsw-alias-border-l2);flex-direction:column;flex:none;display:flex}.t2WLSa_zoomRow{border-bottom:1px solid var(--dsw-alias-border-l2);justify-content:center;align-items:center;gap:2px;display:flex}.t2WLSa_zoomBtn{width:20px;height:20px;color:var(--dsw-alias-label-secondary);font-size:inherit;cursor:pointer;background:0 0;border:none;border-radius:4px;justify-content:center;align-items:center;padding:0;line-height:1;display:inline-flex}.t2WLSa_zoomBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-brand-primary)}.t2WLSa_zoomBtn svg{width:14px;height:14px}.t2WLSa_zoomPct{min-width:32px;height:auto;color:var(--dsw-alias-label-secondary);text-align:center;font-variant-numeric:tabular-nums;cursor:pointer;background:0 0;border:none;border-radius:4px;padding:0 2px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px}.t2WLSa_zoomPct:hover{color:var(--dsw-alias-brand-primary)}.t2WLSa_laneHeadShell{border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);align-items:center;gap:6px;padding:0 8px;display:flex}.t2WLSa_laneHeadShell:last-child{border-bottom:0}.t2WLSa_laneHeadShell>svg{width:14px;height:14px;color:var(--dsw-alias-brand-primary);flex:none}.t2WLSa_laneHeadShell[data-lane-head=audio]>svg{width:12px;height:12px;color:var(--dsw-alias-state-business-primary)}.t2WLSa_gutterLabel{text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:500;overflow:hidden}.t2WLSa_detachBtn{width:16px;height:16px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:4px;flex:none;justify-content:center;align-items:center;margin-left:auto;padding:0;display:inline-flex}.t2WLSa_detachBtn:hover{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary)}.t2WLSa_detachBtn svg{width:10px;height:10px}.t2WLSa_uploadBtn{width:16px;height:16px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:0 0;border:none;border-radius:4px;flex:none;justify-content:center;align-items:center;padding:0;display:inline-flex}.t2WLSa_uploadBtn:hover{background:color-mix(in srgb, var(--dsw-alias-label-tertiary) 14%, transparent);color:var(--dsw-alias-label-primary)}.t2WLSa_uploadBtn svg{width:10px;height:10px}.t2WLSa_laneDot{border-radius:9999px;flex:none;width:6px;height:6px}.t2WLSa_contentWrap{flex:1;min-width:0;position:relative}.t2WLSa_scroller{scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l3) transparent;height:100%;overflow:auto hidden}.t2WLSa_scroller::-webkit-scrollbar{height:8px}.t2WLSa_scroller::-webkit-scrollbar-track{background:0 0}.t2WLSa_scroller::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2);border-radius:4px}.t2WLSa_content{position:relative}.t2WLSa_plannedBand{pointer-events:none;background:repeating-linear-gradient(45deg, transparent, transparent 6px, color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent) 6px, color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent) 8px);border-left:1px dashed var(--dsw-alias-border-l2);position:absolute;top:0;bottom:0}.t2WLSa_ruler{border-bottom:1px solid var(--dsw-alias-border-l2);position:relative}.t2WLSa_tick{position:absolute;top:0;bottom:0}.t2WLSa_tickLine{background:var(--dsw-alias-border-l2);width:1px;height:100%}.t2WLSa_tickLabel{color:var(--dsw-alias-label-tertiary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;line-height:1;position:absolute;top:2px;left:4px}.t2WLSa_timecode{z-index:10;font-variant-numeric:tabular-nums;height:100%;color:var(--dsw-alias-brand-primary);align-items:center;padding-left:6px;padding-right:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;line-height:1;display:flex;position:sticky;left:0}.t2WLSa_promptsLane{border-bottom:1px solid var(--dsw-alias-border-l1);position:relative}.t2WLSa_canAdd{cursor:copy}.t2WLSa_emptyCenter{justify-content:center;align-items:center;display:flex;position:absolute;inset:0}.t2WLSa_emptyHint{color:var(--dsw-alias-label-tertiary);font-size:10px}.t2WLSa_promptClip{touch-action:none;cursor:grab;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;position:absolute;top:4px;bottom:4px;overflow:hidden}.t2WLSa_promptClip:hover{border-color:var(--dsw-alias-border-l4)}.t2WLSa_clipSelected{z-index:30;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent);border-width:0}.t2WLSa_clipSelected:hover{border-color:var(--dsw-alias-brand-primary)}.t2WLSa_clipMoving{z-index:30;cursor:grabbing;border:1px solid var(--dsw-alias-brand-primary);box-shadow:0 20px 25px -5px color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent), 0 8px 10px -6px color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent), 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 70%, transparent)}.t2WLSa_edgeL{z-index:30;touch-action:none;cursor:ew-resize;justify-content:center;align-items:center;width:12px;display:flex;position:absolute;top:0;bottom:0;left:0}.t2WLSa_edgeL:hover{background:var(--dsw-alias-interactive-bg-hover)}.t2WLSa_edgeDead{cursor:default;opacity:.35}.t2WLSa_edgeDead:hover{background:0 0}.t2WLSa_gripPill{background:color-mix(in srgb, var(--dsw-alias-label-primary) 25%, transparent);border-radius:9999px;width:3px;height:20px}.t2WLSa_promptClip:hover .t2WLSa_gripPill{background:color-mix(in srgb, var(--dsw-alias-label-primary) 60%, transparent)}.t2WLSa_seamChip{z-index:40;border:1px solid var(--dsw-alias-line-2);background:var(--dsw-alias-bg-layer-1);min-width:14px;height:14px;color:var(--dsw-alias-label-primary);cursor:pointer;border-radius:9999px;justify-content:center;align-items:center;padding:0 3px;font-size:9px;line-height:1;display:inline-flex;position:absolute;top:0;left:0;transform:translate(-50%,-50%)}.t2WLSa_seamChip:hover{filter:brightness(1.25)}.t2WLSa_seamChipCarried{box-shadow:0 0 4px}.t2WLSa_seamChipCut{opacity:.8;border-style:dashed}.t2WLSa_seamDot{z-index:35;border-radius:9999px;width:8px;height:8px;position:absolute;top:0;left:0;transform:translate(-50%,-50%)}.t2WLSa_edgeR{z-index:30;touch-action:none;cursor:ew-resize;justify-content:center;align-items:center;width:12px;display:flex;position:absolute;top:16px;bottom:0;right:0}.t2WLSa_edgeR:hover{background:var(--dsw-alias-interactive-bg-hover)}.t2WLSa_edgeWide{width:16px}.t2WLSa_gripPillR{background:color-mix(in srgb, var(--dsw-alias-label-primary) 25%, transparent);border-radius:9999px;width:3px;height:20px}.t2WLSa_gripPillBright{background:color-mix(in srgb, var(--dsw-alias-label-primary) 45%, transparent)}.t2WLSa_promptClip:hover .t2WLSa_gripPillR{background:color-mix(in srgb, var(--dsw-alias-label-primary) 60%, transparent)}.t2WLSa_promptClip:hover .t2WLSa_gripPillBright{background:color-mix(in srgb, var(--dsw-alias-label-primary) 80%, transparent)}.t2WLSa_clipEditor{background:color-mix(in srgb, var(--dsw-alias-bg-base) 60%, transparent);height:24px;box-shadow:0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 50%, transparent);pointer-events:auto;border:none;border-radius:4px;align-items:center;padding:0 6px;display:inline-flex;position:absolute;top:50%;left:8px;right:8px;transform:translateY(-50%)}.t2WLSa_clipEditor input{width:100%;min-width:0;height:100%;color:var(--dsw-alias-label-primary);background:0 0;border:none;outline:none;flex:1;padding:0;font-size:11px;line-height:1.5}.t2WLSa_clipEditor input::placeholder{color:var(--dsw-alias-label-tertiary)}.t2WLSa_previewWrap{z-index:10;pointer-events:none;position:absolute;inset:0;overflow:hidden}.t2WLSa_previewVideo{object-fit:cover;opacity:.6;width:100%;height:100%;position:absolute;inset:0}.t2WLSa_scrim{background:linear-gradient(to top, color-mix(in srgb, var(--dsw-alias-bg-base) 85%, transparent), color-mix(in srgb, var(--dsw-alias-bg-base) 45%, transparent) 50%, color-mix(in srgb, var(--dsw-alias-bg-base) 10%, transparent));position:absolute;inset:0}.t2WLSa_clipTextCol{z-index:20;flex-direction:column;gap:2px;padding:0 12px 6px;display:flex;position:absolute;bottom:0;left:0;right:0}.t2WLSa_clipTextStack{z-index:10;pointer-events:none;flex-direction:column;justify-content:center;gap:2px;padding:0 12px;display:flex;position:absolute;inset:0}.t2WLSa_clipTitle{text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:500;overflow:hidden}.t2WLSa_clipEmpty{color:var(--dsw-alias-label-tertiary);font-style:italic}.t2WLSa_clipDur{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);font-size:10px}.t2WLSa_knobDot{z-index:20;background:var(--dsw-alias-brand-primary);width:6px;height:6px;box-shadow:0 0 6px color-mix(in srgb, var(--dsw-alias-brand-primary) 80%, transparent);pointer-events:none;border-radius:9999px;position:absolute;top:4px;right:6px}.t2WLSa_refAudioBadge{z-index:20;width:10px;height:10px;color:var(--dsw-alias-state-business-primary);pointer-events:none;position:absolute;top:12px;right:4px}.t2WLSa_refBadge{z-index:20;pointer-events:none;align-items:center;gap:1px;display:flex;position:absolute;top:22px;right:2px}.t2WLSa_refBadge svg{width:8px;height:8px;color:var(--dsw-alias-state-success-primary)}.t2WLSa_refCount{color:var(--dsw-alias-state-success-primary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:8px;line-height:1}.t2WLSa_promptDelete{z-index:40;background:var(--dsw-alias-state-error-primary);opacity:0;cursor:pointer;border:none;border-radius:9999px;justify-content:center;align-items:center;width:16px;height:16px;padding:0;display:inline-flex;position:absolute;top:4px;right:4px}.t2WLSa_promptDelete:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, var(--dsw-alias-label-primary))}.t2WLSa_promptClip:hover .t2WLSa_promptDelete{opacity:1}.t2WLSa_promptDelete svg{width:8px;height:8px;color:var(--dsw-alias-label-primary)}.t2WLSa_splitSeat{z-index:40;border:1px solid var(--dsw-alias-line-2);background:var(--dsw-alias-bg-layer-1);min-width:16px;height:14px;color:var(--dsw-alias-label-primary);opacity:0;cursor:pointer;border-radius:9999px;justify-content:center;align-items:center;padding:0 3px;font-size:9px;line-height:1;display:inline-flex;position:absolute;bottom:2px;left:50%;transform:translate(-50%)}.t2WLSa_splitSeat:hover{filter:brightness(1.25);border-color:var(--dsw-alias-label-primary)}.t2WLSa_promptClip:hover .t2WLSa_splitSeat{opacity:1}.t2WLSa_beatsLane{border-bottom:1px solid var(--dsw-alias-border-l1);position:relative}.t2WLSa_beatsAdd{cursor:crosshair}.t2WLSa_beatsEmpty{align-items:center;padding-left:12px;display:flex;position:absolute;inset:0}.t2WLSa_hintLine{color:var(--dsw-alias-label-tertiary);font-size:10px}.t2WLSa_beatClip{border:1px solid var(--dsw-alias-border-l2);cursor:pointer;border-radius:6px;position:absolute;top:4px;bottom:4px;overflow:hidden}.t2WLSa_beatClip:hover{border-color:var(--dsw-alias-border-l4)}.t2WLSa_beatSelected{z-index:30;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent)}.t2WLSa_beatSelected:hover{border-color:var(--dsw-alias-brand-primary)}.t2WLSa_beatLabel{color:var(--dsw-alias-label-secondary);pointer-events:none;align-items:center;padding:0 6px;font-size:10px;line-height:1.25;display:flex;position:absolute;inset:0}.t2WLSa_truncate{text-overflow:ellipsis;white-space:nowrap;overflow:hidden}.t2WLSa_beatEmpty{color:var(--dsw-alias-label-tertiary);font-style:italic}.t2WLSa_audioLane{border-bottom:1px solid var(--dsw-alias-border-l1);position:relative}.t2WLSa_audioClip{border:1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 40%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent);cursor:grab;touch-action:none;border-radius:2px;position:absolute;top:2px;bottom:2px;overflow:hidden}.t2WLSa_audioClip:active{cursor:grabbing}.t2WLSa_audioCard{border-radius:6px;top:3px;bottom:3px}.t2WLSa_audioCardIcon{pointer-events:none;display:flex;position:absolute;top:50%;left:5px;transform:translateY(-50%)}.t2WLSa_audioCardIcon svg{width:13px;height:13px}.t2WLSa_audioCard .t2WLSa_audioClipLabel{flex-direction:column;justify-content:center;align-items:flex-start;gap:1px;font-size:10px;display:flex;left:23px;right:4px}.t2WLSa_audioCard .t2WLSa_audioTime{margin-left:0}.t2WLSa_gainFill{background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 20%, transparent);pointer-events:none;position:absolute;bottom:0;left:0;right:0}.t2WLSa_audioClipLabel{text-overflow:ellipsis;white-space:nowrap;color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 70%, var(--dsw-alias-label-primary));pointer-events:none;align-items:center;padding:0 4px;font-size:9px;line-height:1;display:flex;position:absolute;inset:0;overflow:hidden}.t2WLSa_audioName{text-overflow:ellipsis;white-space:nowrap;font-weight:500;overflow:hidden}.t2WLSa_audioTime{font-variant-numeric:tabular-nums;color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 50%, var(--dsw-alias-label-tertiary));flex:none;margin-left:4px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}.t2WLSa_audioClipDelete{background:color-mix(in srgb, var(--dsw-alias-bg-base) 40%, transparent);width:14px;height:14px;color:var(--dsw-alias-label-tertiary);cursor:pointer;border:none;border-radius:0 0 0 4px;justify-content:center;align-items:center;padding:0;display:none;position:absolute;top:0;right:0}.t2WLSa_audioClipDelete:hover{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary)}.t2WLSa_audioClip:hover .t2WLSa_audioClipDelete{display:flex}.t2WLSa_audioClipDelete svg{width:8px;height:8px}.t2WLSa_audioSlice{border:1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 15%, transparent);border-radius:2px;position:absolute;top:2px;bottom:2px;overflow:hidden}.t2WLSa_sliceLabel{text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums;color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 70%, var(--dsw-alias-label-secondary));pointer-events:none;justify-content:center;align-items:center;padding:0 4px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:9px;display:flex;position:absolute;inset:0;overflow:hidden}.t2WLSa_audioDrop{border:1px dashed color-mix(in srgb, var(--dsw-alias-state-business-primary) 20%, transparent);pointer-events:none;border-radius:4px;justify-content:center;align-items:center;display:flex;position:absolute;inset:2px 4px}.t2WLSa_dropHint{text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);padding:0 8px;font-size:9px;overflow:hidden}.t2WLSa_kfLane{border-bottom:1px solid var(--dsw-alias-border-l1);position:relative}.t2WLSa_kfLane:last-child{border-bottom:0}.t2WLSa_kfLane[data-kf-cards=true]{background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 3%, transparent)}.t2WLSa_kfDropWell{border:1px dashed color-mix(in srgb, var(--dsw-alias-label-tertiary) 25%, transparent);pointer-events:none;border-radius:4px;justify-content:center;align-items:center;display:flex;position:absolute;inset:2px 4px}.t2WLSa_kfWrap{position:absolute;top:0;bottom:0}.t2WLSa_kfBtn{cursor:grab;background:0 0;border:none;justify-content:center;align-items:center;width:16px;height:16px;padding:0;display:flex;position:absolute;top:50%;left:0;transform:translate(-50%,-50%)}.t2WLSa_kfBtn:active{cursor:grabbing;transform:translate(-50%)}.t2WLSa_kfDiamond{width:10px;height:10px;box-shadow:0 0 0 1px var(--dsw-alias-border-l4);border:1px solid;display:block;transform:rotate(45deg)}.t2WLSa_kfMoving{transform:rotate(45deg)scale(1.25)}.t2WLSa_kfDelete{z-index:10;background:var(--dsw-alias-state-error-primary);opacity:0;cursor:pointer;border:none;border-radius:9999px;justify-content:center;align-items:center;width:14px;height:14px;padding:0;display:inline-flex;position:absolute;top:0;left:6px}.t2WLSa_kfDelete:hover{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, var(--dsw-alias-label-primary))}.t2WLSa_kfWrap:hover .t2WLSa_kfDelete{opacity:1}.t2WLSa_kfDelete svg{width:8px;height:8px;color:var(--dsw-alias-label-primary)}.t2WLSa_playhead{z-index:40;pointer-events:auto;position:absolute;top:0;bottom:0}.t2WLSa_playheadCap{border:1px solid var(--dsw-alias-border-l4);pointer-events:auto;cursor:grab;touch-action:none;border-radius:9999px;width:8px;height:8px;position:absolute;top:0;left:50%;transform:translate(-50%)}.t2WLSa_playheadCap:active{cursor:grabbing}.t2WLSa_playheadCap:before{content:\"\";border-radius:9999px;position:absolute;inset:-5px}.t2WLSa_miniBtn{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent);width:20px;height:20px;color:var(--dsw-alias-brand-primary);cursor:pointer;border-radius:6px;flex:none;justify-content:center;align-items:center;padding:0;font-size:13px;line-height:1;display:inline-flex}.t2WLSa_miniBtn:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent)}.t2WLSa_miniFitBtn{border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent);height:20px;color:var(--dsw-alias-brand-primary);cursor:pointer;border-radius:6px;flex:none;justify-content:center;align-items:center;padding:0 6px;font-size:10px;font-weight:600;display:inline-flex}.t2WLSa_miniFitBtn:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent)}.t2WLSa_scrubBar{align-items:center;gap:8px;width:100%;display:flex}.t2WLSa_scrubToggle{cursor:pointer;background:0 0;border:none;flex:none;padding:4px 2px;font-size:11px;line-height:1}.t2WLSa_scrubTrack{cursor:pointer;touch-action:none;flex:1;min-width:0;height:18px;position:relative}.t2WLSa_scrubFill{background:var(--dsw-alias-interactive-bg-active);border-radius:2px;height:4px;position:absolute;top:7px;left:0}.t2WLSa_scrubHead{background:var(--dsw-alias-label-primary);border-radius:1px;width:2px;height:10px;margin-left:-1px;position:absolute;top:4px}.t2WLSa_scrubReadout{color:var(--dsw-alias-label-secondary);white-space:nowrap;flex:none;font-size:11px}.t2WLSa_commissionHead{align-items:center;gap:6px;padding:0 8px;display:flex;overflow:hidden}.t2WLSa_commissionKind{letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;text-overflow:ellipsis;font-size:10px;font-weight:600;overflow:hidden}.t2WLSa_commissionLane{width:100%;position:relative}.t2WLSa_commissionSpan{border-left:3px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);border-radius:4px;align-items:center;gap:4px;padding:0 6px;display:flex;position:absolute;top:3px;bottom:3px;left:0;overflow:hidden}.t2WLSa_commissionWindows .t2WLSa_commissionSegment{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);border-radius:3px;flex:1 1 0;min-width:0;padding:1px 4px}.t2WLSa_commissionSpanBody{padding:0;display:block}.t2WLSa_commissionSegmentPos{border-left:2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);z-index:1;border-radius:3px;align-items:center;padding:1px 4px;display:flex;position:absolute;top:3px;bottom:3px}.t2WLSa_commissionSegmentPos[data-commission-planned=true]{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent);border-left-style:dashed}.t2WLSa_commissionSegment{color:var(--dsw-alias-label-secondary);white-space:nowrap;text-overflow:ellipsis;font-variant-numeric:tabular-nums;font-size:10px;line-height:1.5;overflow:hidden}";
		const tagId = "@melite/video-h3-timeline/timeline.module.css@8b64aceb";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@melite/video-h3-timeline";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var timeline_module_css_default = {
			"audioCard": "t2WLSa_audioCard",
			"audioCardIcon": "t2WLSa_audioCardIcon",
			"audioClip": "t2WLSa_audioClip",
			"audioClipDelete": "t2WLSa_audioClipDelete",
			"audioClipLabel": "t2WLSa_audioClipLabel",
			"audioDrop": "t2WLSa_audioDrop",
			"audioLane": "t2WLSa_audioLane",
			"audioName": "t2WLSa_audioName",
			"audioSlice": "t2WLSa_audioSlice",
			"audioTime": "t2WLSa_audioTime",
			"beatClip": "t2WLSa_beatClip",
			"beatEmpty": "t2WLSa_beatEmpty",
			"beatLabel": "t2WLSa_beatLabel",
			"beatSelected": "t2WLSa_beatSelected",
			"beatsAdd": "t2WLSa_beatsAdd",
			"beatsEmpty": "t2WLSa_beatsEmpty",
			"beatsLane": "t2WLSa_beatsLane",
			"canAdd": "t2WLSa_canAdd",
			"clipDur": "t2WLSa_clipDur",
			"clipEditor": "t2WLSa_clipEditor",
			"clipEmpty": "t2WLSa_clipEmpty",
			"clipMoving": "t2WLSa_clipMoving",
			"clipSelected": "t2WLSa_clipSelected",
			"clipTextCol": "t2WLSa_clipTextCol",
			"clipTextStack": "t2WLSa_clipTextStack",
			"clipTitle": "t2WLSa_clipTitle",
			"commissionHead": "t2WLSa_commissionHead",
			"commissionKind": "t2WLSa_commissionKind",
			"commissionLane": "t2WLSa_commissionLane",
			"commissionSegment": "t2WLSa_commissionSegment",
			"commissionSegmentPos": "t2WLSa_commissionSegmentPos",
			"commissionSpan": "t2WLSa_commissionSpan",
			"commissionSpanBody": "t2WLSa_commissionSpanBody",
			"commissionWindows": "t2WLSa_commissionWindows",
			"content": "t2WLSa_content",
			"contentWrap": "t2WLSa_contentWrap",
			"detachBtn": "t2WLSa_detachBtn",
			"dropHint": "t2WLSa_dropHint",
			"edgeDead": "t2WLSa_edgeDead",
			"edgeL": "t2WLSa_edgeL",
			"edgeR": "t2WLSa_edgeR",
			"edgeWide": "t2WLSa_edgeWide",
			"emptyCenter": "t2WLSa_emptyCenter",
			"emptyHint": "t2WLSa_emptyHint",
			"gainFill": "t2WLSa_gainFill",
			"gripPill": "t2WLSa_gripPill",
			"gripPillBright": "t2WLSa_gripPillBright",
			"gripPillR": "t2WLSa_gripPillR",
			"gutter": "t2WLSa_gutter",
			"gutterLabel": "t2WLSa_gutterLabel",
			"hintLine": "t2WLSa_hintLine",
			"kfBtn": "t2WLSa_kfBtn",
			"kfDelete": "t2WLSa_kfDelete",
			"kfDiamond": "t2WLSa_kfDiamond",
			"kfDropWell": "t2WLSa_kfDropWell",
			"kfLane": "t2WLSa_kfLane",
			"kfMoving": "t2WLSa_kfMoving",
			"kfWrap": "t2WLSa_kfWrap",
			"knobDot": "t2WLSa_knobDot",
			"laneDot": "t2WLSa_laneDot",
			"laneHeadShell": "t2WLSa_laneHeadShell",
			"miniBtn": "t2WLSa_miniBtn",
			"miniFitBtn": "t2WLSa_miniFitBtn",
			"plannedBand": "t2WLSa_plannedBand",
			"playhead": "t2WLSa_playhead",
			"playheadCap": "t2WLSa_playheadCap",
			"previewVideo": "t2WLSa_previewVideo",
			"previewWrap": "t2WLSa_previewWrap",
			"promptClip": "t2WLSa_promptClip",
			"promptDelete": "t2WLSa_promptDelete",
			"promptsLane": "t2WLSa_promptsLane",
			"refAudioBadge": "t2WLSa_refAudioBadge",
			"refBadge": "t2WLSa_refBadge",
			"refCount": "t2WLSa_refCount",
			"root": "t2WLSa_root",
			"ruler": "t2WLSa_ruler",
			"scrim": "t2WLSa_scrim",
			"scroller": "t2WLSa_scroller",
			"scrubBar": "t2WLSa_scrubBar",
			"scrubFill": "t2WLSa_scrubFill",
			"scrubHead": "t2WLSa_scrubHead",
			"scrubReadout": "t2WLSa_scrubReadout",
			"scrubToggle": "t2WLSa_scrubToggle",
			"scrubTrack": "t2WLSa_scrubTrack",
			"seamChip": "t2WLSa_seamChip",
			"seamChipCarried": "t2WLSa_seamChipCarried",
			"seamChipCut": "t2WLSa_seamChipCut",
			"seamDot": "t2WLSa_seamDot",
			"sliceLabel": "t2WLSa_sliceLabel",
			"splitSeat": "t2WLSa_splitSeat",
			"tick": "t2WLSa_tick",
			"tickLabel": "t2WLSa_tickLabel",
			"tickLine": "t2WLSa_tickLine",
			"timecode": "t2WLSa_timecode",
			"truncate": "t2WLSa_truncate",
			"uploadBtn": "t2WLSa_uploadBtn",
			"zoomBtn": "t2WLSa_zoomBtn",
			"zoomPct": "t2WLSa_zoomPct",
			"zoomRow": "t2WLSa_zoomRow"
		};
		// ../../web-kit/timeline/src/timelineCopy.ts
		/**
		* timelineCopy.ts — THE TIMELINE KIT COPY DICTIONARY (the copy-scope
		* extension, 2026-11-05). Client UI copy is locale-owned (the estate's
		* decision, the DSH verify-client-ui-i18n law): presentation code owns
		* no copy literals; it consumes them here through the typed seat. A
		* second locale plugs into this dictionary without touching a single
		* timeline component.
		*
		* THE BOUND: static user-visible FACES of the melite-authored
		* components live here (lane heads, zoom aria names, clip and keyframe
		* labels, empty/hint states, the scrub bar's transport copy).
		* Parameterized sentences whose shape is fixed but whose slots are live
		* live here as typed dict functions (the square.ts pattern) — the site
		* passes exactly the params the entry declares. Two exclusions carry
		* the estate's documented bounds: `tip=` hover help is not a census
		* seat and stays at the site (the motionCopy bound), and the vendored
		* `viser-timeline/` subtree is NVIDIA upstream kept pull-diff-clean —
		* its remaining rendered faces (the canvas seconds unit, the "(Empty)"
		* placeholder) are upstream's, argued at the copy wall's pin, never
		* this dictionary's. (F2, 2026-11-05: the zoom cluster re-homed out of
		* the vendored dir to `TimelineScrollbar.tsx`; its copy joined this
		* dictionary — `zoomFitTip`/`zoomFitLabel` beside the aria names.)
		*/
		/** The typed dictionary. Keys are stable copy ids. */
		// v8 ignore next -- exercised key-by-key by the copy wall's census arm
		const timelineCopy = {
			/** A new audio track's fallback label (F-B4, the 2026-11-05 timeline
			*  nativity audit: melite-authored copy planted outside the dict at
			*  store/timelineAudio.ts — the pin's own admitted debt seat). */
			audioTrackFallback: (n) => `Audio ${n}`,
			/** The prompts lane's gutter head (the bar's default label). */
			lanePrompts: "Prompts",
			/** The beats lane's gutter head (the bar's default label). */
			laneBeats: "Beats",
			/** A chapter marker's auto label when the caller names none. */
			markerAutoLabel: (p) => `Marker ${p.index}`,
			/** The keyframe lanes' empty hint (the bar's default). */
			laneHintDefault: "Double-click a lane to pin a pose constraint at the playhead",
			/** The prompts lane's empty hint (the bar's default). */
			emptyPromptsHint: "No prompt cards — the Add button carves one",
			/** The beats lane's empty hint (the bar's default). */
			beatsHintDefault: "double-click to add a beat — prompt segments join into the call's one prompt",
			/** The zoom-out button's accessible name. */
			zoomOutAria: "Zoom out",
			/** The zoom-in button's accessible name. */
			zoomInAria: "Zoom in",
			/** The fit-to-window button's hover title + accessible name. */
			zoomFitTip: "Fit to window (reset zoom)",
			/** The fit-to-window button's rendered glyph text. */
			zoomFitLabel: "fit",
			/** A stem-carrying layer's hover title (the bed-under-every-cut law). */
			audioBedTitle: (p) => `${p.stem} — one bed under every cut; each window hears its own slice in time`,
			/** A layer head's hover title before a stem is wired. */
			audioDropTitle: "drop an audio / music track — sliced to each window in time",
			/** The add door's accessible name for one layer. */
			addClipAria: (p) => `Add ${p.label} clip`,
			/** The add door's hover title for one layer. */
			addClipTitle: (p) => `Add a ${p.label} clip — from flow, from media, or from file`,
			/** (2026-11-06, the lane-add parity law) a track head's add door —
			*  accessible name. `track` is the lane's own gutter name. */
			addTrackAria: (p) => `Add ${p.track} pin`,
			/** (2026-11-06, the lane-add parity law) a track head's add door —
			*  hover title (the same three-entry source grammar the audio
			*  heads ride). */
			addTrackTitle: (p) => `Add a ${p.track} pin — from flow, from media, or from file`,
			/** The detach button's accessible name for one layer. */
			detachAria: (p) => `Detach ${p.label}`,
			/** The ruler tick's second-suffixed label. */
			tickSeconds: (p) => `${p.value}s`,
			/** A first clip's dead left-edge hover title (the frame-0 wall). */
			firstCallTitle: "First call — nothing before it to trim into",
			/** The extend-seam dot's hover title. */
			seamExtendTitle: "extend — latent tail carries across this seam",
			/** THE SEAM CHIP (the collapse's cuts): the call boundary is
			*  click-to-cycle through the seam modes. Carried is the default
			*  (the drift-control latent tail at the film's seam); cut is the
			*  explicit overlap-0 arm — nothing carries. The film card's THIRD
			*  mode, carry+keyframe, carries the tail AND pins a keyframe at the
			*  seam (the chip cycles cut → extend → carry+keyframe → cut; the
			*  card states the seam in words, the chip in one glyph). */
			seamCarriedTitle: "carried — the latent tail continues across this seam; click to pin a keyframe there",
			/** The cut seam chip's hover title. */
			seamCutTitle: "cut — this call starts fresh; nothing carries across this seam; click to carry it",
			/** The keyframe-carried seam chip's hover title (the film card's
			*  third mode: the tail carries and a keyframe pins the seam). */
			seamKeyframeTitle: "carry+keyframe — the latent tail carries and a keyframe pins this seam; click to cut it",
			/** The seam chip's accessible name — the state it stands in and the
			*  next state one click reaches (the three-step cycle). */
			seamToggleAria: (p) => p.state === "cut" ? "Seam cut — click to carry the tail across it" : p.state === "carried" ? "Seam carried — click to pin a keyframe at it" : "Seam carried with a keyframe pin — click to cut it",
			/** The clip editor's placeholder. */
			promptPlaceholder: "Enter prompt…",
			/** A clip's face when its prompt text is empty. */
			emptyClip: "(empty)",
			/** A clip's duration chip ("2.4s"). */
			clipSeconds: (p) => `${p.seconds}s`,
			/** The knob-override dot's hover title. */
			knobOverrideTitle: "This call overrides run knobs (per-call)",
			/** The reference-image badge's hover title (singular/plural). */
			refImagesTitle: (p) => `${p.count} reference image${p.count === 1 ? "" : "s"} (guide + extras)`,
			/** The clip delete button's accessible name. */
			deletePromptCardAria: "Delete this prompt card",
			/** THE SPLIT SEAT (§0.5, the window split): the clip's divide
			*  verb — one call becomes its own two halves, identity carried,
			*  the new seam a cut. */
			splitClipTip: "split — divide this window in two at the grid's nearest legal frame; both halves keep this call's text, refs and knobs",
			/** The split seat's accessible name. */
			splitClipAria: "Split this call in two",
			/** An audio clip's hover title (name · window · gain — drag law). */
			audioClipTitle: (p) => `${p.name} · ${p.start}–${p.end}s${p.gain !== null ? ` · gain ${p.gain}` : ""} — drag to move`,
			/** The audio clip delete button's accessible name. */
			deleteClipAria: (p) => `Delete ${p.name}`,
			/** A stem slice's hover title (which call hears which window). */
			audioSliceTitle: (p) => `call #${p.call} · window hears bed ${p.start}–${p.end}s`,
			/** A stem slice's rendered range ("1.0–3.5s"). */
			sliceRange: (p) => `${p.start}–${p.end}s`,
			/** The empty audio lane's drop hint. */
			audioDropHint: "drop or upload audio — clips land where you drop them, drag to move",
			/** A keyframe pin's accessible name. */
			keyframeAria: (p) => `${p.track} keyframe at frame ${p.frame}`,
			/** (SD-8 lane parity, 2026-11-08) the kf head row's hover voice —
			*  the audio heads carry bed/drop titles; the kf head names its own
			*  pin verb. */
			kfLaneTitle: (p) => `Double-click the lane to pin a ${p.track} constraint at the playhead`,
			/** A keyframe delete button's accessible name. */
			deleteKeyframeAria: (p) => `Delete ${p.track} keyframe at frame ${p.frame}`,
			/** The toggle's accessible name while playing. */
			scrubPauseAria: "Pause",
			/** The toggle's accessible name while paused. */
			scrubPlayAria: "Play",
			/** The scrub track's accessible name. */
			scrubAria: "Timeline scrub",
			/** The track's value text ("1.2s of 9.8s"). */
			scrubValuetext: (p) => `${p.current} of ${p.duration}`,
			/** The readout's frame column (" · frame 24/96"). */
			scrubFramesSuffix: (p) => ` · frame ${p.frame}/${p.total}`,
			/** The sub-minute second unit ("5.2s"). */
			secondsUnit: "s"
		};
		// ../../web-kit/timeline/src/timeline/LaneHead.tsx
		/**
		* LaneHead — THE ONE LANE HEAD SHELL (SD-8 lane parity, operator item
		* c 2026-11-08: the keyframes bar's format was "not shared with the
		* audio sort of bar"). The gutter's four bespoke head grammars
		* (.laneHead / .laneHeadBeats / .audioHead / .laneRow) collapse into
		* this one anatomy: a glyph-or-dot slot, a label, an accent tint, a
		* title voice, and door/detach slots — every gutter head renders
		* through it, so no bespoke grammar can grow back. The heights stay
		* tenant-derived (the head takes the SAME number the lane body takes;
		* the height-mirror arm pins the pairing).
		*/
		/** One head, one grammar (SD-8). */
		function LaneHead(props) {
			const { variant, glyph, dotColor, label, accent, height, title, iconAttr, door, detach, rowId } = props;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: clsx(timeline_module_css_default.laneHeadShell),
				"data-lane-head": variant,
				"data-lane-head-id": rowId,
				"data-audio-icon": iconAttr,
				style: {
					height,
					...accent ? { color: accent } : {}
				},
				title,
				children: [
					glyph,
					dotColor && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: timeline_module_css_default.laneDot,
						"data-lane-dot": variant,
						style: { background: dotColor },
						"aria-hidden": true
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: timeline_module_css_default.gutterLabel,
						children: label
					}),
					door,
					detach
				]
			});
		}
		/** One commission row's BODY: the span (or the N window segments) the
		*  commission covers, drawn in bar space.
		*  @param props.row the commission
		*  @param props.frameToPx the bar's own frame→pixel scale
		*  @param props.totalFrames the doc's length (the single-span width,
		*  and the planned-tail boundary for positioned segments)
		*/
		function CommissionLane(props) {
			const { row, frameToPx, totalFrames } = props;
			const segments = row.segments !== void 0 && row.segments.length > 0 ? row.segments : [row.detail ?? row.label];
			const width = Math.max(2, frameToPx(totalFrames) - frameToPx(0));
			const spans = row.segmentSpans;
			const positioned = spans !== void 0 && spans.length === segments.length;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: timeline_module_css_default.commissionLane,
				"data-commission-lane": row.id,
				style: { height: 30 },
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: clsx(timeline_module_css_default.commissionSpan, segments.length > 1 && timeline_module_css_default.commissionWindows, positioned && timeline_module_css_default.commissionSpanBody),
					style: {
						width,
						...row.accent ? { borderLeftColor: row.accent } : {}
					},
					children: positioned ? null : segments.map((segment, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: timeline_module_css_default.commissionSegment,
						"data-commission-segment": `${row.id}-${String(i)}`,
						children: segment
					}, `${row.id}-${String(i)}`))
				}), positioned ? spans.map((sp, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: clsx(timeline_module_css_default.commissionSegment, timeline_module_css_default.commissionSegmentPos),
					"data-commission-segment": `${row.id}-${String(i)}`,
					"data-commission-planned": sp.start >= totalFrames ? "true" : void 0,
					style: {
						left: frameToPx(sp.start),
						width: Math.max(2, frameToPx(sp.start + sp.frames) - frameToPx(sp.start))
					},
					children: segments[i]
				}, `${row.id}-pos-${String(i)}`)) : null]
			});
		}
		// ../../web-kit/timeline/src/timeline/MotionTimelineBarChrome.tsx
		/**
		* MotionTimelineBarChrome — the bar's pinned + ruler + playhead chrome
		* (split from MotionTimelineBar.tsx, pure move): the label gutter
		* (zoom cluster + lane heads), the scrollable content shell with the
		* click-away deselect, the ruler, the playhead. Lane bodies live in
		* MotionTimelineBarLanes.
		*/
		/** The pinned label gutter (bar line 820): the zoom cluster + lane
		*  heads. The Fit pin reads the live scale — the body is the bar's. */
		function TimelineGutter(props) {
			const { scale, scrollRef, frameIdx, promptsHeight, promptsLabel, beats, beatsLabel, beatsHeight, audioLayers, onAudioDetach, tracks, audioClipCards, onTrackAdd, kfLaneCards, commissions } = props;
			const { zoom, anchorRef, frameToPx, setPpf, setBasePpf, fitPpf, effPpf, basePpf } = scale;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: timeline_module_css_default.gutter,
				style: { width: 112 },
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: timeline_module_css_default.zoomRow,
						style: { height: 28 },
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: "Zoom out (back toward fit)",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => zoom(1 / ZOOM_STEP),
									"aria-label": timelineCopy.zoomOutAria,
									className: timeline_module_css_default.zoomBtn,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ZoomOut, {})
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: "Fit the whole motion in view",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => {
										anchorRef.current = {
											frame: frameIdx,
											off: frameToPx(frameIdx) - (scrollRef.current?.scrollLeft ?? 0)
										};
										setPpf(Math.max(1, fitPpf));
										setBasePpf(Math.max(1, fitPpf));
									},
									className: timeline_module_css_default.zoomPct,
									children: [Math.round(effPpf / (basePpf ?? fitPpf) * 100), "%"]
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: "Zoom in — more pixels per frame (the bar scrolls horizontally)",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => zoom(ZOOM_STEP),
									"aria-label": timelineCopy.zoomInAria,
									className: timeline_module_css_default.zoomBtn,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ZoomIn, {})
								})
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(LaneHead, {
						variant: "prompts",
						glyph: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Film, { "aria-hidden": true }),
						label: promptsLabel,
						height: promptsHeight
					}),
					commissions?.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LaneHead, {
						variant: "commission",
						rowId: row.id,
						glyph: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Film, { "aria-hidden": true }),
						label: row.label,
						accent: row.accent,
						height: 30,
						title: row.title
					}, row.id)),
					beats && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LaneHead, {
						variant: "beats",
						glyph: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ListMusic, { "aria-hidden": true }),
						label: beatsLabel,
						height: beatsHeight
					}),
					audioLayers?.map((L) => {
						const Glyph = L.icon === "mic" ? Mic : L.icon === "zap" ? Zap : Music;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LaneHead, {
							variant: "audio",
							iconAttr: L.icon ?? "music",
							glyph: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, { "aria-hidden": true }),
							label: L.label,
							accent: L.accent,
							height: audioClipCards ? 44 : 26,
							title: L.stem ? timelineCopy.audioBedTitle({ stem: L.stem }) : timelineCopy.audioDropTitle,
							door: L.onUpload && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "ghost",
								size: "sm",
								"data-audio-upload": L.id,
								"aria-label": timelineCopy.addClipAria({ label: L.label }),
								title: timelineCopy.addClipTitle({ label: L.label }),
								className: timeline_module_css_default.uploadBtn,
								onClick: (e) => {
									L.onUpload?.(e.currentTarget);
								},
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Upload, { "aria-hidden": true })
							}),
							detach: (L.stem || (L.clips?.length ?? 0) > 0) && onAudioDetach && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "ghost",
								size: "sm",
								onClick: () => onAudioDetach(L.id),
								"aria-label": timelineCopy.detachAria({ label: L.label }),
								className: timeline_module_css_default.detachBtn,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, {})
							})
						}, L.id);
					}),
					tracks.map((t) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LaneHead, {
						variant: "kf",
						dotColor: rgb(t.color ?? [
							176,
							180,
							186
						]),
						label: t.name,
						height: kfLaneCards ? 44 : 24,
						title: timelineCopy.kfLaneTitle({ track: t.name }),
						door: onTrackAdd && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							variant: "ghost",
							size: "sm",
							"data-track-upload": t.uuid,
							"aria-label": timelineCopy.addTrackAria({ track: t.name }),
							title: timelineCopy.addTrackTitle({ track: t.name }),
							className: timeline_module_css_default.uploadBtn,
							onClick: (e) => {
								onTrackAdd?.(t.uuid, e.currentTarget);
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Upload, { "aria-hidden": true })
						})
					}, t.uuid))
				]
			}) });
		}
		/** The scrollable shell + click-away deselect (bar line 921). */
		function TimelineContent(props) {
			const { scrollRef, contentW, suppressClickRef, onSelect, children } = props;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: timeline_module_css_default.contentWrap,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					ref: scrollRef,
					"data-testid": "motion-timeline-scroll",
					className: timeline_module_css_default.scroller,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						"data-testid": "motion-timeline-content",
						className: timeline_module_css_default.content,
						style: {
							width: contentW,
							minWidth: "100%"
						},
						onClick: (e) => {
							if (suppressClickRef.current) {
								suppressClickRef.current = false;
								return;
							}
							if (e.target.closest("[data-prompt-clip],[data-beat-clip],[data-testid=\"motion-timeline-ruler\"]")) return;
							onSelect?.(null);
						},
						children
					})
				})
			}) });
		}
		/** The ruler: ticks only. NOT a scrub surface and NOT a seek surface
		*  (operator, told 10+ times, 2026-10-29: the playhead moves ONLY by
		*  dragging the CAP — the white circle at the top of the line — never
		*  a click anywhere on the timeline): the P6 single-click seek and
		*  its click-voice chip are DEAD, and the sticky timecode chip is
		*  DEAD with them (it read the bar's fps axis, which can mismatch
		*  the film's own rate — a readout that can lie is removed, not
		*  patched). The ruler's one gesture is the double-click ADD. */
		function TimelineRuler(props) {
			const { ticks, stepSec, fps, barBg, frameToPx, frameAt, onPromptAdd } = props;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
				fill: true,
				tip: onPromptAdd ? "Drag the playhead cap to scrub — double-click here to add a call at that frame" : "Drag the playhead cap to scrub",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					"data-testid": "motion-timeline-ruler",
					className: timeline_module_css_default.ruler,
					style: { height: 28 },
					onDoubleClick: (e) => {
						if (!onPromptAdd) return;
						const f = frameAt(e.clientX);
						if (f != null) onPromptAdd(f);
					},
					children: ticks.map((s) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: timeline_module_css_default.tick,
						style: { left: frameToPx(s * fps) },
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: timeline_module_css_default.tickLine }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: timeline_module_css_default.tickLabel,
							children: timelineCopy.tickSeconds({ value: stepSec < 1 ? s.toFixed(1) : String(s) })
						})]
					}, s))
				})
			}) });
		}
		/** The playhead, spanning every row (bar line 1517). The cap at its
		*  top is THE scrub handle (operator 2026-11: the gesture lives on
		*  the white circle, never the bar's middle) — the line itself
		*  SWALLOWS its pixels (E2-10: pointer-dead is pass-through, and the
		*  pass-through woke every seat beneath — the ruler's seek over the
		*  ruler band, clip drags over clips, click-away deselect over empty
		*  track. The line intercepts and eats the gesture: no session, no
		*  seek, no select. The cap is carved out — a press bubbling from the
		*  cap still opens the scrub). */
		function TimelinePlayhead(props) {
			const { frameIdx, frameToPx, playhead, onGrab } = props;
			const fromCap = (e) => e.target?.closest?.("[data-testid=\"motion-timeline-playhead-cap\"]") != null;
			const swallow = (e) => {
				if (fromCap(e)) return;
				e.stopPropagation();
				e.preventDefault();
				try {
					e.currentTarget.setPointerCapture(e.pointerId);
				} catch (captureErr) {}
			};
			const swallowClick = (e) => {
				if (fromCap(e)) return;
				e.stopPropagation();
				e.preventDefault();
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				"data-testid": "motion-timeline-playhead",
				className: timeline_module_css_default.playhead,
				style: {
					left: frameToPx(frameIdx),
					width: 2,
					background: playhead,
					boxShadow: `0 0 6px color-mix(in srgb, ${playhead} 40%, transparent)`,
					transform: "translateX(-50%)"
				},
				onPointerDown: swallow,
				onPointerUp: swallowClick,
				onPointerCancel: swallowClick,
				onClick: swallowClick,
				onDoubleClick: swallowClick,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					"data-testid": "motion-timeline-playhead-cap",
					className: timeline_module_css_default.playheadCap,
					style: { background: playhead },
					onPointerDown: onGrab
				})
			}) });
		}
		// ../../web-kit/timeline/src/timeline/viser-timeline/styles.ts
		const PROMPT_COLORS = [
			[
				0,
				233,
				236
			],
			[
				239,
				68,
				68
			],
			[
				249,
				115,
				22
			],
			[
				234,
				179,
				8
			],
			[
				34,
				197,
				94
			],
			[
				59,
				130,
				246
			],
			[
				168,
				85,
				247
			],
			[
				236,
				72,
				153
			]
		];
		PROMPT_COLORS[0];
		// ../../web-kit/timeline/src/timeline/MotionTimelineBarLanes.tsx
		/**
		* MotionTimelineBarLanes — the bar's lane bodies (split from
		* MotionTimelineBar.tsx, pure move): prompt clips, beats, audio
		* tracks, keyframe lanes. Chrome (gutter/ruler/playhead) lives in
		* MotionTimelineBarChrome.
		*/
		/** THE SEAM'S THREE STATES ON THE CHIP (the carry+keyframe audit's
		*  seam-chip downgrade gap, cured 2026-11-29): a clip states its seam
		*  as cut | extend | carry+keyframe; the chip renders each as itself —
		*  the third used to collapse silently onto extend, so a click on a
		*  keyframe-seam clip rewrote it to cut with no sign the pin had ever
		*  existed. The state word the aria and the data attribute carry. */
		const seamStateOf = (seam) => seam === "cut" ? "cut" : seam === "carry+keyframe" ? "keyframe" : "carried";
		/** The chip's hover title per seam state (the third names its pin). */
		const seamTitleOf = (seam) => seam === "cut" ? timelineCopy.seamCutTitle : seam === "carry+keyframe" ? timelineCopy.seamKeyframeTitle : timelineCopy.seamCarriedTitle;
		/** The chip's glyph per seam state: ✕ cut, → carried, ⇥ carried with
		*  the keyframe pin (the third shares the carried colour, its glyph
		*  names the difference at a glance). */
		const seamGlyphOf = (seam) => seam === "cut" ? "✕" : seam === "carry+keyframe" ? "⇥" : "→";
		/** Draggable/resizable prompt clips (bar line 994). */
		function TimelinePromptsLane(props) {
			const { prompts, fps, promptsHeight, emptyPromptsHint, onPromptAdd, dragId, lastPromptRef, firstPromptRef, selectedId, previews, frameToPx, frameAt, startDrag, playhead, onPromptUpdate, onPromptDelete, onSeamToggle, onPromptSplit } = props;
			const [editingId, setEditingId] = (0, react.useState)(null);
			const [editText, setEditText] = (0, react.useState)("");
			const commitEdit = (id) => {
				setEditingId(null);
				const text = editText.trim();
				const p = prompts.find((x) => x.uuid === id);
				if (p && text !== p.text) onPromptUpdate(id, text);
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: clsx(timeline_module_css_default.promptsLane, onPromptAdd && timeline_module_css_default.canAdd),
				style: {
					height: promptsHeight,
					background: "var(--dsw-alias-bg-layer-1)"
				},
				onDoubleClick: (e) => {
					if (!onPromptAdd) return;
					if (e.target.closest("[data-prompt-clip]")) return;
					const f = frameAt(e.clientX);
					if (f != null) onPromptAdd(f);
				},
				children: [prompts.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: timeline_module_css_default.emptyCenter,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: timeline_module_css_default.emptyHint,
						children: emptyPromptsHint
					})
				}), prompts.map((p, i) => {
					const color = rgb(PROMPT_COLORS[i % PROMPT_COLORS.length]);
					const isEditing = editingId === p.uuid;
					const isMoving = dragId === p.uuid;
					const isLast = p.uuid === lastPromptRef.current;
					const isFirst = p.uuid === firstPromptRef.current;
					const isSelected = selectedId === p.uuid;
					const previewUrl = previews?.[p.uuid];
					const wPx = frameToPx(Math.max(1, p.end_frame - p.start_frame));
					const clipTip = `${p.text || "(empty)"} — frames ${p.start_frame}–${p.end_frame} (${((p.end_frame - p.start_frame) / Math.max(1, fps)).toFixed(1)}s)\n\nDrag body: move · Drag edges: resize · Double-click: edit · Click: select`;
					return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
						tip: clipTip,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							"data-prompt-clip": p.uuid,
							className: clsx(timeline_module_css_default.promptClip, isMoving ? timeline_module_css_default.clipMoving : isSelected ? timeline_module_css_default.clipSelected : void 0),
							style: {
								left: frameToPx(p.start_frame),
								width: `max(26px, ${wPx}px)`,
								background: `linear-gradient(135deg, ${color}33, ${color}14)`,
								borderLeft: `3px solid ${color}`,
								transition: isMoving ? "none" : "border-color .12s"
							},
							onMouseEnter: (e) => {
								const v = e.currentTarget.querySelector("video");
								if (v) v.play().catch(() => {});
							},
							onMouseLeave: (e) => {
								const v = e.currentTarget.querySelector("video");
								if (v) v.pause();
							},
							onPointerDown: (e) => !isEditing && startDrag(e, {
								kind: "prompt-move",
								id: p.uuid,
								startX: e.clientX,
								startF: p.start_frame,
								endF: p.end_frame,
								moved: false
							}),
							onDoubleClick: (e) => {
								e.stopPropagation();
								setEditText(p.text);
								setEditingId(p.uuid);
							},
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									"data-prompt-edge": "l",
									title: isFirst ? timelineCopy.firstCallTitle : void 0,
									className: clsx(timeline_module_css_default.edgeL, isFirst && timeline_module_css_default.edgeDead),
									onPointerDown: (e) => !isFirst && startDrag(e, {
										kind: "prompt-l",
										id: p.uuid,
										startX: e.clientX,
										startF: p.start_frame,
										endF: p.end_frame,
										moved: false
									}),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: timeline_module_css_default.gripPill })
								}),
								!isFirst && onSeamToggle !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"data-seam-toggle": p.uuid,
									"data-seam-state": seamStateOf(p.seam),
									onPointerDown: (e) => e.stopPropagation(),
									onDoubleClick: (e) => e.stopPropagation(),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
										tip: seamTitleOf(p.seam),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											variant: "ghost",
											size: "sm",
											className: clsx(timeline_module_css_default.seamChip, p.seam === "cut" ? timeline_module_css_default.seamChipCut : timeline_module_css_default.seamChipCarried),
											style: p.seam === "cut" ? void 0 : {
												borderColor: playhead,
												color: playhead
											},
											"aria-label": timelineCopy.seamToggleAria({ state: seamStateOf(p.seam) }),
											onClick: (e) => {
												e.stopPropagation();
												onSeamToggle(p.uuid);
											},
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												"aria-hidden": true,
												children: seamGlyphOf(p.seam)
											})
										})
									})
								}),
								!isFirst && onSeamToggle === void 0 && p.seam !== void 0 && p.seam !== "cut" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: timeline_module_css_default.seamDot,
									style: {
										background: playhead,
										boxShadow: `0 0 4px ${playhead}`
									},
									title: p.seam === "carry+keyframe" ? timelineCopy.seamKeyframeTitle : timelineCopy.seamExtendTitle
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
									tip: isLast ? "PULL to extend the motion — the timeline + duration grow as you drag" : "Drag to resize this card",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										"data-prompt-edge": "r",
										className: clsx(timeline_module_css_default.edgeR, isLast && timeline_module_css_default.edgeWide),
										onPointerDown: (e) => startDrag(e, {
											kind: "prompt-r",
											id: p.uuid,
											startX: e.clientX,
											startF: p.start_frame,
											endF: p.end_frame,
											moved: false
										}),
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: clsx(timeline_module_css_default.gripPillR, isLast && timeline_module_css_default.gripPillBright) })
									})
								}),
								isEditing ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
									autoFocus: true,
									value: editText,
									onChange: (e) => setEditText(e.target.value),
									onBlur: () => commitEdit(p.uuid),
									onKeyDown: (e) => {
										if (e.key === "Enter") commitEdit(p.uuid);
										if (e.key === "Escape") setEditingId(null);
									},
									onPointerDown: (e) => e.stopPropagation(),
									onDoubleClick: (e) => e.stopPropagation(),
									placeholder: timelineCopy.promptPlaceholder,
									className: timeline_module_css_default.clipEditor
								}) : previewUrl ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: timeline_module_css_default.previewWrap,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("video", {
											src: previewUrl,
											muted: true,
											loop: true,
											playsInline: true,
											preload: "metadata",
											className: timeline_module_css_default.previewVideo
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: timeline_module_css_default.scrim }),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
											className: timeline_module_css_default.clipTextCol,
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: timeline_module_css_default.clipTitle,
												style: { color },
												children: p.text || /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: timeline_module_css_default.clipEmpty,
													children: timelineCopy.emptyClip
												})
											}), wPx > 72 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: timeline_module_css_default.clipDur,
												children: timelineCopy.clipSeconds({ seconds: ((p.end_frame - p.start_frame) / Math.max(1, fps)).toFixed(1) })
											})]
										})
									]
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: timeline_module_css_default.clipTextStack,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.clipTitle,
										style: { color },
										children: p.text || /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: timeline_module_css_default.clipEmpty,
											children: timelineCopy.emptyClip
										})
									}), wPx > 64 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.clipDur,
										children: timelineCopy.clipSeconds({ seconds: ((p.end_frame - p.start_frame) / Math.max(1, fps)).toFixed(1) })
									})]
								}),
								p.override && !isEditing && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									title: timelineCopy.knobOverrideTitle,
									className: timeline_module_css_default.knobDot
								}),
								p.audio && !isEditing && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Music, {
									"aria-hidden": true,
									className: timeline_module_css_default.refAudioBadge
								}),
								(p.refImages ?? 0) > 0 && !isEditing && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									"data-testid": "tl-ref-badge",
									className: timeline_module_css_default.refBadge,
									title: timelineCopy.refImagesTitle({ count: p.refImages ?? 0 }),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Image, { "aria-hidden": true }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.refCount,
										children: p.refImages
									})]
								}),
								!isEditing && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
									tip: "Delete this prompt card",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "ghost",
										size: "sm",
										onPointerDown: (e) => e.stopPropagation(),
										onClick: (e) => {
											e.stopPropagation();
											onPromptDelete(p.uuid);
										},
										"aria-label": timelineCopy.deletePromptCardAria,
										className: timeline_module_css_default.promptDelete,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, {})
									})
								}),
								!isEditing && onPromptSplit !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"data-split-toggle": p.uuid,
									onPointerDown: (e) => e.stopPropagation(),
									onDoubleClick: (e) => e.stopPropagation(),
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
										tip: timelineCopy.splitClipTip,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											variant: "ghost",
											size: "sm",
											className: timeline_module_css_default.splitSeat,
											"aria-label": timelineCopy.splitClipAria,
											onClick: (e) => {
												e.stopPropagation();
												onPromptSplit(p.uuid);
											},
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												"aria-hidden": true,
												children: "✂"
											})
										})
									})
								})
							]
						})
					}, p.uuid);
				})]
			}) });
		}
		/** Layer C prompt beats within the calls (bar line 1261). */
		function TimelineBeatsLane(props) {
			const { beats, beatsHeight, beatsHint, fps, selectedId, onSelect, onBeatAdd, xToFrame, frameToPx } = props;
			if (beats == null) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				"data-beats-row": true,
				className: clsx(timeline_module_css_default.beatsLane, onBeatAdd && timeline_module_css_default.beatsAdd),
				style: {
					height: beatsHeight,
					background: "var(--dsw-alias-bg-layer-1)"
				},
				onDoubleClick: (e) => {
					if (!onBeatAdd) return;
					const f = xToFrame(e.clientX);
					if (f != null) onBeatAdd(f);
				},
				children: [beats.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: timeline_module_css_default.beatsEmpty,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: timeline_module_css_default.hintLine,
						children: beatsHint
					})
				}), beats.map((b) => {
					const color = rgb(b.color ?? [
						176,
						180,
						186
					]);
					const isSelected = selectedId === b.id;
					const bW = frameToPx(Math.max(1, b.end_frame - b.start_frame));
					return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
						tip: `${b.text || "(empty)"} — frames ${b.start_frame}–${b.end_frame} (${((b.end_frame - b.start_frame) / Math.max(1, fps)).toFixed(1)}s)\n\nClick: edit in the call card`,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-beat-clip": b.id,
							onClick: () => onSelect?.(b.id),
							className: clsx(timeline_module_css_default.beatClip, isSelected && timeline_module_css_default.beatSelected),
							style: {
								left: frameToPx(b.start_frame),
								width: `max(14px, ${bW}px)`,
								background: `linear-gradient(135deg, ${color}2e, ${color}12)`,
								borderLeft: `3px solid ${color}`
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: timeline_module_css_default.beatLabel,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: timeline_module_css_default.truncate,
									children: b.text || /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.beatEmpty,
										children: timelineCopy.emptyClip
									})
								})
							})
						})
					}, b.id);
				})]
			}) });
		}
		/** Native audio tracks, same scroll + scale (bar line 1316). */
		function TimelineAudioLanes(props) {
			const { audioLayers, prompts, fps, frameToPx, xToFrame, startDrag, audioClipCards, onAudioDrop, onAudioDropAt, onAudioFileDrop, onAudioClipMove, onAudioClipDelete, onAudioLaneActivate } = props;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: audioLayers?.map((L) => {
				const clips = L.clips ?? [];
				const Glyph = L.icon === "mic" ? Mic : L.icon === "zap" ? Zap : Music;
				const accent = L.accent;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					"data-audio-layer": L.id,
					"data-wired": L.stem ? "true" : "false",
					"data-clips": clips.length ? "true" : "false",
					"data-lane-cards": audioClipCards ? "true" : "false",
					className: timeline_module_css_default.audioLane,
					style: {
						height: audioClipCards ? 44 : 26,
						background: "color-mix(in srgb, var(--dsw-alias-state-business-primary) 3%, transparent)"
					},
					onDragOver: (e) => e.preventDefault(),
					role: onAudioLaneActivate ? "button" : void 0,
					tabIndex: onAudioLaneActivate ? 0 : void 0,
					"aria-label": onAudioLaneActivate ? L.label : void 0,
					onKeyDown: onAudioLaneActivate ? (e) => {
						if (e.key !== "Enter" && e.key !== " ") return;
						e.preventDefault();
						e.stopPropagation();
						onAudioLaneActivate(L.id);
					} : void 0,
					onClick: (e) => {
						if (!e.target.closest("[data-audio-clip]")) {
							e.stopPropagation();
							onAudioLaneActivate?.(L.id);
						}
					},
					onDrop: (e) => {
						e.preventDefault();
						const t = xToFrame(e.clientX);
						const f = t != null && Number.isFinite(t) ? t : 0;
						const file = e.dataTransfer.files?.[0];
						if (file) {
							onAudioFileDrop?.(L.id, file, f);
							return;
						}
						try {
							const payload = JSON.parse(e.dataTransfer.getData(_melite_card_base_client.ASSET_DRAG_MIME) || "null");
							if (payload && typeof payload.url === "string") {
								if (onAudioDropAt) onAudioDropAt(L.id, payload.url, f);
								else onAudioDrop?.(L.id, payload.url);
							}
						} catch {}
					},
					children: clips.length ? clips.map((c) => {
						const a = (c.start_frame / Math.max(1, fps)).toFixed(1);
						const b = ((c.start_frame + c.dur_frames) / Math.max(1, fps)).toFixed(1);
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							"data-audio-clip": c.id,
							"data-card": audioClipCards ? "true" : void 0,
							title: timelineCopy.audioClipTitle({
								name: c.name,
								start: a,
								end: b,
								gain: c.gain != null ? c.gain.toFixed(2) : null
							}),
							className: clsx(timeline_module_css_default.audioClip, audioClipCards && timeline_module_css_default.audioCard),
							style: {
								left: frameToPx(c.start_frame),
								width: `max(6px, ${frameToPx(Math.max(1, c.dur_frames))}px)`,
								...audioClipCards && accent ? {
									background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 32%, transparent), color-mix(in srgb, ${accent} 10%, transparent))`,
									borderColor: `color-mix(in srgb, ${accent} 45%, transparent)`,
									borderLeftColor: accent,
									borderLeftWidth: 3
								} : {}
							},
							onPointerDown: (e) => {
								if (!onAudioClipMove) return;
								startDrag(e, {
									kind: "audio-clip",
									layerId: L.id,
									id: c.id,
									startX: e.clientX,
									startF: c.start_frame,
									durF: c.dur_frames,
									moved: false
								});
							},
							children: [
								audioClipCards && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"aria-hidden": true,
									className: timeline_module_css_default.audioCardIcon,
									style: accent ? { color: accent } : void 0,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Glyph, {})
								}),
								c.gain != null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"aria-hidden": true,
									className: timeline_module_css_default.gainFill,
									style: { height: `${Math.max(4, Math.min(100, c.gain * 50))}%` }
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									className: timeline_module_css_default.audioClipLabel,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.audioName,
										children: c.name
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: timeline_module_css_default.audioTime,
										children: timelineCopy.clipSeconds({ seconds: (Math.max(1, c.dur_frames) / Math.max(1, fps)).toFixed(1) })
									})]
								}),
								onAudioClipDelete && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									size: "sm",
									"data-audio-clip-delete": c.id,
									"aria-label": timelineCopy.deleteClipAria({ name: c.name }),
									onClick: (e) => {
										e.stopPropagation();
										onAudioClipDelete(L.id, c.id);
									},
									className: timeline_module_css_default.audioClipDelete,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, {})
								})
							]
						}, c.id);
					}) : L.stem ? prompts.map((p, i) => {
						const a = (p.start_frame / Math.max(1, fps)).toFixed(1);
						const b = (p.end_frame / Math.max(1, fps)).toFixed(1);
						return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-audio-slice": i,
							title: timelineCopy.audioSliceTitle({
								call: i,
								start: a,
								end: b
							}),
							className: timeline_module_css_default.audioSlice,
							style: {
								left: frameToPx(p.start_frame),
								width: `max(4px, ${frameToPx(Math.max(1, p.end_frame - p.start_frame))}px)`
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: timeline_module_css_default.sliceLabel,
								children: timelineCopy.sliceRange({
									start: a,
									end: b
								})
							})
						}, p.uuid);
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: timeline_module_css_default.audioDrop,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: timeline_module_css_default.dropHint,
							children: timelineCopy.audioDropHint
						})
					})
				}, L.id);
			}) });
		}
		/** Keyframe lanes: pin, drag, hover-X delete (bar line 1443). */
		function TimelineKeyframeLanes(props) {
			const { tracks, keyframes, laneHint, dragId, kfLaneCards, frameToPx, xToFrame, startDrag, onKeyframeAdd, onKeyframeDelete } = props;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: tracks.map((track) => {
				const kfs = keyframes.filter((k) => k.track_id === track.uuid);
				const color = rgb(track.color ?? [
					176,
					180,
					186
				]);
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					"data-lane": track.uuid,
					className: timeline_module_css_default.kfLane,
					style: { height: kfLaneCards ? 44 : 24 },
					"data-kf-cards": kfLaneCards ? "true" : "false",
					onDoubleClick: (e) => {
						const f = xToFrame(e.clientX);
						if (f != null) onKeyframeAdd?.(track.uuid, f);
					},
					children: [kfs.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						"data-testid": "kf-drop-well",
						className: timeline_module_css_default.kfDropWell,
						style: { borderColor: `color-mix(in srgb, ${color} 30%, transparent)` },
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: timeline_module_css_default.dropHint,
							children: laneHint
						})
					}), kfs.map((kf) => {
						const isMoving = dragId === kf.uuid;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: timeline_module_css_default.kfWrap,
							style: { left: frameToPx(kf.frame) },
							"data-drop-hint": kf.dropHint,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
									tip: `${track.name} constraint @ frame ${kf.frame} — drag to move, click to jump, hover ✕ to delete${kf.dropHint ? `\n\n${kf.dropHint}` : ""}`,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "ghost",
										size: "sm",
										"data-kf": kf.uuid,
										"aria-label": kf.ariaLabel ?? timelineCopy.keyframeAria({
											track: track.name,
											frame: kf.frame
										}),
										onPointerDown: (e) => startDrag(e, {
											kind: "kf",
											id: kf.uuid,
											startX: e.clientX,
											frame: kf.frame,
											moved: false
										}),
										onDoubleClick: (e) => e.stopPropagation(),
										className: timeline_module_css_default.kfBtn,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: clsx(timeline_module_css_default.kfDiamond, isMoving && timeline_module_css_default.kfMoving),
											style: {
												background: color,
												borderColor: color
											}
										})
									})
								}),
								kf.thumbUrl !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
									src: kf.thumbUrl,
									alt: "",
									draggable: false,
									"data-kf-thumb": kf.uuid,
									style: {
										position: "absolute",
										left: 10,
										top: "50%",
										transform: "translateY(-50%)",
										width: 14,
										height: 14,
										borderRadius: 3,
										objectFit: "cover",
										pointerEvents: "none",
										boxShadow: "0 0 0 1px var(--dsw-alias-border-l4)"
									}
								}),
								kf.readout !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"data-kf-frame": kf.uuid,
									style: {
										position: "absolute",
										left: kf.thumbUrl !== void 0 ? 26 : 10,
										top: "50%",
										transform: "translateY(-50%)",
										fontSize: 9,
										lineHeight: 1,
										color: "var(--dsw-alias-label-secondary)",
										whiteSpace: "nowrap",
										fontVariantNumeric: "tabular-nums",
										pointerEvents: "none"
									},
									children: kf.readout
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
									tip: `Delete ${track.name} keyframe at frame ${kf.frame}`,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "ghost",
										size: "sm",
										onPointerDown: (e) => e.stopPropagation(),
										onClick: (e) => {
											e.stopPropagation();
											onKeyframeDelete(kf.uuid);
										},
										"aria-label": timelineCopy.deleteKeyframeAria({
											track: track.name,
											frame: kf.frame
										}),
										className: timeline_module_css_default.kfDelete,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, {})
									})
								})
							]
						}, kf.uuid);
					})]
				}, track.uuid);
			}) });
		}
		// ../../web-kit/timeline/src/timeline/MotionTimelineBar.tsx
		/**
		* MotionTimelineBar — the motion card's bar, pose-studio display model.
		*
		* 2026-08-14 rethink: the vendored viser Timeline (canvas-drawn, Kimodo
		* demo parity) is replaced by the LEGACY POSE STUDIO's interaction model —
		* DOM clips you can SEE and GRAB: prompt cards drag (body = move, edges =
		* resize), double-click to edit inline, hover-X to delete; keyframe lanes
		* with draggable diamonds. The user's words: "I could click and drag prompt
		* in the motion studio, was useful."
		*
		* Zoom + horizontal scroll (pose-studio parity, round 2): the bar DEFAULTS
		* to fit (every frame on screen — no hidden content), but −/%/+ zooms in;
		* past fit the content scrolls horizontally (native thin scrollbar, wheel,
		* trackpad, shift-wheel) while the label gutter stays pinned. Zooming is
		* ANCHORED to the playhead — the frame under the playhead stays put, the
		* rest grows around it.
		*
		* Pull-the-tail (2026-08-14, the "stuck at 5 seconds" fix): the end is not
		* a wall. Dragging the LAST prompt card's right edge past the end EXTENDS
		* the timeline (onExtend → the parent grows its envelope + duration_sec),
		* with auto-scroll following the cursor — the DaVinci Resolve rule that
		* the sequence is as long as its content. Non-last cards clamp as before.
		*
		* What stayed: ALL the state + persistence beneath (tlPrompts /
		* tlKeyframes / constraintPayloads in MotionCardEditor, constraints.ts
		* serialize/hydrate, MOTION_TIMELINE_TRACKS lane colors from the Kimodo
		* demo). This is a view-layer swap only — every prop is one of the
		* callbacks the viser Timeline used to receive.
		*
		* Video-timeline re-tenanting round 2 (2026-08-16, "the bar needs to be
		* TALLER, show the videos, and have a beats row UNDER the calls"): the
		* row heights grew (ruler 28 / prompts 36 — the video studio passes 64),
		* call clips render their WINDOW PREVIEW inside the clip (first frame at
		* rest, plays on hover — NLE strip behavior), and a Layer C BEATS row
		* sits under the calls: prompt segments within a call, clickable (the
		* sidebar edits them), never cut-bearers. Clicking a call OR beat clip
		* selects it (`onSelect`) — the tenant's sidebar populates that item's
		* inputs/options; the selected clip gets a ring (calls brand cyan, beats
		* cyan-300). A click on the EMPTY timeline deselects (`onSelect(null)`)
		* — the sidebar shifts back to its global mode; a real drag never
		* deselects (the post-pointerup synthetic click is suppressed).
		*
		* Theme: the DSH tokens (bg --dsw-alias-bg-layer-1, playhead
		* --dsw-alias-brand-primary), the 2026-09-13 color law. The palette is
		* themeable per mount (the 2026-09-07 styling seam: className/style on
		* the root, theme.{barBg,playhead} for the accents) — defaults render
		* byte-identical, so no tenant changes.
		*/
		/** Playhead accent — the DSH brand token. */
		const PLAYHEAD = "var(--dsw-alias-brand-primary)";
		/** Unified background for the timeline bar and its sticky timecode chip. */
		const BAR_BG = "var(--dsw-alias-bg-layer-1)";
		function MotionTimelineBar({ prompts, keyframes, frameIdx, onFrameChange, onScrubStart, onScrubEnd, totalFrames, fps, initialSeconds, onKeyframeAdd, onKeyframeMove, onKeyframeDelete, onPromptUpdate, onPromptMove, onPromptResize, onPromptDelete, onExtend, tracks = MOTION_TIMELINE_TRACKS, promptsLabel = timelineCopy.lanePrompts, laneHint = timelineCopy.laneHintDefault, packed = false, emptyPromptsHint = timelineCopy.emptyPromptsHint, promptsHeight = 36, beats, beatsLabel = timelineCopy.laneBeats, beatsHeight = 26, beatsHint = timelineCopy.beatsHintDefault, onBeatAdd, onPromptAdd, onSeamToggle, onPromptSplit, previews, selectedId = null, onSelect, audioLayers, onAudioDrop, onAudioDropAt, onAudioFileDrop, onAudioClipMove, onAudioClipDelete, onAudioLaneActivate, onAudioDetach, onTrackAdd, audioClipCards = false, kfLaneCards = false, commissions, plannedFrames, className, style, theme }) {
			const barBg = theme?.barBg ?? BAR_BG;
			const playhead = theme?.playhead ?? PLAYHEAD;
			const scrollRef = (0, react.useRef)(null);
			const axisFrames = totalFrames + Math.max(0, plannedFrames ?? 0);
			const scale = useTimelineScale({
				scrollRef,
				frameIdx,
				totalFrames: axisFrames,
				fps,
				initialSeconds
			});
			const frameChange = plannedFrames !== void 0 && plannedFrames > 0 ? (f) => onFrameChange(Math.min(f, totalFrames)) : onFrameChange;
			const drag = useTimelineDragSession({
				T1: scale.T1,
				effPpf: scale.effPpf,
				ppf: scale.ppf,
				dragScale: scale.dragScale,
				setPpf: scale.setPpf,
				setBasePpf: scale.setBasePpf,
				setDragScale: scale.setDragScale,
				prompts,
				audioLayers,
				packed,
				xToFrame: scale.xToFrame,
				keepTailVisible: scale.keepTailVisible,
				onFrameChange: frameChange,
				onScrubStart,
				onScrubEnd,
				onSelect,
				onKeyframeMove,
				onPromptMove,
				onPromptResize,
				onExtend,
				onAudioClipMove
			});
			const { ticks, stepSec } = buildTicks(scale.contentW, scale.effPpf, axisFrames, fps);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				"data-testid": "motion-timeline-bar",
				className: clsx(timeline_module_css_default.root, className),
				style: {
					background: barBg,
					...style
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineGutter, {
					scale,
					scrollRef,
					frameIdx,
					promptsHeight,
					promptsLabel,
					beats,
					beatsLabel,
					beatsHeight,
					audioLayers,
					onAudioDetach,
					tracks,
					audioClipCards,
					onTrackAdd,
					kfLaneCards,
					commissions
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(TimelineContent, {
					scrollRef,
					contentW: scale.contentW,
					suppressClickRef: drag.suppressClickRef,
					onSelect,
					children: [
						plannedFrames !== void 0 && plannedFrames > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-planned-band": "",
							className: timeline_module_css_default.plannedBand,
							style: {
								left: scale.frameToPx(totalFrames),
								width: Math.max(0, scale.contentW - scale.frameToPx(totalFrames))
							},
							"aria-hidden": "true"
						}) : null,
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineRuler, {
							ticks,
							stepSec,
							fps,
							barBg,
							frameToPx: scale.frameToPx,
							frameAt: scale.frameAt,
							onPromptAdd
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelinePromptsLane, {
							prompts,
							fps,
							promptsHeight,
							emptyPromptsHint,
							onPromptAdd,
							dragId: drag.dragId,
							selectedId,
							previews,
							lastPromptRef: drag.lastPromptRef,
							firstPromptRef: drag.firstPromptRef,
							frameToPx: scale.frameToPx,
							frameAt: scale.frameAt,
							startDrag: drag.startDrag,
							playhead,
							onPromptUpdate,
							onPromptDelete,
							onSeamToggle,
							onPromptSplit
						}),
						commissions?.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CommissionLane, {
							row,
							frameToPx: scale.frameToPx,
							totalFrames
						}, row.id)),
						beats && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineBeatsLane, {
							beats,
							beatsHeight,
							beatsHint,
							fps,
							selectedId,
							onSelect,
							onBeatAdd,
							xToFrame: scale.xToFrame,
							frameToPx: scale.frameToPx
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineAudioLanes, {
							audioLayers,
							prompts,
							fps,
							audioClipCards,
							frameToPx: scale.frameToPx,
							xToFrame: scale.xToFrame,
							startDrag: drag.startDrag,
							onAudioDrop,
							onAudioDropAt,
							onAudioFileDrop,
							onAudioClipMove,
							onAudioClipDelete,
							onAudioLaneActivate
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineKeyframeLanes, {
							tracks,
							keyframes,
							laneHint,
							dragId: drag.dragId,
							kfLaneCards,
							frameToPx: scale.frameToPx,
							xToFrame: scale.xToFrame,
							startDrag: drag.startDrag,
							onKeyframeAdd,
							onKeyframeDelete
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelinePlayhead, {
							frameIdx,
							frameToPx: scale.frameToPx,
							playhead,
							onGrab: drag.grabPlayhead
						})
					]
				})]
			});
		}
		// ../../web-kit/timeline/src/timeline/FilmPlayer.tsx
		/**
		* FilmPlayer — ONE film, ONE native player (the timeline genre's
		* shared video surface, moved from h3-timeline's kit 2026-09-17:
		* the operator's generic-tools stroke — "other cards, like H3
		* Timeline (timeline bar at the bottom, video preview, dynamic
		* parameters on the left), share code"). The timeline-genre card
		* now composes from shared rails: StudioShell + CardForm
		* (@melite/card-base), MotionTimelineBar (this package), and THIS
		* player — the imperative seam the bar's playhead drives
		* (seekTo/current/duration/play/pause/toggle) with the
		* time/duration/playing reports. Time reports keep both sources
		* (the element's timeupdate clock + a 4Hz poll while playing) so a
		* silent event path never freezes the bar.
		*/
		const FilmPlayer = (0, react.forwardRef)(function FilmPlayer({ src, onTime, onDuration, onPlayingChange, onEnded, muted, loop, autoPlay, poster, className, "data-testid": tid }, ref) {
			const videoRef = (0, react.useRef)(null);
			const pendingSeekRef = (0, react.useRef)(null);
			const seekRafRef = (0, react.useRef)(null);
			const seekTo = (0, react.useCallback)((sec) => {
				pendingSeekRef.current = sec;
				if (seekRafRef.current != null) return;
				seekRafRef.current = requestAnimationFrame(() => {
					seekRafRef.current = null;
					const target = pendingSeekRef.current;
					pendingSeekRef.current = null;
					const el = videoRef.current;
					if (!el) return;
					const d = el.duration;
					el.currentTime = Math.max(0, Number.isFinite(d) && d > 0 ? Math.min(target, d) : target);
				});
			}, []);
			(0, react.useEffect)(() => () => {
				if (seekRafRef.current != null) cancelAnimationFrame(seekRafRef.current);
			}, []);
			(0, react.useImperativeHandle)(ref, () => ({
				seekTo,
				current: () => videoRef.current.currentTime,
				duration: () => {
					const d = videoRef.current.duration;
					return Number.isFinite(d) ? d : 0;
				},
				play: () => {
					videoRef.current?.play().catch(() => {});
				},
				pause: () => void videoRef.current?.pause(),
				toggle: () => {
					const el = videoRef.current;
					if (el.paused) el.play().catch(() => {});
					else el.pause();
				}
			}), [seekTo]);
			const onTimeRef = (0, react.useRef)(onTime);
			onTimeRef.current = onTime;
			const handleTime = (0, react.useCallback)((t) => {
				onTimeRef.current?.(t);
			}, []);
			(0, react.useEffect)(() => {
				const id = window.setInterval(() => {
					const el = videoRef.current;
					if (el.paused || el.ended) return;
					const t = el.currentTime;
					if (Number.isFinite(t) && t >= 0) onTimeRef.current?.(t);
				}, 250);
				return () => window.clearInterval(id);
			}, []);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("video", {
				ref: videoRef,
				className,
				"data-testid": tid,
				src,
				muted,
				loop,
				autoPlay,
				playsInline: true,
				preload: "metadata",
				controls: true,
				poster,
				onTimeUpdate: (e) => handleTime(e.currentTarget.currentTime),
				onPlay: () => onPlayingChange?.(true),
				onPause: () => onPlayingChange?.(false),
				onEnded: () => onEnded?.(),
				onLoadedMetadata: (e) => {
					const d = e.currentTarget.duration;
					if (Number.isFinite(d) && d > 0) onDuration?.(d);
				}
			});
		});
		(0, react.createContext)({ useGui: (selector) => selector({ theme: { dark_mode: true } }) });
		// ../../web-kit/contracts/src/loraExtensions.ts
		/** THE LORA EXTENSION SSOT — the one allowlist's tier-agnostic home.
		*
		*  History: the list lived in @melite/comfyui-cordis/user-loras and the
		*  engine seats consumed it from there (lora audit F1, commit
		*  038fd6a40). The browser seats could not: that module reads node:fs,
		*  and a client bundle may not inline it. @melite/contracts is a
		*  declared dependency of card-base, melite-card-deck AND
		*  comfyui-cordis, so the literal moved here — one initializer on the
		*  tree — and the engine seam re-exports it verbatim (userLoras.ts),
		*  keeping the F1 law: the rows-file validator, the tray scan, the OS
		*  file dialogs and the field copy all judge the same file universe
		*  (lora audit F2, 2026-11-15). */
		const LORA_EXTENSIONS$1 = [
			".safetensors",
			".ckpt",
			".pt",
			".bin",
			".gguf"
		];
		LORA_EXTENSIONS$1.join(",");
		new RegExp("\\.(?:" + LORA_EXTENSIONS$1.map((e) => e.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$");
		// ../../../@deepseek-ai/dsh-util-values/lib/index.js
		function isWhitespace(c) {
			return c === " " || c === "\n" || c === "\r" || c === "	";
		}
		function isHex(c) {
			return c >= "0" && c <= "9" || c >= "a" && c <= "f" || c >= "A" && c <= "F";
		}
		/** Duplicate-install-safe JSON and immutable-value helpers. @module @deepseek-ai/dsh-util-values */
		/**
		* Mark an unreachable closed-union branch.
		* @param value - impossible value; an unhandled typed variant fails at the call site.
		* @param context - optional switch-site label included in the failure message.
		* @returns never; a runtime value that escaped its type always throws.
		*/
		function assertNever(value, context) {
			const rendered = JSON.stringify(value) ?? String(value);
			throw new Error(`unreachable variant${context ? ` in ${context}` : ""}: ${rendered}`);
		}
		var SIMPLE_ESCAPES, CONTENT_ESCAPE;
		var init_lib$2 = __esmMin((() => {
			SIMPLE_ESCAPES = {
				"\"": "\"",
				"\\": "\\",
				"/": "/",
				b: "\b",
				f: "\f",
				n: "\n",
				r: "\r",
				t: "	"
			};
			CONTENT_ESCAPE = /[\\\u0000-\u001f]/u;
			(class PartialArguments {
				/** The view of a call with no arguments available. */
				static EMPTY = PartialArguments.fromObject({});
				/**
				* View finished argument text without scanning it until a reader asks.
				* @param text - the complete argument JSON text.
				* @returns a sealed view.
				*/
				static fromText(text) {
					const view = new PartialArguments();
					view.append(text);
					view.sealed = true;
					return view;
				}
				/**
				* View an already parsed argument payload, such as a PTC dispatch object.
				* @param value - the parsed argument value.
				* @returns a sealed view; a non-object payload has no fields.
				*/
				static fromObject(value) {
					const view = new PartialArguments();
					view.object = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
					view.sealed = true;
					return view;
				}
				/**
				* The source: text so far or a parsed object, plus whether it can still grow.
				* These are the only enumerable fields, so two views over the same source
				* compare equal structurally however far each has been read.
				*/
				chunks = [];
				object;
				sealed = false;
				#ends = [];
				#size = 0;
				#consumed = 0;
				#mode = "root";
				#escape = false;
				#keyStart = 0;
				#keyEscaped = false;
				#key = "";
				#current = null;
				#nestedEnds = [];
				#nestedInString = false;
				#invalidAt;
				#invalidValue = false;
				#entries = /* @__PURE__ */ new Map();
				#order = [];
				#reads = /* @__PURE__ */ new Map();
				/** Whether this view rejects further appends; does not scan text or register reads. */
				get isSealed() {
					return this.sealed;
				}
				/** Whether indexing or a content read found invalid JSON; unread value contents are not validated. */
				get invalid() {
					this.scan();
					return this.#mode === "invalid" || this.#invalidValue;
				}
				/**
				* Retain streamed argument text without scanning or comparing observed answers.
				* @param fragment - the text following every fragment appended before.
				*/
				append(fragment) {
					if (this.sealed) throw new Error("PartialArguments: cannot append to a sealed view");
					if (fragment.length === 0) return;
					this.chunks.push(fragment);
					this.#size += fragment.length;
					this.#ends.push(this.#size);
				}
				/**
				* Reconcile a streamed prefix with authoritative complete text without joining the fragments.
				* @param text - the final argument text, which replaces missing or conflicting deltas.
				* @returns this view sealed with its caches retained when every character matches; otherwise a new sealed view.
				*/
				settle(text) {
					if (this.object !== void 0 || text.length !== this.#size) return PartialArguments.fromText(text);
					let offset = 0;
					for (const chunk of this.chunks) {
						if (!text.startsWith(chunk, offset)) return PartialArguments.fromText(text);
						offset += chunk.length;
					}
					this.chunks = text.length === 0 ? [] : [text];
					this.#ends = text.length === 0 ? [] : [text.length];
					this.sealed = true;
					return this;
				}
				/**
				* Compare observed answers and advance their publication baseline. Unread views remain unscanned.
				* @returns whether any observed answer changed since its first read or the preceding refresh.
				*/
				refresh() {
					if (this.#reads.size === 0) return false;
					this.scan();
					let changed = false;
					let completions = false;
					for (const read of this.#reads.values()) {
						if (read.completion) {
							completions = true;
							continue;
						}
						changed = this.refreshRead(read) || changed;
					}
					if (completions) {
						for (const read of this.#reads.values()) if (read.completion) changed = this.refreshRead(read) || changed;
					}
					if (this.sealed) this.#reads.clear();
					return changed;
				}
				refreshRead(read) {
					const now = read.answer();
					if (Object.is(now, read.last)) return false;
					read.last = now;
					return true;
				}
				/**
				* Check whether no further fields can arrive.
				* @returns whether the outer object closed, indexing failed, or the view is sealed; unread values are not validated.
				*/
				closed() {
					return this.remember("closed", "", () => this.closedNow());
				}
				/**
				* List discovered fields in first-appearance order.
				* @returns top-level keys seen so far, in first-appearance order.
				*/
				keys() {
					return this.remember("keys", "", () => this.keysNow(), (keys) => keys.length);
				}
				/**
				* Check whether a top-level field has appeared.
				* @param key - argument name.
				* @returns whether the field has appeared (a string opened or another value began).
				*/
				has(key) {
					return this.remember("has", key, () => this.hasNow(key));
				}
				/**
				* Check whether a field's closing delimiter has arrived, without validating its contents.
				* @param key - argument name.
				* @returns whether its delimiter arrived and no content reader has reported an error for this value.
				*/
				complete(key) {
					return this.remember("complete", key, () => this.completeNow(key));
				}
				/**
				* Read string length without materializing its text.
				* @param key - argument name.
				* @param options - change granularity for a streaming string.
				* @returns decoded UTF-16 length of the string field so far; undefined when absent or not a string.
				*/
				stringLength(key, options) {
					const step = Math.max(1, Math.floor(options?.step ?? 1));
					const offset = options?.offset ?? 0;
					return this.remember(`length:${step}:${offset}`, key, () => this.lengthNow(key), (length) => length === void 0 ? void 0 : Math.ceil((length + offset) / step));
				}
				/**
				* Check a string against a decoded UTF-16 length limit without materializing it.
				* @param key - argument name.
				* @param maxLength - decoded UTF-16 limit, floored to at least zero.
				* @returns whether the string is longer than the limit; false when absent or not a string.
				*/
				stringExceeds(key, maxLength) {
					const limit = Math.max(0, Math.floor(maxLength));
					return this.remember(`exceeds:${limit}`, key, () => (this.lengthNow(key, limit + 1) ?? 0) > limit);
				}
				/**
				* Read a decoded string, including a streaming prefix.
				* @param key - argument name.
				* @returns the string field's decoded text so far; undefined when absent or not a string.
				*/
				text(key) {
					return this.remember("text", key, () => this.textNow(key));
				}
				/**
				* Read at most the first decoded UTF-16 units of a string.
				* @param key - argument name.
				* @param maxLength - maximum decoded UTF-16 length, floored to at least one.
				* @returns the bounded string prefix; undefined when absent or not a string.
				*/
				textPrefix(key, maxLength) {
					const limit = Math.max(1, Math.floor(maxLength));
					return this.remember(`prefix:${limit}`, key, () => this.textPrefixNow(key, limit));
				}
				/**
				* Read a completed non-string argument.
				* @param key - argument name.
				* @returns the parsed non-string value once it closed; undefined while open, absent, or a string.
				*/
				value(key) {
					return this.remember("value", key, () => this.valueNow(key));
				}
				/** Answer a question and, on a streaming view, remember it for change detection. */
				remember(kind, key, read, comparison) {
					this.scan();
					const result = read();
					if (!this.sealed) {
						const id = `${kind}/${key}`;
						if (!this.#reads.has(id)) this.#reads.set(id, {
							completion: kind === "complete",
							answer: comparison === void 0 ? read : () => comparison(read()),
							last: comparison === void 0 ? result : comparison(result)
						});
					}
					return result;
				}
				closedNow() {
					return this.sealed || this.#mode === "closed" || this.#mode === "invalid";
				}
				keysNow() {
					return this.object === void 0 ? this.#order : Object.keys(this.object);
				}
				hasNow(key) {
					return this.object === void 0 ? this.#entries.has(key) : Object.hasOwn(this.object, key);
				}
				completeNow(key) {
					if (this.object !== void 0) return Object.hasOwn(this.object, key);
					const entry = this.#entries.get(key);
					return entry !== void 0 && entry.end >= 0 && (entry.kind === "string" ? entry.invalidAt === void 0 : !entry.invalid);
				}
				lengthNow(key, limit = Number.POSITIVE_INFINITY) {
					if (this.object !== void 0) {
						const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
						return typeof field === "string" ? field.length : void 0;
					}
					const entry = this.#entries.get(key);
					if (entry?.kind !== "string") return void 0;
					if (entry.text !== void 0 && entry.text.at === entry.end) return entry.text.length;
					const read = entry.length ??= {
						at: entry.start,
						length: 0,
						text: ""
					};
					this.readString(entry, read, limit, false);
					return read.length;
				}
				textNow(key) {
					if (this.object !== void 0) {
						const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
						return typeof field === "string" ? field : void 0;
					}
					const entry = this.#entries.get(key);
					if (entry?.kind !== "string") return void 0;
					if (entry.text === void 0 && entry.end >= 0 && entry.needsDecoding && entry.invalidAt === void 0) {
						let text;
						try {
							text = JSON.parse(`"${this.slice(entry.start, entry.end)}"`);
						} catch (_error) {}
						if (text !== void 0) entry.text = {
							at: entry.end,
							length: text.length,
							text
						};
					}
					const read = entry.text ??= {
						at: entry.start,
						length: 0,
						text: ""
					};
					this.readString(entry, read, Number.POSITIVE_INFINITY, true);
					return read.text;
				}
				textPrefixNow(key, maxLength) {
					if (this.object !== void 0) {
						const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
						return typeof field === "string" ? field.slice(0, maxLength) : void 0;
					}
					const entry = this.#entries.get(key);
					if (entry?.kind !== "string") return void 0;
					const prefixes = entry.prefixes ??= /* @__PURE__ */ new Map();
					let read = prefixes.get(maxLength);
					if (read === void 0) {
						read = {
							at: entry.start,
							length: 0,
							text: ""
						};
						prefixes.set(maxLength, read);
					}
					this.readString(entry, read, maxLength, true);
					return read.text;
				}
				valueNow(key) {
					if (this.object !== void 0) {
						if (!Object.hasOwn(this.object, key)) return void 0;
						const field = this.object[key];
						return typeof field === "string" ? void 0 : field;
					}
					const entry = this.#entries.get(key);
					if (entry?.kind !== "value" || entry.end < 0 || entry.invalid) return void 0;
					if (entry.parsed === void 0) try {
						entry.parsed = JSON.parse(this.slice(entry.start, entry.end));
					} catch (_error) {
						entry.invalid = true;
						this.#invalidValue = true;
					}
					return entry.parsed;
				}
				chunkAt(at) {
					let low = 0;
					let high = this.#ends.length;
					while (low < high) {
						const mid = low + high >>> 1;
						if (this.#ends[mid] <= at) low = mid + 1;
						else high = mid;
					}
					return low;
				}
				/** Materialize only a requested range, never the cumulative source. */
				slice(start, end) {
					if (start >= end) return "";
					const first = this.chunkAt(start);
					const last = this.chunkAt(end - 1);
					const base = first === 0 ? 0 : this.#ends[first - 1];
					if (first === last) return this.chunks[first].slice(start - base, end - base);
					const parts = [this.chunks[first].slice(start - base)];
					for (let i = first + 1; i < last; i++) parts.push(this.chunks[i]);
					parts.push(this.chunks[last].slice(0, end - this.#ends[last - 1]));
					return parts.join("");
				}
				readString(entry, read, limit, materialize) {
					const end = Math.min(entry.end < 0 ? this.#consumed : entry.end, entry.invalidAt ?? Number.POSITIVE_INFINITY, this.#invalidAt ?? Number.POSITIVE_INFINITY);
					if (!entry.needsDecoding) {
						const length = Math.min(end - read.at, limit - read.length);
						if (length <= 0) return;
						if (materialize) read.text += this.slice(read.at, read.at + length);
						read.at += length;
						read.length += length;
						return;
					}
					let chunkIndex = this.chunkAt(read.at);
					while (read.at < end && read.length < limit) {
						const base = chunkIndex === 0 ? 0 : this.#ends[chunkIndex - 1];
						const chunk = this.chunks[chunkIndex];
						const remaining = chunk.slice(read.at - base, Math.min(chunk.length, end - base));
						const boundary = remaining.search(CONTENT_ESCAPE);
						const length = Math.min(boundary < 0 ? remaining.length : boundary, limit - read.length);
						if (length > 0) {
							if (materialize) read.text += remaining.slice(0, length);
							read.at += length;
							read.length += length;
							if (read.at === base + chunk.length) chunkIndex++;
							continue;
						}
						const type = remaining.length > 1 ? remaining[1] : read.at + 1 < end ? this.chunks[chunkIndex + 1][0] : void 0;
						let decoded;
						let width = 2;
						if (remaining[0] === "\\" && type === void 0 && entry.end < 0) return;
						if (remaining[0] === "\\" && type === "u") {
							const hex = this.slice(read.at + 2, Math.min(end, read.at + 6));
							let valid = true;
							for (let i = 0; i < hex.length; i++) if (!isHex(hex[i])) valid = false;
							if (valid) {
								if (hex.length < 4 && entry.end < 0) return;
								if (hex.length === 4) decoded = String.fromCharCode(Number.parseInt(hex, 16));
							}
							width = 6;
						} else if (remaining[0] === "\\" && type !== void 0) decoded = SIMPLE_ESCAPES[type];
						if (decoded === void 0) {
							entry.invalidAt = read.at;
							this.#invalidValue = true;
							return;
						}
						if (materialize) read.text += decoded;
						read.length++;
						read.at += width;
						while (chunkIndex < this.chunks.length && read.at >= this.#ends[chunkIndex]) chunkIndex++;
					}
				}
				/** Locate new field ranges without decoding or parsing their contents. */
				scan() {
					if (this.object !== void 0 || this.#consumed === this.#size) return;
					for (let i = this.chunkAt(this.#consumed); i < this.chunks.length && this.#invalidAt === void 0; i++) {
						const pending = this.chunks[i];
						const base = i === 0 ? 0 : this.#ends[i - 1];
						for (let index = this.#consumed - base; index < pending.length && this.#mode !== "invalid"; index++) {
							if (this.#mode === "string" || this.#mode === "nested" && this.#nestedInString) {
								const end = this.stringBoundary(pending, index);
								this.#consumed += end - index;
								index = end;
								if (index === pending.length) break;
							}
							this.step(pending[index], this.#consumed);
							this.#consumed++;
						}
					}
				}
				/** Only raw quotes and their preceding backslash runs can terminate a string. */
				stringBoundary(fragment, start) {
					let at = start;
					while (true) {
						const quote = fragment.indexOf("\"", at);
						const end = quote < 0 ? fragment.length : quote;
						if (this.#mode === "string") {
							const entry = this.#current;
							if (!entry.needsDecoding && CONTENT_ESCAPE.test(fragment.slice(at, end))) entry.needsDecoding = true;
						}
						let slashStart = end;
						while (slashStart > at && fragment[slashStart - 1] === "\\") slashStart--;
						const escaped = (end - slashStart) % 2 === 1 !== (slashStart === at && this.#escape);
						this.#escape = quote < 0 && escaped;
						if (quote < 0 || !escaped) return end;
						at = quote + 1;
					}
				}
				step(c, at) {
					switch (this.#mode) {
						case "root":
							if (isWhitespace(c)) return;
							if (c === "{") {
								this.#mode = "key-or-end";
								return;
							}
							this.fail();
							return;
						case "key-or-end":
							if (isWhitespace(c)) return;
							if (c === "}") {
								this.#mode = "closed";
								return;
							}
							if (c === "\"") {
								this.beginKey(at);
								return;
							}
							this.fail();
							return;
						case "key-only":
							if (isWhitespace(c)) return;
							if (c === "\"") {
								this.beginKey(at);
								return;
							}
							this.fail();
							return;
						case "key":
							this.stepKey(c, at);
							return;
						case "colon":
							if (isWhitespace(c)) return;
							if (c === ":") {
								this.#mode = "value";
								return;
							}
							this.fail();
							return;
						case "value":
							this.beginValue(c, at);
							return;
						case "string": {
							const entry = this.#current;
							entry.end = at;
							this.#current = null;
							this.#mode = "comma-or-end";
							return;
						}
						case "scalar":
							this.stepScalar(c, at);
							return;
						case "nested":
							this.stepNested(c, at);
							return;
						case "comma-or-end":
							if (isWhitespace(c)) return;
							if (c === ",") {
								this.#mode = "key-only";
								return;
							}
							if (c === "}") {
								this.#mode = "closed";
								return;
							}
							this.fail();
							return;
						case "closed":
							if (isWhitespace(c)) return;
							this.fail();
							return;
						/* v8 ignore next 2 -- scan() stops stepping once the view is invalid. */
						case "invalid": return;
						/* v8 ignore next 2 -- Every scanner mode has a handler above. */
						default: assertNever(this.#mode);
					}
				}
				fail() {
					this.#invalidAt = this.#consumed;
					this.#mode = "invalid";
					this.#current = null;
				}
				beginKey(at) {
					this.#mode = "key";
					this.#keyStart = at + 1;
					this.#keyEscaped = false;
					this.#escape = false;
				}
				stepKey(c, at) {
					if (c < " ") {
						this.fail();
						return;
					}
					if (this.#escape) {
						this.#escape = false;
						return;
					}
					if (c === "\\") {
						this.#escape = true;
						this.#keyEscaped = true;
						return;
					}
					if (c !== "\"") return;
					const raw = this.slice(this.#keyStart, at);
					if (this.#keyEscaped) try {
						this.#key = JSON.parse(`"${raw}"`);
					} catch (_error) {
						this.fail();
						return;
					}
					else this.#key = raw;
					this.#mode = "colon";
				}
				open(entry) {
					if (!this.#entries.has(this.#key)) this.#order.push(this.#key);
					this.#entries.set(this.#key, entry);
					this.#current = entry;
				}
				beginValue(c, at) {
					if (isWhitespace(c)) return;
					if (c === "\"") {
						this.open({
							kind: "string",
							start: at + 1,
							end: -1,
							needsDecoding: false,
							invalidAt: void 0,
							length: void 0,
							text: void 0,
							prefixes: void 0
						});
						this.#escape = false;
						this.#mode = "string";
						return;
					}
					if (c === "}" || c === "," || c === ":" || c === "]") {
						this.fail();
						return;
					}
					this.open({
						kind: "value",
						start: at,
						end: -1,
						parsed: void 0,
						invalid: false
					});
					if (c === "{" || c === "[") {
						this.#mode = "nested";
						this.#nestedEnds = [c === "{" ? "}" : "]"];
						this.#nestedInString = false;
						this.#escape = false;
						return;
					}
					this.#mode = "scalar";
				}
				stepScalar(c, at) {
					if (c !== "," && c !== "}" && !isWhitespace(c)) return;
					this.closeValue(at);
					this.#mode = c === "," ? "key-only" : c === "}" ? "closed" : "comma-or-end";
				}
				stepNested(c, at) {
					if (this.#nestedInString) {
						this.#nestedInString = false;
						return;
					}
					if (c === "\"") {
						this.#nestedInString = true;
						return;
					}
					if (c === "{" || c === "[") {
						this.#nestedEnds.push(c === "{" ? "}" : "]");
						return;
					}
					if (c === "}" || c === "]") {
						if (this.#nestedEnds.pop() !== c) {
							this.fail();
							return;
						}
						if (this.#nestedEnds.length === 0) {
							this.closeValue(at + 1);
							this.#mode = "comma-or-end";
						}
					}
				}
				closeValue(end) {
					const entry = this.#current;
					entry.end = end;
					this.#current = null;
				}
			});
		}));
		// ../../web-kit/contracts/src/modifierSubcards.ts
		init_lib$2();
		Object.values({
			agent: "agent",
			user: "user",
			imported: "imported"
		});
		// ../../web-kit/contracts/src/benchStage.ts
		/** The LIVE run-media spelling. */
		const RUN_MEDIA_PREFIX$1 = "/melite-media/runs";
		/** The spelling that died with the gateway app. Still SERVED forever
		*  (the media route mounts both names) and healed on every write
		*  here — nothing new is ever written dead, and nothing stored ever
		*  breaks. */
		const LEGACY_RUN_MEDIA_PREFIX$1 = "/v1/assets/runs";
		/** The run-media prefix a path addresses, or null when it addresses
		*  none (the caller leaves such a value verbatim — this is a rewrite,
		*  never a filter). */
		function runMediaPrefixOf$1(value) {
			if (value === "/melite-media/runs" || value.startsWith("/melite-media/runs/")) return RUN_MEDIA_PREFIX$1;
			if (value === "/v1/assets/runs" || value.startsWith("/v1/assets/runs/")) return LEGACY_RUN_MEDIA_PREFIX$1;
			return null;
		}
		/** THE ONE SPELLING: a run-media path in any spelling becomes the
		*  live one. Everything else — a local file, an https URL, a $spell,
		*  a run-relative name — rides verbatim. */
		function canonicalRunMediaUrl$1(value) {
			const prefix = runMediaPrefixOf$1(value);
			if (prefix === null || prefix === "/melite-media/runs") return value;
			return RUN_MEDIA_PREFIX$1 + value.slice(prefix.length);
		}
		/** THE HOST-PATH MIRROR (the agent-slot preview burn, 2026-11-12: the
		*  operator put an image into a card's image input slot and the square
		*  painted the browser's broken-image glyph): melite_view hands an
		*  agent BOTH lanes — `url` (the browser's /melite-media/runs/… URL)
		*  and `host` (the same artifact's path under the estate's output
		*  tree on the host). An agent that patches the HOST spelling into a
		*  slot holds a real, run-stageable value (resolveArtifactFile accepts
		*  absolute paths inside the output root) that no <img> can fetch —
		*  isImageUrl passes any root-relative path with an image tail, so the
		*  glyph burned. The run dir's OWN name (the run-id grammar) is the
		*  one coordinate both lanes share: a host path carrying a run-id
		*  segment names the same bytes the media route serves, so the display
		*  rewrites it to that URL. DISPLAY ONLY — the param keeps the host
		*  path verbatim (the currency law); a path that addresses no run
		*  media, an already-serving media URL (both spellings —
		*  canonicalRunMediaUrl owns those), and every scheme-ful or
		*  protocol-relative value ride untouched (null). */
		function runHostMediaUrl$1(value) {
			if (!value.startsWith("/") || value.startsWith("//")) return null;
			if (runMediaPrefixOf$1(value) !== null) return null;
			const segs = value.split("/");
			for (let i = 0; i < segs.length - 1; i++) {
				if (!RUN_ID_RE$1.test(segs[i])) continue;
				return "/melite-media/runs/" + segs.slice(i).map(encodeURIComponent).join("/");
			}
			return null;
		}
		["prove", "nance"].join("");
		const RUN_ID_RE$1 = /^run-[0-9a-f]+-[A-Za-z0-9_-]+$/;
		// src/ui/studio/projection.ts
		/**
		* projection.ts — the h3 tenant's owner-currency projection (PURE
		* MOVE from src/client/index.ts, 2026-10-27, the one-truth currency
		* completion: the tenant speaks StageViewOwnerProps and projects
		* its CardStage internally — the adapter is a pass-through, no
		* second contract at the boundary). Every line below the export is
		* verbatim from the adapter; the harvest shape law (named map, flat
		* list, gallery, stage url, junk refused) is unchanged.
		*/
		function recordOf$1(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
		}
		function isWindowName(name) {
			return /(?:^|[/_])h3_t4_w\d+_\d+_\.mp4$/i.test(name) || /^video_w\d+_/.test(name);
		}
		function videoUrlOf(artifacts, assetUrls, direct, allowWindow = false) {
			const rows = Object.entries(artifacts).filter((entry) => {
				const [name, url] = entry;
				return typeof url === "string" && url !== "" && refGenreOf(name, url) === "video";
			});
			const film = rows.find(([name, url]) => /(?:^|[/_])h3_t4_film(?:_[a-z0-9][a-z0-9-]*)?_\d+_\.mp4$/i.test(name) || /h3_t4_film(?:_[a-z0-9][a-z0-9-]*)?_\d+_\.mp4(?:$|[?#])/i.test(url));
			if (film !== void 0) return film[1];
			if (typeof direct === "string" && direct !== "" && refGenreOf("", direct) === "video") return direct;
			const named = rows.find(([name]) => allowWindow || !isWindowName(name));
			if (named !== void 0) return named[1];
			return assetUrls.find((url) => refGenreOf("", url) === "video") ?? "";
		}
		/** THE ONE PER-ENTRY HARVEST LAW (the rail-law audit, 2026-10-31:
		* this law was owned twice — here and a drift copy in StudioPreview
		* with a different priority order and no error arm — one owner now).
		* One raw history entry → one row, or null when it holds no video:
		* the named artifact map (film lead, windows allowed), then a
		* directly-named video url (either the raw `url` key or an
		* already-harvested row's `video` key), then the flat assetUrls; an
		* absent status with a present error folds to 'failed'.
		*
		* @param value one raw history entry (row.history, metadata.history,
		* or an already-harvested H3HistoryRow).
		* @returns the normalized row, or null when no video survives. */
		function historyEntryOf(value) {
			const entry = recordOf$1(value);
			const video = videoUrlOf(recordOf$1(entry["artifacts"]), Array.isArray(entry["assetUrls"]) ? entry["assetUrls"].filter((url) => typeof url === "string") : [], typeof entry["url"] === "string" ? entry["url"] : typeof entry["video"] === "string" ? entry["video"] : "", true);
			if (video === "") return null;
			const runId = typeof entry["runId"] === "string" ? entry["runId"] : typeof entry["run_id"] === "string" ? entry["run_id"] : void 0;
			const error = typeof entry["error"] === "string" ? entry["error"] : "";
			const status = typeof entry["status"] === "string" ? entry["status"] : error !== "" ? "failed" : void 0;
			const duration = typeof entry["durationSec"] === "number" ? entry["durationSec"] : void 0;
			const at = typeof entry["at"] === "number" ? entry["at"] : void 0;
			return {
				...runId !== void 0 ? { runId } : {},
				...status !== void 0 ? { status } : {},
				...at !== void 0 ? { at } : {},
				...duration !== void 0 ? { durationSec: duration } : {},
				video
			};
		}
		/** One source list → deduped rows, newest-first, estate cap 12 (the
		*  dedupe key is the run id, else the video url). */
		function historyRowsFrom(sources) {
			const rows = [];
			for (const value of sources) {
				const row = historyEntryOf(value);
				if (row !== null) rows.push(row);
			}
			const seen = /* @__PURE__ */ new Set();
			return rows.filter((entry) => {
				const key = entry.runId ?? entry.video;
				if (seen.has(key)) return false;
				seen.add(key);
				return true;
			}).slice(0, 12);
		}
		function historyRows(row, result, metadata) {
			const sources = [];
			if (Array.isArray(row["history"])) {
				sources.push(result);
				sources.push(...row["history"]);
			}
			const legacy = metadata["history"];
			if (Array.isArray(legacy)) sources.push(...legacy);
			return historyRowsFrom(sources);
		}
		/** The studio's history read (THE ONE OWNER, rail-law audit
		*  2026-10-31): the stage's own two history sources — the harvested
		*  result.metadata.history and the stage-level history list —
		*  through the same per-entry law, dedupe, and cap the contract's
		*  harvest rides. The preview imports THIS; no second harvest face.
		*
		* @param stage the projected document stage.
		* @returns the deduped history rows (newest first, cap 12). */
		function stageHistoryRows(stage) {
			const sources = [];
			const metadataHistory = stage.result?.metadata?.history;
			if (Array.isArray(metadataHistory)) sources.push(...metadataHistory);
			if (Array.isArray(stage.history)) sources.push(...stage.history);
			return historyRowsFrom(sources);
		}
		function harvestResult(row, base) {
			const result = recordOf$1(row["result"]);
			const artifacts = { ...base?.artifacts ?? {} };
			const gallery = Array.isArray(result["gallery"]) ? result["gallery"] : [];
			for (const entry of gallery) {
				const item = recordOf$1(entry);
				const name = typeof item["name"] === "string" ? item["name"] : "";
				const url = typeof item["url"] === "string" ? item["url"] : "";
				if (name !== "" && url !== "") artifacts[name] = url;
			}
			const assetUrls = base?.assetUrls ?? [];
			const video = videoUrlOf(artifacts, assetUrls, result["url"]);
			if (video !== "") artifacts["video"] = video;
			else if (artifacts["video"] !== void 0 && refGenreOf("video", artifacts["video"]) !== "video") delete artifacts["video"];
			const rawMetadata = result["metadata"];
			const metadata = {
				...base?.metadata ?? {},
				...recordOf$1(rawMetadata)
			};
			const census = recordOf$1(row["run_artifacts"]);
			if (Object.keys(census).length > 0) metadata["run_artifacts"] = census;
			const history = historyRows(row, result, metadata);
			if (history.length > 0) metadata["history"] = history;
			const heroUrl = typeof result["url"] === "string" && result["url"].trim() !== "" ? result["url"] : base?.url;
			return {
				assetUrls,
				artifacts,
				metadata,
				...heroUrl === void 0 ? {} : { url: heroUrl },
				...base?.durationSec === void 0 ? {} : { durationSec: base.durationSec },
				...base?.gallery === void 0 ? {} : { gallery: base.gallery },
				...base?.motionPreviews === void 0 ? {} : { motionPreviews: base.motionPreviews }
			};
		}
		/**
		* The tenant's owner-currency projection: the bench host's
		* StageViewOwnerProps become the document stage (params IS the
		* document) plus the read-only upstream stages. The write channel
		* needs no projection — onSave IS owner.onPatch, 1:1.
		*
		* @param owner the bench host's StageViewOwnerProps for this stage.
		* @returns the projected CardStage and the upstream CardStages.
		*/
		function projectH3StageViewProps(owner) {
			return {
				stage: projectStageView$1(owner, {
					genre: "video",
					result: harvestResult
				}),
				upstreams: projectUpstreamStages$1(owner)
			};
		}
		// src/ui/studio/StudioPreview.tsx
		/** THE SEAT-HELD LAW LINE (the dictionary's own bound, audit-blessed):
		*  the run-history chip's hover narrates its run (id, status, wall
		*  time) with live values — one of a kind, so the wording lives here,
		*  never in the dictionary. Rides a call (opaque to the copy census,
		*  as any locale lookup is). No `: string` return annotation on
		*  purpose: the census descends explicit string returns in .tsx; the
		*  concatenation infers string. */
		function historyTitleLine(h) {
			return h.runId + " · " + (h.status ?? "?") + " · " + (h.durationSec ?? "?") + "s" + (h.at ? " · " + (/* @__PURE__ */ new Date(h.at * 1e3)).toLocaleString() : "");
		}
		/** Preview pane: final cut + window tiles + run history (lines 3928–4061).
		* Chrome rides the shared kit (2026-09-07): preview PaneHeader +
		* EmptyState (the aspirational TimelinePreview twin is deleted; this
		* pane is the one preview).
		*
		*  Behavior-neutral wiring (the ONLY edit in the whole split): the inline
		*  `onDuration={(sec) => setFilmDurSec(sec)}` is now the `onDuration` prop —
		*  the tenant passes the identical closure. The `running` prop is threaded
		*  explicitly (unlike the aspirational TimelinePreview sibling, which
		*  derives it from stage.status — that derivation can transiently disagree
		*  with the shell's live run flag, so this pane keeps the prop).
		*
		*  THE HISTORY READ HAS ONE OWNER (rail-law audit, 2026-10-31): the
		*  run-history chips ride projection.ts's stageHistoryRows — the
		*  same per-entry law, dedupe, and cap the contract harvest rides.
		*  A second harvest face lived here until 2026-10-31 (priority
		*  drift: direct-over-film; no error arm) — the wall
		*  (studio-harvest-one-truth.spec.tsx) refuses its return. */
		function StudioPreview({ stage, running, filmstrip, filmRef, filmMap, frameIdx, barTotal, fps, handleFilmTime, handlePlayingChange, onDuration }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				"data-testid": "tl-filmstrip",
				"data-running": running ? "true" : void 0,
				className: studio_module_css_default.filmBox,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.PaneHeader, {
						variant: "preview",
						title: studioCopy.previewTitle,
						meta: studioCopy.previewFramesMeta(barTotal, fps)
					}),
					(() => {
						const hist = stageHistoryRows(stage);
						if (!hist?.length) return null;
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							"data-testid": "tl-run-history",
							className: studio_module_css_default.histRow,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.runsTitle(hist.length) }), hist.slice(0, 8).map((h, i) => {
								const word = (h.status ?? "").toLowerCase();
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
									href: h.video,
									target: "_blank",
									rel: "noreferrer",
									title: historyTitleLine(h),
									className: studio_module_css_default.histChip,
									children: [
										RUN_STATUS_WORDS$1.has(word) && statusOf$1(word) === "done" ? "✓" : "×",
										" ",
										studioCopy.historyChipLabel((h.runId ?? "run").replace(/^run-/, "").slice(0, 8), h.durationSec ?? "?")
									]
								}, h.runId ?? i);
							})]
						});
					})(),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.heroRow,
						children: [
							filmstrip.final && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								"data-testid": "tl-final-cut",
								className: studio_module_css_default.finalCut,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FilmPlayer, {
									ref: filmRef,
									src: filmstrip.final,
									className: studio_module_css_default.player,
									"data-testid": "tl-film-player",
									onTime: handleFilmTime,
									onPlayingChange: handlePlayingChange,
									onDuration
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: studio_module_css_default.cutBar,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Clapperboard, {
											className: studio_module_css_default.cutIcon,
											"aria-hidden": true
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.finalCutTitle }),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: studio_module_css_default.cutTime,
											children: studioCopy.cutTimeLabel((frameIdx / (filmMap?.fps ?? (fps > 0 ? fps : 24))).toFixed(2), frameIdx, barTotal)
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
											href: filmstrip.final,
											target: "_blank",
											rel: "noreferrer",
											className: studio_module_css_default.cutOpen,
											children: studioCopy.openAction
										})
									]
								})]
							}),
							!filmstrip.final && filmstrip.windows.map((w) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								"data-testid": "tl-window-tile",
								"data-window": w.name,
								title: w.name,
								className: studio_module_css_default.winTile,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("video", {
									src: w.url,
									muted: true,
									playsInline: true,
									preload: "metadata",
									controls: true,
									className: studio_module_css_default.winVid
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: studio_module_css_default.winName,
									title: w.name,
									children: /_w(\d+)_/.exec(w.name)?.[1] != null ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
										studioCopy.windowTileWord,
										" ",
										/_w(\d+)_/.exec(w.name)[1]
									] }) : w.name
								})]
							}, w.name)),
							!filmstrip.windows.length && !filmstrip.final && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.EmptyState, {
								icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Clapperboard, {
									className: studio_module_css_default.emptyGlyph,
									"aria-hidden": true
								}),
								title: studioCopy.previewEmpty,
								hint: studioCopy.previewEmptyHint
							})
						]
					})
				]
			}) });
		}
		// src/ui/studio/refUtils.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*
		* NO RE-EXPORT SHIM since the rail-law audit's H6 (2026-10-31): this
		* file briefly re-exported timelineContract's normalizeDeclaredRefs/
		* refGenreOf/splitRefList while every consumer imported the contract
		* directly — a bypassed door. This module owns only what it owns:
		* the upload spec, the foreign-URL refusal literal, the declared
		* short name, and the LinkArtifact type.
		*/
		const REF_UPLOAD_SPEC = {
			image: {
				accept: "image/*",
				maxMb: 20,
				note: "≤20 MB"
			},
			video: {
				accept: "video/*",
				maxMb: 24,
				note: "≤24 MB"
			},
			audio: {
				accept: "audio/*",
				maxMb: 16,
				note: "≤16 MB"
			}
		};
		/** THE FOREIGN-URL REFUSAL (the upload audit's M1, 2026-10-26; ONE
		*  literal since the rail-law audit's H2, 2026-10-31 — it lived as
		*  three seat-local spellings): a picked URL that is not this run's
		*  artifact committed VERBATIM and died later at the run's refs
		*  resolution. Every seat — anchor, buckets, strip lanes — refuses
		*  the identical gesture with the identical words. */
		const FOREIGN_URL_REFUSAL = "that URL is not in this run's artifacts — pick a run artifact or upload a file";
		/** (operator 2026-11-05: "I CAN'T EVEN USE AN IMAGE FROM MEDIA" —
		*  the estate's OWN media library is not a foreign seat.) A picked
		*  source the estate media service itself serves (/melite-media/runs
		*  or the legacy /v1/assets/runs spelling, with or without an
		*  origin) is legal currency at every pick door: it commits in its
		*  canonical live spelling and the estate's media heal resolves it
		*  at the run. Everything else http(s) that is not this run's
		*  artifact stays refused (the M1 law).
		* @param v the picked source, any spelling.
		* @returns the canonical run-media chip, or null when foreign. */
		function estateMediaChip(v) {
			if (!v.startsWith("/") && !/^https?:\/\//i.test(v)) return null;
			const path = v.replace(/^https?:\/\/[^/]+/i, "");
			if (runMediaPrefixOf$1(path) === null) return null;
			return canonicalRunMediaUrl$1(path);
		}
		/** THE UPLOAD COMMIT CHECK (one law since the rail-law audit's square
		*  gap follow-through, 2026-10-31 — the genre gate + cap + read error
		*  lived as seat-local spellings at the anchor and the buckets): the
		*  same gate, the same words, at every source seat.
		* @param file the OS-picked or dropped file.
		* @param kind the lane's genre (the accept family).
		* @returns the visible refusal when the file fails the gate, else null. */
		function refUploadError(file, kind) {
			if (!file.type.startsWith(`${kind}/`)) return `wrong file type (${file.type || "unknown type"}) — expected ${kind}/*`;
			if (file.size > REF_UPLOAD_SPEC[kind].maxMb * 1024 * 1024) return `file too large (max ${REF_UPLOAD_SPEC[kind].maxMb} MB)`;
			return null;
		}
		/** The read arm's one spelling — a failed readAsDataURL at any seat. */
		const REF_READ_ERROR = "could not read that file";
		/** THE DISPLAY TRANSLATION, ONE SPELLING (2026-11-04, the stale-✕
		*  cure): a committed source is a ctx-key NAME (the wire law — the
		*  estate re-resolves names each run) or a data: URL; the square
		*  displays the SERVABLE url. This is the display half only — the
		*  param keeps its name verbatim (the currency law). It lived as
		*  three seat-local `startsWith("data:") ? v : map.get(v) ?? v`
		*  closures (anchor, guides, keyframes, buckets); one spelling now,
		*  because a map miss must degrade to the HELD face (the raw name,
		*  detach armed) at every seat alike — a divergence here is exactly
		*  the seat that painted PLUS over a full slot.
		* @param v the committed source (a ctx-key name or a data: URL).
		* @param nameToUrl the artifact index's NAME → servable url map.
		* @returns the data: URL verbatim, the mapped url, else the raw
		*  value (held — the square's held face carries it). */
		function displaySource(v, nameToUrl) {
			if (v.startsWith("data:")) return v;
			return nameToUrl.get(v) ?? v;
		}
		/** A POSIX absolute HOST path — real, run-stageable transport currency
		*  the browser cannot resolve against the web origin (the spelling the
		*  agent's construct lands). Served estate paths never start with
		*  these roots. */
		const ABSOLUTE_HOST_PATH = /^\/(?:home|Users|root|mnt|media|opt|srv|tmp|var)\//;
		/** THE SERVABLE DECLARED FACE (the operator's broken-images burn,
		*  2026-11-15): the display URL a declared chip may paint, or null
		*  when the value is real transport currency that no <img> can fetch.
		*  Resolution mirrors the card-base square: an estate upload path
		*  renders from the assets door, a run-id host path heals to the media
		*  route, a plain served value rides verbatim — and an absolute host
		*  path resolves to nothing (the chip paints its held face instead).
		* @param url the declared value, verbatim.
		* @returns the servable display URL, or null for a non-servable value.
		*/
		function declaredServableUrl(url) {
			const hostMedia = runHostMediaUrl$1(url);
			return (0, _melite_card_base_client.estateInputUrl)(url) ?? (hostMedia !== null && (0, _melite_card_base_client.isImageUrl)(url) ? hostMedia : null) ?? ((0, _melite_card_base_client.isImageUrl)(url) && !ABSOLUTE_HOST_PATH.test(url) ? url : null);
		}
		/** Short display name for a declared URL (last path segment) — the
		* full URL rides the title. */
		function declaredShortName(url) {
			const path = url.split("?")[0];
			const tail = path.slice(path.lastIndexOf("/") + 1);
			return tail === "" ? url : tail;
		}
		/** (2026-11-06, the lane-add parity law) the image-row filter for the
		*  keyframe add doors' From-media arm (THE DEP LAW: module scope, one
		*  identity forever — the provider's modal effect keys on the
		*  function's identity; an inline arrow re-fires it into the freeze).
		*  A data: IMAGE chip rides too (the chip law): its mime spelling
		*  carries no dot-extension, so the regex alone would starve the door
		*  of legal currency. */
		const IMAGE_ROW_RE = /\.(png|jpe?g|webp|gif|bmp|avif)(\?|$)/i;
		const loadImageMedia = async (_kind, signal) => {
			return (await (0, _melite_card_base_client.fetchMediaLibrary)("all", signal)).filter((r) => r.url.startsWith("data:image/") || IMAGE_ROW_RE.test(r.url) || IMAGE_ROW_RE.test(r.name));
		};
		/** (2026-11-06) the keyframe add doors' shared commit spine — estate
		*  media canonical, the run's own artifact URLs, data: chips ride
		*  verbatim; foreign URLs refuse. ONE spelling: the rail subview's
		*  add door and the lane head's add door judge identically.
		*  @returns the image value to commit, or the refusal's words. */
		function classifyImageSrc(src, byUrl) {
			if (src.startsWith("data:")) return { image: src };
			const media = estateMediaChip(src);
			if (media !== null) return { image: media };
			const name = byUrl.get(src);
			if (name !== void 0) return { image: name };
			return { refusal: FOREIGN_URL_REFUSAL };
		}
		/** (D1, operator 2026-11-06: "keyframe image insert must shrink-to-fit
		*  into the movie, never clipped") THE CONTAIN MATH — pure, one
		*  spelling, judged on its own: scale a (sw,sh) source DOWN to fit a
		*  (tw,th) target (never up), centered, transparent pad on the
		*  mismatch axis. The engine composites the pin into the film; an
		*  off-aspect pin gets COVER-cropped there — this fit letterboxes it
		*  client-side so nothing is ever clipped.
		*  @returns the draw rect (dx,dy,dw,dh) on the tw×th canvas. */
		function fitRect(sw, sh, tw, th) {
			const scale = Math.min(tw / sw, th / sh, 1);
			const dw = sw * scale;
			const dh = sh * scale;
			return {
				dx: (tw - dw) / 2,
				dy: (th - dh) / 2,
				dw,
				dh
			};
		}
		/** (D1) THE CANVAS RIDER — the browser face of the same law: decode
		*  the source, draw it via fitRect onto a tw×th canvas, return the
		*  PNG data: URL. SAME-ASPECT sources return VERBATIM (no re-encode,
		*  no generation loss); a source that cannot decode (CORS-blocked,
		*  dead URL, a test env without Image) also returns verbatim — the
		*  fit is a courtesy the commit never depends on.
		*  (2026-10-16, THE AUTORIZE CURE — operator: "YOU DID NOT FIX THE
		*  AUTORIZE ON THE KEYFRAME"): the old data:-only gate starved the
		*  PICKER arms — From media and From flow commit URLs, the fit never
		*  ran, and the engine COVER-CROPPED every off-aspect pick (chopped
		*  fingers) while the file-drop arm alone fitted. The rider now
		*  decodes EVERY browser-renderable source — data:, http(s), and
		*  rooted estate paths — and only bare artifact NAMES ride verbatim
		*  (no origin, no decode: the engine resolves them, and a decode
		*  attempt would hang a loaderless source forever).
		*  crossOrigin anonymous keeps the canvas drawable for cross-origin
		*  artifacts; a tainted/undecodable source still falls to the
		*  verbatim catch (the courtesy law).
		*  @returns the fitted data: URL, or src unchanged. */
		const fitImageToAspect = async (src, tw, th) => {
			if (tw <= 0 || th <= 0 || !/^(data:|https?:|\/)/.test(src)) return src;
			try {
				const img = await Promise.race([new Promise((resolve, reject) => {
					const el = new Image();
					el.crossOrigin = "anonymous";
					el.onload = () => {
						resolve(el);
					};
					el.onerror = () => {
						reject(/* @__PURE__ */ new Error("decode failed"));
					};
					el.src = src;
				}), new Promise((_, reject) => {
					setTimeout(() => {
						reject(/* @__PURE__ */ new Error("decode stalled"));
					}, 700);
				})]);
				const sw = img.naturalWidth;
				const sh = img.naturalHeight;
				if (sw <= 0 || sh <= 0) return src;
				if (Math.abs(sw / sh - tw / th) < tw / th * .005) return src;
				const canvas = document.createElement("canvas");
				canvas.width = tw;
				canvas.height = th;
				const ctx = canvas.getContext("2d");
				if (ctx === null) return src;
				const r = fitRect(sw, sh, tw, th);
				ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);
				return canvas.toDataURL("image/png");
			} catch {
				return src;
			}
		};
		/** (E7, KF-A(1), keyframes-audio journey audit — plan row 84) THE
		*  KEYFRAME PIN'S COMMIT SPINE: classifyImageSrc judges the currency,
		*  then the fit runs on the committed value BEFORE the pin lands —
		*  one spelling for the pick arms' two-step (classify → fit) so the
		*  fit law cannot be reordered out of any door.
		*
		*  THE NAME ARM'S FIT STORY: a byUrl-resolved artifact NAME is engine
		*  currency that cannot decode client-side (fitImageToAspect rides it
		*  verbatim), so an off-aspect pick landing on that arm used to commit
		*  an unfittable bare name — the engine cover-cropped it and no client
		*  arm could ever fit it again. Here the fit runs on the SERVABLE URL
		*  the pick arrived as, and a real fit canonicalizes the commit to its
		*  fitted data: URL — the unfittable bare name dies at this seam.
		*  Where the fit rides verbatim (same-aspect, decode loss, no decode
		*  env) the name IS the commit: the courtesy law — the commit never
		*  depends on the fit.
		*  @param src the picked source, any spelling.
		*  @param byUrl the artifact index's servable url → ctx-key name map.
		*  @param tw the film's target width.
		*  @param th the film's target height.
		*  @returns the image value to commit (fitted where the fit is real),
		*  or the refusal's words. */
		const commitKeyframePinImage = async (src, byUrl, tw, th) => {
			const got = classifyImageSrc(src, byUrl);
			if ("refusal" in got) return got;
			const fitted = await fitImageToAspect(got.image, tw, th);
			if (fitted !== got.image) return { image: fitted };
			if (got.image !== src && estateMediaChip(src) === null) {
				const urlFit = await fitImageToAspect(src, tw, th);
				if (urlFit !== src) return { image: urlFit };
			}
			return got;
		};
		/** (E7, KF-A(2), keyframes-audio journey audit — plan row 85) THE
		*  REOPEN/REFIT SEAM: the fit law applied to a PERSISTED pin, not
		*  only to a pick. A saved off-aspect pin (a pre-fit doc, a name
		*  commit, a legacy spelling) used to re-render unfitted forever —
		*  the only cure was re-picking. Every persisted spelling rides the
		*  same law here:
		*  — data: and rooted/origin-qualified estate media fit directly; a
		*    legacy spelling heals to its canonical chip even when the fit
		*    rides verbatim (nothing stored ever breaks — benchStage);
		*  — a bare artifact NAME resolves through the index's name → url map
		*    and fits off the servable URL: a real fit hands back the fitted
		*    data: URL (the doc heals off the unfittable name), an
		*    unresolvable or non-fitting name rides verbatim (engine
		*    currency; the courtesy law);
		*  — "" stays "" (the imageless pin is KF-C's own law, not this
		*    seam's).
		*  @param image the persisted pin source, any spelling.
		*  @param byName the artifact index's ctx-key name → servable url map.
		*  @param tw the film's target width.
		*  @param th the film's target height.
		*  @returns the refit value to re-render (and write back), or the
		*  input verbatim when no fit is real. */
		const refitKeyframePinImage = async (image, byName, tw, th) => {
			if (image === "") return "";
			const canonical = estateMediaChip(image) ?? image;
			const fitted = await fitImageToAspect(canonical, tw, th);
			if (fitted !== canonical) return fitted;
			if (canonical !== image) return canonical;
			const url = byName.get(image);
			if (url === void 0 || url === image) return image;
			const source = estateMediaChip(url) ?? url;
			const nameFit = await fitImageToAspect(source, tw, th);
			return nameFit !== source ? nameFit : image;
		};
		studioCopy.knobSteps, studioCopy.knobDenoise, studioCopy.knobSampler, studioCopy.knobScheduler, studioCopy.knobShiftVideo, studioCopy.knobShiftAudio, studioCopy.knobSlaSparsity, studioCopy.knobSlaBlockSize, studioCopy.knobSlaMinSeqLen, studioCopy.knobSlaDenseLastSteps, studioCopy.knobSlaProtectAudio, studioCopy.knobSlaStabilizeMotion, studioCopy.knobSlaRefProtection, studioCopy.knobSlaDenseBackend, studioCopy.knobSlaDenseSteps, studioCopy.knobSlaFullPrecAccum, studioCopy.knobSharpen, studioCopy.knobSharpenMethod, studioCopy.knobSharpenStrength, studioCopy.knobSharpenRadius, studioCopy.knobSharpenNoiseGate, studioCopy.knobSharpenIterations, studioCopy.knobInterpolate, studioCopy.knobInterpModel, studioCopy.knobInterpMultiplier, studioCopy.knobWindowLength;
		/**
		* Convert a legacy audio_stem artifact name into a positioned clip at
		* frame 0. The caller owns the async duration probe (Audio metadata)
		* for precise dur_frames — this gives a visible 4-second fallback that
		* corrects on probe completion. Exported so tests can exercise the pure
		* conversion logic without mounting the full component.
		*/
		function stemToClip(stemSrc, fps, id) {
			const name = stemSrc.includes("/") ? stemSrc.split("/").pop() : stemSrc;
			return {
				id: id ?? `aclip-stem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
				name,
				src: stemSrc,
				start_frame: 0,
				dur_frames: Math.round(4 * (typeof fps === "number" && fps > 0 ? fps : 24)),
				gain: 1
			};
		}
		/** The retired Layer A spellings → the card's wire names (hydration
		* migrates; serialization writes only the wire names). The lora knob
		* pair maps through the mod bag: a legacy lora_name resolves to a
		* catalog id when the filename matches, else drops with a warning
		* (it was decorative anyway — compose never read it). */
		const LEGACY_LAYERA_KEY = {
			...LEGACY_KNOB_KEY,
			rtx_vsr_enabled: "sr_switch",
			h3_ref_image_size: "ref_image_size"
		};
		/** H3 prompt style (Layer B ✨): rewrite ONE model call's prompt into
		* the cinematic MiniMax-H3 dialect. One call = ONE continuous shot
		* (cuts are CALL boundaries — never describe a cut inside a call);
		* concrete camera + subject + action + environment language, present
		* tense, duration-aware, no meta ("prompt", "video of") noise. */
		const H3_ENHANCE_SYSTEM = [
			"You rewrite video-generation prompts for the MiniMax H3 model.",
			"One prompt describes ONE continuous camera shot — never describe cuts, transitions, or editing inside a prompt.",
			"Style rules: present tense; concrete cinematic camera language (dolly, crane, handheld, static tripod, orbit); named subject with visible physical detail; specific action beats that fit the shot's duration; environment, lighting and atmosphere; film-stock or lens texture where it helps.",
			"Keep the original subject, intent, and any proper nouns exactly. Do not invent new characters or change the story.",
			"Length: 2-4 flowing sentences, dense but not padded. No lists, no headings, no meta-commentary.",
			"Output STRICT JSON exactly: {\"positive\": \"<the rewritten prompt>\", \"negative\": \"\"} — nothing else outside the JSON."
		].join(" ");
		/** The beat's guide kinds — the planner's KEYFRAME_KINDS, in the lane /
		* panel order. Colors: image = blue, clip = amber, audio = violet. */
		/** The call-attached guide slots the compose actually reads.
		*  `clip` and `audio` LEFT THIS LIST (2026-10-16, audit 3f0b7c1a
		*  ui-truth-gap #3): neither had a compose reader (no node consumes
		*  a per-call clip or audio source — the reference bus and the D-M-E
		*  audio lanes own conditioning), yet both round-tripped through
		*  hydration and rode CALL_KEYS admission, and `call.audio` painted
		*  a speaker dot on the strip: UI truth with an engine-deaf wire.
		*  The image guide survives (it IS the t4r anchor). */
		const GUIDE_KINDS = ["image"];
		/** The fresh-card document: ONE window 0→90 — the t4_open draft
		* budget . The canvas IS the film: the readout shows
		* 3.8 s and 3.8 s renders. A user authoring a longer window rides
		* the UNIFORM SPAN GATE (2026-09-25): writes snap to the grid and a
		* reversed/crossed write refuses at the mutation seat — the
		* starter's 0→90 survives because it is grid-exact. Used only when
		* params carry no valid calls (never authored, or legacy malformed). */
		const STARTER_CALLS = [{
			text: "A single shot — describe the action, camera, and mood.",
			start_frame: 0,
			end_frame: 90
		}];
		/** The three guide lanes — the keyframe kinds of the planner
		* (video_plan.KEYFRAME_KINDS), in lane order. Colors sit apart from the
		* prompt cycle and from each other: image = blue, clip = amber, audio =
		* violet. */
		const VIDEO_TIMELINE_TRACKS = [{
			uuid: "image",
			name: studioCopy.imageGuideLane,
			track_type: "keyframe",
			color: [
				86,
				140,
				245
			],
			height_scale: .6
		}];
		/** Defined-wins layer merge (the family-gate derivation input,
		*  2026-11-06): the settled stage params (calls, keyframes, the
		*  declared ref surface) overlaid with the layer's STATED keys. A
		*  plain spread would let the layer's undefined holes erase the
		*  base's seats and mis-derive the family (t4_open for a t4r doc —
		*  the exact lie the gate exists to kill). Shared by the rail's
		*  omitFields gate and the commit seam's family reseat (useShownDoc's
		*  commit — the mount heal dissolved with B2): one merge, one truth.
		*  The layer's domain is any doc layer object (LayerA included —
		*  an interface carries no index signature, so the callers pass the
		*  layer bare, never through a Record cast). */
		function mergeDocLayers(base, layer) {
			const out = { ...base ?? {} };
			for (const [k, v] of Object.entries(layer)) if (v !== void 0 && v !== "") out[k] = v;
			return out;
		}
		// src/editDecl.ts
		/**
		* editDecl.ts — THE EDIT DECLARATION'S CLIENT-SAFE SEAT.
		*
		* THE SEAM (the client-bundle purity gate, 2026-11-09): the edit
		* row's rail projection must read the declaration's own field rows
		* — a hand-copied roster would drift while the declaration moved —
		* but the card module (EDIT_MOD's home) imports the compose plane
		* (schema builders, schemastery), and a client value-import of it
		* refuses the client bundle. THE DECLARATION DATA therefore lives
		* here, in a leaf with NO imports: the card seats EDIT_MOD.fields
		* on EDIT_FIELDS (one spelling, the card stays the SSOT), and the
		* studio rail derives its projection from the SAME rows the card
		* serves — the internal/visible_when law judged at the
		* declaration, never re-typed beside it.
		*/
		/** The edit door's declared field rows — the single spelling the
		*  card serves and the rail projects. Pure data; the card owns the
		*  law these rows carry (internal = admitted, never the operator's
		*  face; visible_when = the posture guards the form shows). */
		const EDIT_FIELDS = [
			{
				name: "source_clip",
				group: "Source & Window",
				label: "Source clip",
				type: "file",
				media: "video",
				default: "",
				tooltip: "The clip the edit rides. Binds ONE staged leaf: the VHS window loader + the core LoadVideo both read it by staged name, and the timeline reads it back off the native VIDEO wire."
			},
			{
				name: "carry",
				group: "Source & Window",
				label: "Carry (all seams)",
				type: "boolean",
				default: true,
				tooltip: "THE SPLIT LAW (the one concept the edit door adds): ON (the default) the edit runs the WHOLE film — segments split on the source film's own timeline and each continues from the last frame of the previous, joined with the derived AV-legal overlap (39/90/141/192/243 frames — the engine's law, never typed). OFF cuts the joins: each segment stands alone. Frame arithmetic (window_start/window_length) is the expert override, never the agent's job — typing it wrong repaired 90 of 243 frames once (run-e79f3b304e4b)."
			},
			{
				name: "edit_prompt",
				group: "Source & Window",
				label: "Edit prompt",
				type: "text",
				default: "",
				tooltip: "The edit action text — what the masked region or frame should become (agent-composed, user-confirmed; rides the reference-video prompt seat — no in-graph describer ever rewrites your words)."
			},
			{
				name: "mask_source",
				group: "Mask",
				columns: 3,
				label: "Mask source",
				type: "select",
				default: "region",
				options: [
					{
						value: "region",
						label: "Region — per-frame SAM3 track"
					},
					{
						value: "whole-frame",
						label: "Whole frame — nothing held"
					},
					{
						value: "static-png",
						label: "Static PNG — one staged mask"
					},
					{
						value: "video",
						label: "Video — your own per-frame mask"
					}
				],
				tooltip: "WHERE the edit lands: a per-frame SAM3 track of a free-text region (the per-frame door — a moving subject stays masked frame by frame), the whole frame (an all-white mask, nothing held), ONE staged PNG (the track run's pixel-max union is the recommended bridge — the chain resizes it to its own geometry, so the file's own shape never matters), or YOUR OWN mask video (a per-frame timeline — the track card's mask export is the ready-made one)."
			},
			{
				name: "region_prompt",
				group: "Mask",
				label: "Region prompt",
				type: "text",
				default: "",
				visible_when: "mask_source=region",
				tooltip: "The free-text SAM3 detection target naming the region — \"hands\", \"a person\", \"a face\", \"the leotard\" are param VALUES, never card kinds. The mask tracks every matching object frame by frame. RIDES ONLY the region mask source (refuses empty there). THE TEXT-CONDITIONED DOOR (defect board D-12): with mask_source \"region\", region_prompt selects the region by text; the edit prompt redraws inside it; no reference image is required unless the new content must be a specific person or a specific mark."
			},
			{
				name: "mask",
				group: "Mask",
				label: "Mask PNG",
				type: "image",
				default: "",
				visible_when: "mask_source=static-png",
				tooltip: "ONE staged PNG under the static-png mask source — the track run's pixel-max UNION is recommended (per-frame motion is the region source's own door). The chain decodes it off the red channel and RESIZES it to the plan geometry in-graph: the file's own resolution never has to match the clip."
			},
			{
				name: "mask_video",
				group: "Mask",
				label: "Mask video",
				type: "file",
				media: "video",
				default: "",
				visible_when: "mask_source=video",
				tooltip: "YOUR OWN per-frame mask staged as a video under the video mask source — the track card's mask export is the ready-made one, or any greyscale ride (white = edit, black = hold). The chain decodes it frame by frame and resizes it to its own geometry, then LENGTH-MATCHES it against the clip: a mask whose frame count differs from the clip's refuses before a single frame renders, naming both counts — restage the mask at the clip's own frame count (the track export already carries it)."
			},
			{
				name: "mask_grow",
				group: "Mask",
				label: "Mask grow px",
				type: "number",
				visible_when: "mask_source!=whole-frame",
				default: 16,
				min: 0,
				max: 96,
				step: 1,
				tooltip: "Pixels the mask grows before the edit (seam ring protection; 0 edits exactly the detected region — the grow-0 seam test). UNITS (defect board D-10): px at the EDIT geometry — the plan's resolution tier (e.g. 768×1344), never the latent and never the output upscale; to transfer a setting between resolutions, scale by the same px-per-short-side ratio (grow 8 at 768 short side ≈ grow 12 at 1152). Thin structures (handles, caps) lost to a coarse track grow here first."
			},
			{
				name: "mask_blur",
				group: "Mask",
				label: "Mask blur px",
				type: "number",
				visible_when: "mask_source!=whole-frame",
				default: 0,
				min: 0,
				max: 48,
				step: 1,
				tooltip: "Edge softness of the grown mask (blur radius): 0 is a hard edge, a few px feathers the boundary into the hold. UNITS (defect board D-10): px at the EDIT geometry — the plan's resolution tier, applied after the grow; same px-per-short-side transfer rule as mask_grow."
			},
			{
				name: "detection_threshold",
				group: "Mask",
				label: "Detection threshold",
				type: "number",
				visible_when: "mask_source=region",
				default: .5,
				min: 0,
				max: 1,
				step: .01,
				tooltip: "The SAM3 text-detection score threshold (lower finds more objects, noisier masks; higher only the confident ones)."
			},
			{
				name: "reference",
				group: "Identity & Polish",
				columns: 3,
				label: "Identity anchors",
				type: "select",
				default: "self",
				options: [{
					value: "self",
					label: "Source clip itself — repair posture"
				}, {
					value: "still+mannequin",
					label: "Still + mannequin — swap posture"
				}],
				tooltip: "WHO the edit keeps — the enum is self | still+mannequin (\"still\" alone is not a posture: a stated still seat is read only under still+mannequin, never as a value of this dial): the source clip on its own reference seat (the identity anchor is the person already in the frame — zero new pixels), or a replacement still + a mannequin video (the still anchors appearance; the mannequin is the MOTION CARRIER — any video clip may be bound, the source clip itself is a valid mannequin when the motion is already in the shot, no track run required; the still must show the person WEARING the target — a garment alone hallucinates the uncovered body, the outfit-swap burn)."
			},
			{
				name: "still",
				group: "Identity & Polish",
				label: "Replacement still",
				type: "image",
				default: "",
				visible_when: "reference=still+mannequin",
				tooltip: "The replacement still under the still+mannequin anchors (the R2V ref_images seat + the plan's geometry anchor — the person wearing the target look). The still should be photoreal when the source is photoreal; a stylized still transfers garments and colour, not identity (a cel face cannot map onto a photoreal head — the run completes, the face stays the source's)."
			},
			{
				name: "mannequin",
				group: "Identity & Polish",
				label: "Mannequin video",
				type: "file",
				media: "video",
				visible_when: "reference=still+mannequin",
				default: "",
				tooltip: "The mannequin video under the still+mannequin anchors (the R2V ref_videos seat — motion the still cannot carry). The mannequin is the MOTION CARRIER: any video clip may be bound; the source clip itself is a valid mannequin when the motion is already in the shot. A track-card run is one source of a mannequin, never a requirement — no provisioning step exists."
			},
			{
				name: "denoise",
				group: "Identity & Polish",
				label: "Denoise",
				type: "number",
				default: .32,
				min: .05,
				max: 1,
				step: .01,
				tooltip: "The edit pole: partial (0.05–0.5 is the repair window) holds the unmasked region AND its sound; 1 re-renders the masked side whole (the keep_audio dial rides only here). Whole-frame × self at >= 0.8 is the identity boil and refuses — anchor the identity or use the reshoot door."
			},
			{
				name: "keep_audio",
				group: "Identity & Polish",
				label: "Keep source audio",
				type: "boolean",
				default: true,
				tooltip: "ON: the source soundtrack rides the edit unchanged. OFF (full denoise only): the soundtrack is generated fresh with the edit — a partial pass never drops it (the hold is the point)."
			},
			{
				name: "refine",
				group: "Identity & Polish",
				label: "Refine pass",
				type: "boolean",
				default: false,
				visible_when: "chain_run=null",
				tooltip: "THE FOURTH DIAL — the refine switch: ON adds the learned second pass to THIS chain (the 3D-conv latent upscale + the low-sigma refine pass ride the edit's OWN latents — same run, no re-encode of a saved clip; partial denoise only). THE ONE-DIAL LAW: unstated seats derive the posture — whole-frame mask, self anchors, denoise 0.32, 56 f windows at scale ≥ 2 — so {refine: true} alone IS the 2x upscale of any staged video (an outside clip rides the same source seat; no run id, no pattern). State a seat only to override; blank prompt is lawful (the pass asks no action)."
			},
			{
				name: "scale",
				group: "Identity & Polish",
				label: "Refine scale",
				type: "number",
				default: 2,
				visible_when: "refine=true",
				min: 1,
				max: 4,
				step: .05,
				tooltip: "RIDES ONLY the refine pass (inert when refine is off): the learned upscaler's multiplier — 1 is the same-size sharpening pass (the capacity cure), 2 the classic second pass. A >=2x window past the measured OOM (5.875 s = 141f) refuses naming both cures."
			},
			{
				name: "continuation",
				group: "Identity & Polish",
				label: "Continuation",
				type: "boolean",
				default: false,
				visible_when: "chain_run=null",
				tooltip: "THE CONTINUATION SWITCH: ON turns this edit into an EXTEND — fresh full-denoise seconds appended to the source's last frame (the forced seam: anything new develops from it frame by frame, never appears whole), joined with the prior into one film. Rides the blank mask + self anchors + denoise 1 (each refused loud otherwise)."
			},
			{
				name: "extend_seconds",
				group: "Identity & Polish",
				label: "Extend seconds",
				type: "number",
				default: 2.33,
				visible_when: "continuation=true",
				min: .91,
				max: 432.29,
				step: .01,
				tooltip: "RIDES ONLY the continuation (inert when off): seconds appended — a single window lands on the engine grid at 24fps (22+17k frames; 2.33s = 56f, 15.08s = 362f the largest single window); above 362f the door joins N uniform windows under the 39f context overlap, exact delivery or a refusal naming the neighbors (ceiling 432.29s). audio_clips rows ride the extension when it is ONE window: the line is pinned, spoken and mixed over the appended seconds (count start_frame from the first appended frame; a row past the end refuses)."
			},
			{
				name: "window_prompts",
				group: "Identity & Polish",
				label: "Window prompts",
				type: "text",
				default: "",
				visible_when: "continuation=true",
				tooltip: "THE PER-WINDOW ROSTER (optional): one prompt per line, exactly one line per window in the film — window i rides line i, so an N-window extend states N lines. ABSENT (or empty) the one extend_prompt serves EVERY window (the default law). A wrong line count or a blank line refuses, naming both numbers. The roster is the figure-count lever multi-window extends were missing (the same figure twice at two scales); the calls card's per-call text is the same control on the film. Per-window seeds stay the engine's own derivation (base_seed) — this seat is prompts only."
			},
			{
				name: "chain_run",
				group: "Identity & Polish",
				label: "Prior chain run",
				type: "chain-run",
				default: "",
				width: 2,
				advanced: true,
				placeholder: "Empty = a fresh edit — or pick a finished run for the 2x resume",
				tooltip: "The RESUME shortcut: re-render a finished run at 2x from its saved latents, zero re-encode. No run id? Leave empty and flip the Refine pass dial instead."
			},
			{
				name: "segment_crf",
				group: "Identity & Polish",
				label: "Segment CRF",
				type: "number",
				default: 18,
				min: 0,
				max: 51,
				step: 1,
				visible_when: "chain_run!=null",
				internal: true,
				tooltip: "The H.264 quality of the persisted HQ scene segments the resumed run re-encodes (the adapter's own seat; 18 is its default). Rides only the upscale posture — a fresh edit never states it."
			},
			{
				name: "window_start",
				group: "Source & Window",
				label: "Window start (frames)",
				type: "number",
				default: 0,
				min: 0,
				max: 1e5,
				step: 1,
				internal: true,
				tooltip: "Frames (at the film clock, 24 fps) to skip before the edit window — 0 starts at the clip head."
			},
			{
				name: "window_length",
				group: "Source & Window",
				label: "Window length (frames)",
				type: "number",
				default: 0,
				min: 0,
				max: 1e5,
				step: 1,
				internal: true,
				tooltip: "Frames in the edit window — 0 runs to the end of the clip. A stated length must land on the engine grid 22+17k (56, 73, 90, 107, 124, 141…; off-grid refuses naming the nearest legal value) because the plan snap and the tracked mask must cut the same frames. The design window is 2.33 s = 56f (the 2 s class rung)."
			},
			{
				name: "seed",
				label: "Plan seed",
				type: "number",
				default: 0,
				min: 0,
				max: 4294967295,
				step: 1,
				advanced: true,
				tooltip: "The chain plan base_seed (the reference runs 0; the sampler seed stays the doc seed)."
			},
			{
				name: "steps",
				label: "Plan steps",
				type: "number",
				default: 6,
				min: 1,
				max: 30,
				step: 1,
				advanced: true,
				tooltip: "The chain plan default_steps (reference 6; the sampler steps stay the doc marriage)."
			},
			{
				name: "clip_seconds",
				group: "Identity & Polish",
				label: "Clip seconds",
				type: "number",
				default: 6,
				min: 2.5,
				max: 15,
				step: .1,
				internal: true,
				refine_2x_min: 2.33,
				tooltip: "The plan clip_seconds (reference 6) — the render budget the window is cut within; the plan node's own widget band [2.5, 15] is the law. THE REFINE-2X RELAX (defect board D-4): under refine + scale ≥ 2 the floor relaxes to the 56 f rung 2.33 s — the memory limit is a property of the PASS (the 2x ceiling), the band of the SEAT; outside that posture the plan node's own 2.5 floor binds."
			},
			{
				name: "overlap_frames",
				group: "Identity & Polish",
				label: "Overlap frames",
				type: "number",
				default: 39,
				min: 0,
				max: 243,
				step: 1,
				internal: true,
				tooltip: "INTERNAL (the expert override, admitted but never served): the carry join boundary. The engine accepts exactly 0 (cut) or 39/90/141/192/243 (the AV-continuity law); anything else is refused before a single frame renders. Unstated — the default — derives 39 under carry: true, 0 under carry: false."
			},
			{
				name: "resolution",
				label: "Plan resolution",
				type: "select",
				default: "auto",
				advanced: true,
				options: [
					{
						value: "auto",
						label: "auto — the film’s own tier (derived; never a cross-regime join)"
					},
					{
						value: "480p",
						label: "480p — quick preview"
					},
					{
						value: "576p",
						label: "576p"
					},
					{
						value: "736p",
						label: "736p — reference default"
					},
					{
						value: "768p",
						label: "768p"
					},
					{
						value: "1080p",
						label: "1080p — ~2.5× slower, needs much more memory"
					}
				],
				tooltip: "The plan resolution tier (reference '736p')."
			}
		];
		/** Evaluate one edit field's visible_when guards against the entry
		*  the row rides — the grammar the served form renders (guards
		*  joined by `&`, `key=value`, `!=` negation, `|`-sets), spelled
		*  once at the declaration's owner so the rail judges the same
		*  conditions the form shows for the SAME entry. THE NULL-IS-UNSET
		*  LAW (the canonical grammar, spec.ts fieldVisible): the literal
		*  `null` matches the UNSET face (absent/empty), so
		*  `chain_run=null` holds when no prior run is stated.
		*  @param guard the field's declared visible_when ("key=value&…")
		*  @param entry the edit bag's first entry (the sibling values)
		*  @returns true when every guard holds */
		function editGuardHolds(guard, entry) {
			for (const clause of guard.split("&")) {
				const g = clause.trim();
				const negated = g.includes("!=");
				const eq = g.indexOf("=");
				const key = g.slice(0, negated ? eq - 1 : eq).trim();
				const want = g.slice(eq + 1).split("|").map((v) => v.trim());
				const val = String(entry[key] ?? "");
				const hit = want.some((w) => w === "null" ? val === "" : w === val);
				if (negated ? hit : !hit) return false;
			}
			return true;
		}
		/** THE RAIL PROJECTION (operator 2026-11-09, the pasted timeline
		*  DOM: the edit commission row printed "window_start 0 ·
		*  window_length 0 · clip_seconds 6 · overlap_frames 39 ·
		*  segment_crf 18 · scale 2 · extend_seconds 2.33" — the frame
		*  dialect and posture-dead seats under the row's label, while the
		*  one concept the edit door adds, the carry split, had no seat at
		*  all). Saved edit entries carry STAMPED DEFAULTS for every
		*  field, so printing every scalar reads as if the run rode all of
		*  them. This projection derives the row from EDIT_FIELDS at
		*  runtime — never a hand-copied roster: an `internal` row never
		*  reaches the rail (admitted at the compose door, never the
		*  operator's seat), and a visible_when-guarded row reaches it
		*  only when its guards hold (scale prints only under refine=true,
		*  extend_seconds only under continuation=true — a seat the run
		*  does not read never prints as if it rode). Undeclared scalar
		*  keys the entry still carries append last — the no-silent-drop
		*  law: state the drift, never hide it. `carry` is skipped here;
		*  the rail's own lead seat states the split in the compose
		*  door's words.
		*  @param entry the edit bag's first entry
		*  @returns the seats the run reads, declaration order */
		function editRailSeats(entry) {
			const out = [];
			const declared = /* @__PURE__ */ new Set();
			for (const row of EDIT_FIELDS) {
				const name = typeof row["name"] === "string" ? row["name"] : null;
				if (name === null || name === "carry") continue;
				declared.add(name);
				if (row["internal"] === true) continue;
				const guard = typeof row["visible_when"] === "string" ? row["visible_when"] : "";
				if (guard !== "" && !editGuardHolds(guard, entry)) continue;
				const value = entry[name];
				if (typeof value === "string") {
					const trimmed = value.trim();
					if (trimmed !== "") out.push({
						key: name,
						value: trimmed
					});
				} else if (typeof value === "number" && Number.isFinite(value)) out.push({
					key: name,
					value: String(value)
				});
				else if (value === true) out.push({
					key: name,
					value: "true"
				});
			}
			for (const [key, value] of Object.entries(entry)) {
				if (declared.has(key) || key === "carry") continue;
				if (typeof value === "string") {
					const trimmed = value.trim();
					if (trimmed !== "") out.push({
						key,
						value: trimmed
					});
				} else if (typeof value === "number" && Number.isFinite(value)) out.push({
					key,
					value: String(value)
				});
				else if (value === true) out.push({
					key,
					value: "true"
				});
			}
			return out;
		}
		// src/ui/studio/commissions.ts
		/**
		* commissions.ts — THE STUDIO'S MOD PROJECTION (§9 of the multiwindow
		* unification audit, 2026-11-12).
		*
		* THE BURN it answers (operator, live lane: "the UI that displays the
		* timeline and all the separate clips isn't updating. It looks
		* default, despite the AI agent using the card to string together
		* multiple clips with a mod"): the doc carried the commission, the
		* compose honored it, and the lane rendered as if nothing was armed —
		* the journey's UI hop was unwalled.
		*
		* THE LAW: a mod bag is ARMED when it is a non-empty ARRAY — the
		* card's own predicate (`Array.isArray && length > 0`); an absent bag
		* or an explicit empty array is the unused arm (the film composes and
		* renders byte-identically). This module derives what an armed bag
		* COMMISSIONS — kind, the seats its entry names, and, for the extend,
		* the window composition it will build — for the rail to draw. A
		* present NON-array or a non-object entry is armed-and-doomed at the
		* run door, so it draws a refusal row instead of a clean lane (the
		* burn class inverted: a doc that will refuse must never look fine).
		* It READS; it never writes, never defaults a seat, and never invents
		* a commission the doc does not carry.
		*
		* WHY A DERIVATION AND NOT A MIRROR: the bags live outside `LayerA`
		* and outside the studio's three write channels (calls, keyframes,
		* layerA). They are the agent's commissions, preserved across
		* open→save by the bench's merge-patch — so the rail projects the
		* durable row and holds no state of its own.
		*/
		/** Every mod bag the rail projects, in the card's own declaration
		*  order. The LoRAs joined on 2026-10-30 (F29): the bag reached the
		*  graph but no rail row existed, so the operator could not see the
		*  adapters at all — a bag the compose honors must have a row.
		*  refine + upscale joined on 2026-10-31 (audit
		*  2026-10-31-modpress-row-face): five of seven declared kinds had
		*  no row, so a refine/upscale-only row drew an EMPTY rail — its
		*  whole authored truth invisible beside the starter lie.
		*  `edit` joined on 2026-11-09 (THE READ-LIST COLLAPSE, the one-door
		*  law's UI half): `edit` is the CANONICAL bag — the spelling the
		*  one door's Add writes and the compose door reads. The legacy five
		*  after it are the door's translation for old documents; they ride
		*  the read list only so a legacy doc's armed bags still draw their
		*  rows (§9's law: a bag the compose honors must have a row) — the
		*  canonical bag rides FIRST because it is the one the current door
		*  authors. */
		const COMMISSION_KINDS = [
			"edit",
			"replace",
			"repair",
			"extend",
			"refine",
			"upscale",
			"reshoot",
			"loras"
		];
		/** One positioned window's placement in bar space (the frame-offset
		*  segments' tenant data, 2026-11-03): window k of a uniform
		*  composition starts k*(windowFrames − overlap) frames past the
		*  composition's own start — the overlap is the carry seam, the same
		*  constant the solver composed with (one spelling, the contract's
		*  own default).
		*  @param geometry the composition the door will build
		*  @param startAt the composition's first frame in bar space (the
		*  film's end for an extend — the extension appends)
		*  @returns one span per window, film order */
		function windowSpans(geometry, startAt) {
			const stride = geometry.windowFrames - 39;
			return Array.from({ length: geometry.windows }, (_v, k) => ({
				start: startAt + k * stride,
				frames: geometry.windowFrames
			}));
		}
		/** The frames-per-second the composition's seconds readout divides by
		*  (the film clock — the solver's own divisor). */
		const FILM_FPS = 24;
		/** Read one NON-EMPTY bag's single entry. The ARM predicate is the
		*  card's own (non-empty array, whatever the entry's shape); this
		*  helper only types an object entry, so a non-object entry stays
		*  armed and the caller marks it `bad-entry`.
		* @param bag the armed bag (the caller has already proven array + non-empty)
		* @returns the first entry when it is an object, else undefined */
		function bagEntry(bag) {
			const entry = bag[0];
			return typeof entry === "object" && entry !== null && !Array.isArray(entry) ? entry : void 0;
		}
		/** The seats an entry states, in the entry's own key order: strings
		*  verbatim, finite numbers stringified, booleans only when true
		*  (an unstated dial and a stated-false dial compose identically, so
		*  only the stated positive is news to the operator). Nested objects
		*  are skipped — a commission's seats are scalar by the bag law.
		* @param entry the bag's first entry
		* @returns the named seats */
		function seatsOf(entry) {
			const out = [];
			for (const [key, value] of Object.entries(entry)) if (typeof value === "string") {
				const trimmed = value.trim();
				if (trimmed !== "") out.push({
					key,
					value: trimmed
				});
			} else if (typeof value === "number" && Number.isFinite(value)) out.push({
				key,
				value: String(value)
			});
			else if (value === true) out.push({
				key,
				value: "true"
			});
			return out;
		}
		/** THE COMPOSITION PROJECTION (extend only): the same solver the
		*  compose door runs, so the rail draws the windows the run will
		*  actually build. A stated extension the solver refuses is NOT
		*  silently hidden — the rail shows the refusal as the commission's
		*  own note, so the operator sees the armed-and-doomed doc before
		*  pressing Run rather than a lane that looks fine.
		* @param entry the extend bag's first entry
		* @returns the composition, or the refusal's voice */
		function geometryOf(entry) {
			const seconds = entry.extend_seconds;
			if (typeof seconds !== "number" || !Number.isFinite(seconds)) return {};
			const frames = Math.round(seconds * FILM_FPS);
			if (frames <= 0) return {};
			try {
				if (frames <= 362) return { geometry: {
					windows: 1,
					windowFrames: assertGridLength(frames, "h3-timeline extend"),
					deliveredFrames: frames
				} };
				return { geometry: solveWindowComposition(frames, "h3-timeline extend") };
			} catch (err) {
				return { refusal: err instanceof Error ? err.message : String(err) };
			}
		}
		/** The edit row's LEAD seat — the carry split, the one concept the
		*  edit door adds (operator 2026-11-09: the row printed the frame
		*  dialect and never the split). `carry` ABSENT is ON (the compose
		*  door's own default), so the row states the split for EVERY doc:
		*  on names the whole-film run — segments split on the film's own
		*  timeline, each continuing from the last frame of the previous,
		*  joined at the derived AV-legal boundary; off names the cut
		*  joins. A non-boolean carry refuses at the compose door; the
		*  rail states that refusal instead of guessing (the geometryOf
		*  precedent: armed-and-doomed shows as itself).
		*  @param entry the edit bag's first entry
		*  @returns the carry seat, first on the row */
		function carrySeat(entry) {
			let carries;
			try {
				carries = entryCarries(entry);
			} catch (err) {
				return {
					key: "carry",
					value: `refuses — ${err instanceof Error ? err.message : String(err)}`
				};
			}
			return carries ? {
				key: "carry",
				value: "on — whole film, derived join"
			} : {
				key: "carry",
				value: "off — cut joins"
			};
		}
		/** Derive the doc's armed commissions, in the card's bag order.
		*  Disarmed bags contribute nothing — the rail's empty state is the
		*  honest "no commission" lane, never a placeholder row.
		* @param params the durable bench row (the doc's own params)
		* @returns one row per armed mod bag */
		function deriveCommissions(params) {
			const out = [];
			for (const kind of COMMISSION_KINDS) {
				const bag = params?.[kind];
				if (bag === void 0) continue;
				if (!Array.isArray(bag)) {
					out.push({
						kind,
						seats: [],
						note: "malformed"
					});
					continue;
				}
				if (bag.length === 0) continue;
				if (kind === "loras" || kind === "refine" || kind === "repair") {
					for (const row of bag) {
						const stacked = bagEntry([row]);
						out.push(stacked === void 0 ? {
							kind,
							seats: [],
							note: "bad-entry"
						} : {
							kind,
							seats: seatsOf(stacked)
						});
					}
					continue;
				}
				if (kind === "edit") {
					const editEntry = bagEntry(bag);
					out.push(editEntry === void 0 ? {
						kind,
						seats: [],
						note: "bad-entry"
					} : {
						kind,
						seats: [carrySeat(editEntry), ...editRailSeats(editEntry)]
					});
					continue;
				}
				const entry = bagEntry(bag);
				if (entry === void 0) {
					out.push({
						kind,
						seats: [],
						note: "bad-entry"
					});
					continue;
				}
				const commission = {
					kind,
					seats: seatsOf(entry)
				};
				if (kind === "extend") {
					const { geometry, refusal } = geometryOf(entry);
					if (geometry !== void 0) commission.geometry = geometry;
					if (refusal !== void 0) commission.refusal = refusal;
				}
				out.push(commission);
			}
			return out;
		}
		/** THE CALLS-READING KINDS (the mod-mode calls report, operator
		*  2026-11-14): the kinds whose film action READS the calls text —
		*  reshoot and loras ride the film action (reshoot's prompt is
		*  `"crossview. " + <call text>`), so the calls lane IS their run's
		*  prompt seat. Every other kind (replace, repair, extend, refine,
		*  upscale) composes from the bag entry alone and never reads a
		*  call's text — under those arms the calls lane is dormant. */
		const CALLS_READING_KINDS = ["reshoot", "loras"];
		/** Derive the calls lane's face from the armed commissions. THE
		*  EDIT BAG WINS UNCONDITIONALLY (queue 11 reopened 2026-11-08: the
		*  operator's real doc — edit + loras both armed — still drew the
		*  plain prompt face; their law carries no precedence clause:
		*  "WHEN YOU ADD THE MOD FOR VIDEO TO VIDEO, IT CHANGES THE TIMELINE
		*  BAR UNDER THE 'CALLS' SECTION", full stop). A reader beside the
		*  edit bag changes nothing the operator can see: the section IS
		*  the video-to-video face. With no edit armed, the prior law
		*  stands: a reader wins the prompt face (the run reads calls if
		*  any armed action does); with neither, the lane is dormant under
		*  the FIRST armed row's kind (the commission the hint names).
		* @param commissions the derived armed rows (deriveCommissions)
		* @returns the lane's face */
		function callsLaneFace(commissions) {
			if (commissions.find((c) => c.kind === "edit") !== void 0) return {
				face: "v2v",
				kind: "edit"
			};
			if (commissions.length === 0) return { face: "plain" };
			const reader = commissions.find((c) => CALLS_READING_KINDS.includes(c.kind));
			if (reader !== void 0) return {
				face: "prompt",
				kind: reader.kind
			};
			return {
				face: "dormant",
				kind: commissions[0].kind
			};
		}
		/** Whether a call's text is the studio's own starter placeholder
		*  verbatim (trimmed) — the one text every NON-PLAIN face stands
		*  down (dormant, v2v, AND the prompt seat — operator 2026-11-18:
		*  "WHY DO I SEE THIS PROMPT ON RESHOOT BY DEFAULT … THIS PROMPT
		*  THAT DOESN'T DO ANYTHING?"): the placeholder is the FILM route's
		*  view-state invitation, never operator content, so under any
		*  armed commission painting it is a lie about what the armed run
		*  reads or books.
		* @param text the call's text
		* @returns true only for the verbatim starter placeholder */
		function isStarterCallText(text) {
			return text.trim() === STARTER_CALLS[0].text;
		}
		// src/ui/studio/docGrid.ts
		/**
		* docGrid.ts — THE AUTHORING GRID (studio side, 2026-09-25).
		*
		* WHY THIS FILE EXISTS: the card's admission gate became UNIFORM
		* (`assertSpanGrid` — every window shape refuses an off-grid authored
		* span instead of silently re-framing it). A refusal-only card would
		* break the authoring surface: the bar drag, the span number inputs
		* and the call splitter all move frames by hand, and every one of them
		* used to hand the engine whatever the operator's pixel resolved to.
		* So the authoring boundary snaps, VISIBLY, to the same law the card
		* refuses against — the number inputs and the bar show the snapped
		* frames, and the card never has to repair a doc this surface built.
		*
		* THE LAW (one owner, imported from the card's own contract — no
		* duplicated constants):
		*   - a window generates 22+17k frames in [22,362];
		*   - a CARRIED window (i>0, non-cut) generates span+22, so its
		*     authored span must be 17k;
		*   - a FIRST or CUT window generates its span verbatim, so its
		*     authored span must be 22+17k;
		*   - calls TILE: every call starts where the previous one ended.
		*
		* The seam toggle re-frames by exactly 22 frames (a carried span
		* loses 22, a cut span gains 22) because both shapes cannot be legal
		* for one span — arithmetic, not policy. The operator sees the new end
		* frame in the input; nothing is repaired behind their back.
		*/
		/** The span editors' string→number parse: SpecAtom hands the RAW
		*  edit string (card-base atoms pass strings only, the no-coercion
		*  proof); an empty or non-finite edit is no edit. */
		function parseSpecNumber(v) {
			const t = v.trim();
			if (t === "") return void 0;
			const n = Number(t);
			return Number.isFinite(n) ? n : void 0;
		}
		/** The span seat's ONE narrowing of the atom grammar's unknown edit
		*  value into a frame write (both span inputs shared this guard
		*  inline before — the parallel-values extraction law). Non-string
		*  values and non-numeric strings are no write, never a NaN frame.
		* @param v the atom's edit value, unknown at the grammar seam.
		* @returns the rounded frame, or undefined when the edit writes nothing. */
		function parseFrameEdit(v) {
			if (typeof v !== "string") return void 0;
			const n = parseSpecNumber(v);
			return n === void 0 ? void 0 : Math.round(n);
		}
		/** Is this window's seam a carried join? / Is this authored LENGTH
		*  legal for the window's shape? — BOTH moved to the contract module
		*  (2026-11-10, the one-bench cure: one law, three doors — the strip
		*  mutations, the leaf form, the agent's cuts verb); re-exported at
		*  the top of this module so every studio importer keeps its home. */
		/** Nearest legal authored length for the window's shape. */
		function snapCallLength(length, carried) {
			if (carried) {
				const k = Math.max(1, Math.ceil(length / 17));
				return Math.min(340, 17 * k);
			}
			const k = Math.max(0, Math.ceil((length - 22) / 17));
			return Math.min(362, 22 + 17 * k);
		}
		/** Snap a CUT drag's delta onto the 17-frame lattice (operator
		*  2026-11-05: "I can't even run defaults" — a bar drag landing a cut
		*  at 57f authored an off-grid window and the compose refused the
		*  whole run). Both length families advance by 17, so a cut moved by
		*  a 17-multiple keeps EVERY adjacent window legal when it started
		*  legal — one rule for the shared-cut pair, never a per-window
		*  second spelling.
		* @param delta the dragged cut's frame offset from its legal start.
		* @returns the nearest 17-multiple offset (0 = the cut did not move). */
		function snapCutDelta(delta) {
			return 17 * Math.round(delta / 17);
		}
		/** Heal an authored call list onto the grid (the client mirror of
		*  the compose's span gate): a legacy or drag-authored doc can carry
		*  off-grid lengths — the run refuses them whole. The heal snaps
		*  each window's length to its shape's nearest legal and rebases the
		*  tiling so calls stay contiguous (start of i+1 = end of i).
		*  Constructed junk (a negative or zero length) snaps to the shape's
		*  floor — an unfinished card still renders, only the engine's own
		*  impossible geometry refuses, and that refusal stays compose-side.
		* @param calls the authored call list, any spelling.
		* @returns the same list with every length on its grid. */
		function healOffGridCalls(calls) {
			let start = 0;
			return calls.map((c, i) => {
				const carried = isCarriedShape(i, c);
				const raw = c.end_frame - c.start_frame;
				const length = snapCallLength(Math.max(shortestCallLength(i, c), raw), carried);
				const out = {
					...c,
					start_frame: start,
					end_frame: start + length
				};
				start = out.end_frame;
				return out;
			});
		}
		/** The grid's step, re-exported so the authoring setters never grow a
		*  second copy of the number. Both length families advance by 17. */
		const GRID_STEP = 17;
		/** The grid's base — the shortest first/cut window. */
		const GRID_BASE = 22;
		/** The shortest legal authored length for this window's shape. */
		function shortestCallLength(index, call) {
			return isCarriedShape(index, call) ? 17 : 22;
		}
		/** The exclusive end this call would carry at the requested end: the
		*  length snaps, the start is the operator's. */
		function snapCallEnd(call, index, end) {
			return call.start_frame + snapCallLength(end - call.start_frame, isCarriedShape(index, call));
		}
		/** The splice frame for a split where BOTH halves must be legal /
		*  the seam toggle's re-frame — BOTH moved to the contract module
		*  (the one-bench cure); re-exported at the top of this module. The
		*  §0.5 fence (null when no interior frame qualifies) and the 22f
		*  carry reframe ride the contract's own bytes. */
		/** The window that would cover a pin at `frame` — the plan gate's own
		*  predicate (f ∈ [start_frame, end_frame), the first matching call).
		*
		* @param calls the document's calls (the windows).
		* @param frame the FILM-absolute pin frame.
		* @returns the covering call, or null when the frame falls outside
		*   every window (the plan door's gap — the strip surfaces the
		*   refusal; the write still lands). */
		function pinWindowOf(calls, frame) {
			return calls.find((c) => frame >= c.start_frame && frame <= c.end_frame - 1) ?? null;
		}
		/** The keyframe chip's drop verdict, over the shared grid law:
		*  "snap" when the pin sits within one GRID_STEP_FRAMES of its
		*  window's boundary (the anchor/end-anchor seats), "interior" when
		*  it stays mid-window, null when no window covers it (the gap — the
		*  refusal face's seat, never a hint).
		*
		* @param calls the document's calls (the windows).
		* @param frame the FILM-absolute pin frame.
		* @returns the verdict for the chip's hint face. */
		function pinDropVerdict(calls, frame) {
			const w = pinWindowOf(calls, frame);
			if (w === null) return null;
			const toStart = Math.abs(frame - w.start_frame);
			const toEnd = Math.abs(frame - (w.end_frame - 1));
			return Math.min(toStart, toEnd) <= 17 ? "snap" : "interior";
		}
		// src/ui/studio/StudioStripPane.tsx
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx.
		*
		* DEFECT B (operator 2026-11-06): the keyframes lane's upload icon is
		* DEAD — the add door rides the rail's keyframes subview, an upload
		* icon beside its title (the audio-input grammar). The strip keeps the
		* lane itself (double-click pins, drag moves) and gains the SUBVIEW
		* DOOR in its header: one button, the rail swaps to the editor.
		*/
		/** Pinned strip: the bar IS the document (monolith lines 4078–4162).
		*
		*  The chrome rides the shared kit (2026-09-07): PaneShell + the
		*  strip PaneHeader — the same box/header the motion bar carries
		*  (the aspirational TimelineFooter twin is deleted; this pane is
		*  the one strip). */
		const AUDIO_ROW_RE = /\.(mp3|wav|flac|ogg|m4a|aac|aif|aiff|opus|webm)(\?|$)/i;
		const LANE_OF = {
			"audio:dialogue": "dialogue",
			"audio:sfx": "sfx",
			"audio:music": "music"
		};
		/** (D-19) the derived whole-film window's reserved row uuid — a
		*  stable id the door guards and the wall pin; it can never collide
		*  with a call's uuid (callsToPrompts mints row ids off the call's
		*  own identity, never this spelling). */
		const V2V_DERIVED_WINDOW_UUID = "v2v-derived-whole-film";
		/** THE DEP LAW (2026-09-22, the From-media freeze): the provider's
		*  modal effect keys on the loadMedia FUNCTION'S IDENTITY — an
		*  inline arrow in the component is a fresh identity every render,
		*  and the effect re-fires per render into an infinite load loop
		*  that freezes the card (the base's own comment: the 4GB OOM). The
		*  audio filter wrapper lives at MODULE SCOPE — one identity,
		*  forever; the effect fires once per modal opening. */
		const loadAudioMedia = async (_kind, signal) => {
			return (await (0, _melite_card_base_client.fetchMediaLibrary)("all", signal)).filter((r) => AUDIO_ROW_RE.test(r.url) || AUDIO_ROW_RE.test(r.name));
		};
		function StudioStripPane({ calls, fps, barPrompts, barLanes, barAudioClips, barTotal, frameIdx, commissions, callPreviews, selectedBarId, filmMap, handleBarFrame, handleScrubStart, handleScrubEnd, handleKeyframeMove, handleKeyframeDelete, handlePromptUpdate, handlePromptMove, handlePromptResize, handlePromptDelete, handleExtend, addCallAt, addFirstWindowCut, handleTimelineSelect, layerA, refAudiosBlocked, addAudioClip, takeAudioFile, moveAudioClip, deleteAudioClip, updateAudioClip, setLayerAKey, artifactIndex, docFromFilm, keyframes, addKeyframeWithImage, enterKfView, enterAudioView, setCallTransition }) {
			const pickLane = (0, react.useRef)("music");
			const [laneErr, setLaneErr] = (0, react.useState)(null);
			const laneField = (lane) => ({
				name: `audio:${lane}`,
				label: lane,
				type: "file",
				media: "audio"
			});
			const { square, wireMenu } = (0, _melite_card_base_client.useSquareProvider)((name, v) => {
				if (typeof v !== "string" || v === "") return;
				if (refAudiosBlocked) {
					setLaneErr(studioCopy.laneBlockedMessage);
					return;
				}
				const laneMedia = estateMediaChip(v);
				if (laneMedia !== null) {
					setLaneErr(null);
					addAudioClip(laneMedia, laneMedia, 0, LANE_OF[name]);
					return;
				}
				if (/^https?:\/\//.test(v) && !artifactIndex.byUrl.has(v)) {
					setLaneErr(FOREIGN_URL_REFUSAL);
					return;
				}
				setLaneErr(null);
				addAudioClip(artifactIndex.byUrl.get(v) ?? v, v, 0, LANE_OF[name]);
			}, {
				candidates: Array.from(artifactIndex.byUrl.entries()).filter(([url]) => AUDIO_ROW_RE.test(url)).map(([url, name2]) => ({
					id: url,
					label: name2,
					url
				})),
				loadMedia: loadAudioMedia,
				onFile: (file) => {
					setLaneErr(null);
					if (refAudiosBlocked) {
						setLaneErr(studioCopy.laneBlockedMessage);
						return;
					}
					takeAudioFile(file, 0, pickLane.current, setLaneErr);
				}
			});
			const openLanePicker = (lane) => (anchor) => {
				pickLane.current = lane;
				square(laneField(lane))?.verbs.onPick?.(anchor);
			};
			const [kfErr, setKfErr] = (0, react.useState)(null);
			const kfAddField = {
				name: "kf:add",
				label: studioCopy.imageGuideLane,
				type: "file"
			};
			const { square: kfAddSquare, wireMenu: kfAddMenu } = (0, _melite_card_base_client.useSquareProvider)((_name, v) => {
				if (typeof v !== "string" || v === "") return;
				commitKeyframePinImage(v, artifactIndex.byUrl, layerA.width ?? 1344, layerA.height ?? 768).then((got) => {
					if ("refusal" in got) {
						setKfErr(got.refusal);
						return;
					}
					setKfErr(null);
					addKeyframeWithImage(got.image, docFromFilm(frameIdx));
				});
			}, {
				candidates: Array.from(artifactIndex.byUrl.entries()).filter(([url]) => IMAGE_ROW_RE.test(url)).map(([url, name2]) => ({
					id: url,
					label: name2,
					url
				})),
				loadMedia: loadImageMedia,
				onFile: (file) => {
					setKfErr(null);
					const refusal = refUploadError(file, "image");
					if (refusal !== null) {
						setKfErr(refusal);
						return;
					}
					(0, _melite_card_base_client.readAsDataURL)(file).then((data) => {
						fitImageToAspect(data, layerA.width ?? 1344, layerA.height ?? 768).then((fitted) => {
							addKeyframeWithImage(fitted, docFromFilm(frameIdx));
						});
					}, () => {
						setKfErr(REF_READ_ERROR);
					});
				}
			});
			const openTrackAdd = (_trackUuid, anchor) => {
				kfAddSquare(kfAddField)?.verbs.onPick?.(anchor);
			};
			const seenKinds = /* @__PURE__ */ new Map();
			const plannedFrames = commissions.find((c) => c.geometry !== void 0)?.geometry?.deliveredFrames;
			const commissionRows = commissions.map((c) => {
				const nth = seenKinds.get(c.kind) ?? 0;
				seenKinds.set(c.kind, nth + 1);
				const detail = studioCopy.commissionSeats(c.seats);
				const segments = c.geometry !== void 0 ? Array.from({ length: c.geometry.windows }, (_v, i) => studioCopy.commissionWindowSegment(i, c.geometry.windowFrames)) : void 0;
				const segmentSpans = c.geometry !== void 0 ? windowSpans(c.geometry, barTotal) : void 0;
				const geometryLine = c.geometry !== void 0 ? studioCopy.commissionGeometry(c.geometry) : void 0;
				return {
					id: nth === 0 ? c.kind : `${c.kind}-${nth + 1}`,
					label: studioCopy.commissionKindLabel(c.kind),
					detail: [detail, geometryLine].filter((x) => x !== void 0 && x !== "").join(studioCopy.commissionDetailJoin),
					segments,
					segmentSpans,
					title: c.refusal ?? (c.note === "malformed" ? studioCopy.commissionMalformed(c.kind) : c.note === "bad-entry" ? studioCopy.commissionBadEntry(c.kind) : studioCopy.commissionRowTitle(c.kind))
				};
			});
			const callsFace = callsLaneFace(commissions);
			const shownPrompts = callsFace.face !== "plain" ? barPrompts.filter((_p, i) => !(calls[i] !== void 0 && isStarterCallText(calls[i].text ?? ""))) : barPrompts;
			const lanePrompts = callsFace.face === "v2v" && calls.length === 0 && barTotal > 0 ? [{
				uuid: V2V_DERIVED_WINDOW_UUID,
				text: studioCopy.v2vDerivedWindowText,
				start_frame: 0,
				end_frame: barTotal,
				color: null
			}] : shownPrompts;
			const derivedGuard = (id) => {
				if (id !== "v2v-derived-whole-film") return false;
				setLaneErr(studioCopy.v2vDerivedReadonly);
				return true;
			};
			const kfChips = barLanes.map((k, i) => {
				const docFrame = keyframes[i]?.frame;
				const verdict = typeof docFrame === "number" ? pinDropVerdict(calls, docFrame) : null;
				const pending = typeof docFrame === "number" && keyframes[i].image.trim() === "";
				return {
					...k,
					ariaLabel: pending ? studioCopy.keyframePendingAria(docFrame) : typeof docFrame === "number" ? studioCopy.keyframeLaneChipAria(docFrame) : void 0,
					readout: pending ? studioCopy.keyframePendingReadout(docFrame) : typeof docFrame === "number" ? studioCopy.keyframeFrameReadout(docFrame) : void 0,
					dropHint: pending ? studioCopy.keyframePendingHint : verdict === null ? void 0 : verdict === "snap" ? studioCopy.dropSnapHint : studioCopy.dropInteriorHint
				};
			});
			const gapPin = keyframes.some((k) => pinDropVerdict(calls, k.frame) === null);
			const refusalFace = laneErr ?? (gapPin ? studioCopy.gapRefusal : null);
			const refuseCallsEdit = () => {
				/* v8 ignore if -- the non-dormant return is a type fence: every caller wires this handler ONLY under callsFace.face === 'dormant' (the four edit doors' ternaries above; the seam chip passes undefined there), so the union is already narrowed when the body runs and this branch cannot fire — a fifth edit door wired on a non-dormant face would re-arm it */
				if (callsFace.face !== "dormant") return;
				setLaneErr(studioCopy.callsDormantHint(callsFace.kind));
			};
			const refuseV2vProse = () => {
				/* v8 ignore if -- the non-v2v return is a type fence: the one prose door wires this handler ONLY under callsFace.face === 'v2v' (its ternary below), so the union is already narrowed when the body runs */
				if (callsFace.face !== "v2v") return;
				setLaneErr(studioCopy.callsV2vProseHint);
			};
			const [splitAtSec, setSplitAtSec] = (0, react.useState)("");
			const [splitCarry, setSplitCarry] = (0, react.useState)("extend");
			const [carryMenuOpen, setCarryMenuOpen] = (0, react.useState)(false);
			const editBag = layerA.edit;
			const v2vPromptOf = () => {
				const entry = editBag?.[editBag.length - 1];
				return entry !== void 0 && typeof entry["edit_prompt"] === "string" ? entry["edit_prompt"] : "";
			};
			const [v2vPromptDraft, setV2vPromptDraft] = (0, react.useState)(v2vPromptOf);
			(0, react.useEffect)(() => {
				setV2vPromptDraft(v2vPromptOf());
			}, [editBag]);
			const commitV2vPrompt = () => {
				if (v2vPromptDraft === v2vPromptOf()) return;
				const base = editBag ?? [];
				const entry = base[base.length - 1] ?? {};
				setLayerAKey("edit", base.length === 0 ? [{ edit_prompt: v2vPromptDraft }] : [...base.slice(0, -1), {
					...entry,
					edit_prompt: v2vPromptDraft
				}]);
			};
			const cutWithCarry = (frame, onRefuse) => {
				setLaneErr(null);
				addCallAt(frame, onRefuse);
				const containingIdx = calls.findIndex((c) => frame > c.start_frame && frame < c.end_frame);
				if (containingIdx >= 0 && snapSplitFrame(calls[containingIdx].start_frame, calls[containingIdx].end_frame, isCarriedShape(containingIdx, calls[containingIdx]), true, frame) !== null && splitCarry !== "cut") setCallTransition(containingIdx + 1, splitCarry);
			};
			const addCutAtPlayhead = () => {
				if (calls.length === 0) {
					const stated = Number(splitAtSec);
					const atStated = splitAtSec.trim() !== "" && Number.isFinite(stated) && stated >= 0 ? Math.round(stated * (filmMap?.fps ?? fps)) : null;
					const at = atStated !== null ? atStated : docFromFilm(frameIdx);
					const extent = docFromFilm(barTotal);
					const willSplit = snapSplitFrame(0, extent, isCarriedShape(0, { transition: void 0 }), true, at) !== null;
					addFirstWindowCut(extent, at, () => setLaneErr(studioCopy.splitRefusal));
					if (willSplit && splitCarry !== "cut") setCallTransition(1, splitCarry);
					return;
				}
				const stated = Number(splitAtSec);
				const atStated = splitAtSec.trim() !== "" && Number.isFinite(stated) && stated >= 0 ? Math.round(stated * (filmMap?.fps ?? fps)) : null;
				const at = atStated !== null ? atStated : docFromFilm(frameIdx);
				const interior = calls.find((c) => at > c.start_frame && at < c.end_frame);
				let cutFrame;
				if (interior !== void 0) cutFrame = at;
				else {
					const target = calls.find((c) => at === c.start_frame) ?? calls[calls.length - 1];
					cutFrame = Math.round((target.start_frame + target.end_frame) / 2);
				}
				cutWithCarry(cutFrame, () => setLaneErr(studioCopy.splitRefusal));
			};
			const barFps = filmMap?.fps ?? fps;
			const barSeconds = (barTotal / barFps).toFixed(2);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_melite_card_base_client.PaneShell, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.PaneHeader, {
					title: studioCopy.timelineTitle,
					meta: studioCopy.stripMeta({
						calls: calls.length,
						frames: barTotal,
						fps: barFps,
						seconds: barSeconds
					}),
					hint: studioCopy.stripHint
				}),
				callsFace.face === "v2v" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: studio_module_css_default.v2vPromptRow,
					"data-testid": "tl-v2v-prompt",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", {
						className: studio_module_css_default.v2vPromptLabel,
						htmlFor: "tl-v2v-prompt-input",
						children: studioCopy.v2vPromptLabel
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
						id: "tl-v2v-prompt-input",
						type: "text",
						"data-testid": "tl-v2v-prompt-input",
						className: studio_module_css_default.v2vPromptInput,
						placeholder: studioCopy.v2vPromptPlaceholder,
						title: studioCopy.v2vPromptTip,
						value: v2vPromptDraft,
						onInput: (e) => {
							setV2vPromptDraft(e.target.value);
						},
						onChange: (e) => {
							setV2vPromptDraft(e.target.value);
						},
						onBlur: commitV2vPrompt,
						onKeyDown: (e) => {
							const ke = e;
							if (ke.key === "Enter") {
								ke.preventDefault();
								commitV2vPrompt();
							}
						}
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: studio_module_css_default.stripTools,
					children: [callsFace.face === "v2v" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
							type: "number",
							min: 0,
							step: .1,
							"data-testid": "tl-split-at",
							"aria-label": studioCopy.splitAtLabel,
							title: studioCopy.splitAtTip,
							className: studio_module_css_default.splitAtInput,
							placeholder: studioCopy.splitAtPlaceholder,
							value: splitAtSec,
							onInput: (e) => {
								setSplitAtSec(e.target.value);
							},
							onChange: (e) => {
								setSplitAtSec(e.target.value);
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
							open: carryMenuOpen,
							onClose: () => {
								setCarryMenuOpen(false);
							},
							compact: true,
							portal: true,
							items: [
								{
									id: "cut",
									label: studioCopy.splitCarryStock
								},
								{
									id: "extend",
									label: studioCopy.splitCarryCarry
								},
								{
									id: "carry+keyframe",
									label: studioCopy.splitCarryKeyframe
								}
							],
							selectedId: splitCarry,
							onSelect: (id) => {
								setCarryMenuOpen(false);
								setSplitCarry(id);
							},
							anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "outline",
								size: "sm",
								"data-testid": "tl-split-carry",
								"aria-label": studioCopy.splitCarryLabel,
								title: studioCopy.splitCarryTip,
								onClick: () => {
									setCarryMenuOpen(!carryMenuOpen);
								},
								children: splitCarry === "cut" ? studioCopy.splitCarryStock : splitCarry === "extend" ? studioCopy.splitCarryCarry : studioCopy.splitCarryKeyframe
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
							variant: "ghost",
							size: "sm",
							"data-testid": "tl-add-cut",
							"aria-label": studioCopy.addCutDoor,
							title: studioCopy.addCutDoorTip,
							onClick: addCutAtPlayhead,
							children: studioCopy.addCutDoor
						})
					] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
						variant: "ghost",
						size: "sm",
						"data-testid": "tl-keyframes-door",
						"aria-label": studioCopy.keyframesDoor,
						title: studioCopy.keyframesDoorTip,
						onClick: enterKfView,
						children: studioCopy.keyframesDoor
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: studio_module_css_default.blockerWrap,
					children: [
						refusalFace !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-testid": "tl-strip-file-error",
							className: studio_module_css_default.fileErr,
							role: "alert",
							children: refusalFace
						}),
						refAudiosBlocked && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-testid": "tl-lane-blocker",
							className: studio_module_css_default.laneBlocker,
							children: studioCopy.laneBlockedMessage
						}),
						kfErr !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							"data-testid": "tl-strip-kf-error",
							className: studio_module_css_default.fileErr,
							role: "alert",
							children: kfErr
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(MotionTimelineBar, {
							prompts: lanePrompts,
							keyframes: kfChips,
							frameIdx,
							totalFrames: barTotal,
							plannedFrames,
							fps: barFps,
							initialSeconds: 10,
							onFrameChange: handleBarFrame,
							onScrubStart: handleScrubStart,
							onScrubEnd: handleScrubEnd,
							onKeyframeMove: (id, frame) => handleKeyframeMove(id, docFromFilm(frame)),
							onKeyframeDelete: handleKeyframeDelete,
							onTrackAdd: openTrackAdd,
							onPromptUpdate: callsFace.face === "dormant" ? refuseCallsEdit : callsFace.face === "v2v" ? refuseV2vProse : handlePromptUpdate,
							onPromptMove: callsFace.face === "dormant" ? refuseCallsEdit : (id, s, e) => {
								if (derivedGuard(id)) return;
								handlePromptMove(id, docFromFilm(s), docFromFilm(e));
							},
							onPromptResize: callsFace.face === "dormant" ? refuseCallsEdit : (id, s, e) => {
								if (derivedGuard(id)) return;
								handlePromptResize(id, docFromFilm(s), docFromFilm(e));
							},
							onPromptDelete: callsFace.face === "dormant" ? refuseCallsEdit : (id) => {
								if (derivedGuard(id)) return;
								handlePromptDelete(id);
							},
							onExtend: (newTotal) => handleExtend(docFromFilm(newTotal)),
							tracks: VIDEO_TIMELINE_TRACKS.map((t) => ({ ...t })),
							packed: true,
							promptsLabel: callsFace.face === "dormant" ? studioCopy.callsDormantLabel(callsFace.kind) : callsFace.face === "v2v" ? studioCopy.callsV2vLabel : callsFace.face === "prompt" ? studioCopy.callsPromptSeatLabel(callsFace.kind) : studioCopy.callsLabel,
							commissions: commissionRows,
							laneHint: studioCopy.keyframeLaneHint,
							emptyPromptsHint: callsFace.face === "dormant" ? studioCopy.callsDormantHint(callsFace.kind) : callsFace.face === "v2v" ? studioCopy.callsV2vHint : callsFace.face === "prompt" ? studioCopy.callsPromptSeatHint(callsFace.kind) : studioCopy.stripEmptyPromptsHint,
							promptsHeight: 64,
							onPromptAdd: callsFace.face === "dormant" || callsFace.face === "v2v" ? void 0 : (frame) => addCallAt(docFromFilm(frame)),
							onSeamToggle: callsFace.face === "dormant" ? void 0 : (id) => {
								const idx = barPrompts.findIndex((p) => p.uuid === id);
								/* v8 ignore else -- the idx < 0 skip is a type fence: the kit renders a seam chip only for rows of the prompts array it was handed, and the chip arms only where shownPrompts is the unfiltered barPrompts (the dormant face's filter carries no chip — onSeamToggle is undefined there), so every uuid through this door is a barPrompts row; a face that filters prompts while keeping the chip armed would re-arm it */
								if (idx >= 0) {
									const seam = calls[idx]?.transition;
									setCallTransition(idx, seam === "cut" ? "extend" : seam === "carry+keyframe" ? "cut" : "carry+keyframe");
								}
							},
							onPromptSplit: callsFace.face === "dormant" ? void 0 : (id) => {
								if (id === "v2v-derived-whole-film") {
									const extent = docFromFilm(barTotal);
									const mid = Math.round(extent / 2);
									const willSplit = snapSplitFrame(0, extent, isCarriedShape(0, { transition: void 0 }), true, mid) !== null;
									addFirstWindowCut(extent, mid, () => setLaneErr(studioCopy.splitRefusal));
									if (willSplit && splitCarry !== "cut") setCallTransition(1, splitCarry);
									return;
								}
								const idx = barPrompts.findIndex((p) => p.uuid === id);
								/* v8 ignore if -- the idx < 0 skip is a type fence: the kit renders the split seat only for rows of the prompts array it was handed, and the seat arms only where shownPrompts is the unfiltered barPrompts (the dormant face carries no seat — onPromptSplit is undefined there) */
								if (idx < 0) return;
								const call = calls[idx];
								/* v8 ignore if -- call === undefined is the same fence's second rail: barPrompts and calls are parallel arrays built together, so a lawful seat row always has its call */
								if (call === void 0) return;
								cutWithCarry(Math.round((call.start_frame + call.end_frame) / 2), () => setLaneErr(studioCopy.splitRefusal));
							},
							previews: callPreviews,
							selectedId: selectedBarId,
							onSelect: handleTimelineSelect,
							audioClipCards: true,
							kfLaneCards: true,
							audioLayers: [
								{
									id: "dialogue",
									label: studioCopy.laneDialogue,
									icon: "mic",
									accent: "#22d3ee",
									onUpload: refAudiosBlocked ? void 0 : openLanePicker("dialogue"),
									clips: barAudioClips.filter((c) => (c.class ?? (c.text ? "dialogue" : "music")) === "dialogue")
								},
								{
									id: "music",
									label: studioCopy.laneMusic,
									icon: "music",
									accent: "#a78bfa",
									stem: layerA.audio_stem ?? null,
									onUpload: refAudiosBlocked ? void 0 : openLanePicker("music"),
									clips: barAudioClips.filter((c) => (c.class ?? (c.text ? "dialogue" : "music")) === "music")
								},
								{
									id: "sfx",
									label: studioCopy.laneSfx,
									icon: "zap",
									accent: "#fb923c",
									onUpload: refAudiosBlocked ? void 0 : openLanePicker("sfx"),
									clips: barAudioClips.filter((c) => (c.class ?? (c.text ? "dialogue" : "music")) === "sfx")
								}
							],
							onAudioDropAt: (id, url, frame) => {
								setLaneErr(null);
								if (refAudiosBlocked) {
									setLaneErr(studioCopy.laneBlockedMessage);
									return;
								}
								const name = artifactIndex.byUrl.get(url);
								if (!name) {
									setLaneErr(FOREIGN_URL_REFUSAL);
									return;
								}
								addAudioClip(name, name, docFromFilm(frame), id);
							},
							onAudioFileDrop: (id, file, frame) => {
								setLaneErr(null);
								if (refAudiosBlocked) {
									setLaneErr(studioCopy.laneBlockedMessage);
									return;
								}
								takeAudioFile(file, docFromFilm(frame), id, setLaneErr);
							},
							onAudioClipMove: (_id, clipId, frame) => {
								moveAudioClip(clipId, docFromFilm(frame));
							},
							onAudioClipDelete: (_id, clipId) => {
								deleteAudioClip(clipId);
							},
							onAudioLaneActivate: (layerId) => {
								enterAudioView(layerId);
							},
							onAudioDetach: (layerId) => {
								const laneCls = layerId === "music" ? "music" : layerId === "sfx" ? "sfx" : "dialogue";
								const kept = (layerA.audio_clips ?? []).filter((c) => (c.class ?? (c.text ? "dialogue" : "music")) !== laneCls);
								setLayerAKey("audio_clips", kept.length ? kept : void 0);
								if (layerId === "music") setLayerAKey("audio_stem", void 0);
							}
						}),
						wireMenu,
						kfAddMenu
					]
				})
			] });
		}
		// src/ui/studio/V2vLeafFace.tsx
		/** V2vLeafFace.tsx — THE VIDEO2VIDEO FORM'S WINDOWS FACE (queue 11
		*  reopened, operator 2026-11-08: "Doesn't have a cut here. … NO
		*  WINDOWS IN THE FORM!" — their correction of my strip-head-only
		*  reading: the leaf form CARRIES the windows and the
		*  split-by-timestamp seat "with the option to select how context
		*  is carried").
		*
		*  THE SEAM: the paint/bbox/orbit law (stroke 95 — the mod popup
		*  CARRIES the visual preview): the host (the estate's card view)
		*  delivers this component through card-base's `v2vFace` prop; the
		*  edit kind's DECL seats `leaf_face: 'v2v-windows'`; the leaf
		*  embeds the face above its field stack. The face reads the ROW's
		*  calls (the same windows the timeline strip draws under the
		*  swapped calls section — ONE truth, two views of one draft) and
		*  commits the next array through the envelope channel (v2vCommit
		*  → onEdit + onPatch on `calls`).
		*
		*  THE LAW is v2vSplit.ts's pure split — the SAME lattice snap and
		*  carry reframe the strip head's mutation updaters ride; the
		*  parity arm in the form's wall (leaf-v2v-face.spec.tsx) judges
		*  both doors against one fixture. */
		/** The split seat's three states — ONE vocabulary everywhere (the
		*  operator's 2026-11-09 segmented law: "There is ONE knob for
		*  carry" — the collapsed anchor hid the two carry modes): all
		*  three states render VISIBLE as a segmented control, never behind
		*  a dropdown. The labels are the strip seam editor's own compact
		*  words (CallCard's seamModeRow, verbatim from studioCopy) — the
		*  leaf's split seat, the leaf's per-window override, and the
		*  strip's per-seam editor all speak Stock / Carry / Carry +
		*  keyframe; the long teaching ("no carry", "22-frame overlap")
		*  rides the tips, verbatim. The long splitCarry rows stay on the
		*  strip head's own split menu — its door, its words. */
		const CARRY_ROWS = [
			{
				id: "cut",
				label: studioCopy.seamModeStock,
				tip: studioCopy.seamModeStockTip
			},
			{
				id: "extend",
				label: studioCopy.seamModeCarry,
				tip: studioCopy.seamModeCarryTip
			},
			{
				id: "carry+keyframe",
				label: studioCopy.seamModeCarryKeyframe,
				tip: studioCopy.seamModeCarryKeyframeTip
			}
		];
		/** The per-seam rows — the strip seam editor's own compact
		*  vocabulary (CallCard's seamModeRow, verbatim labels + tips): the
		*  leaf's per-window override speaks the same three states as the
		*  strip head, never a second spelling. */
		const SEAM_ROWS = [
			{
				id: "cut",
				label: studioCopy.seamModeStock,
				tip: studioCopy.seamModeStockTip
			},
			{
				id: "extend",
				label: studioCopy.seamModeCarry,
				tip: studioCopy.seamModeCarryTip
			},
			{
				id: "carry+keyframe",
				label: studioCopy.seamModeCarryKeyframe,
				tip: studioCopy.seamModeCarryKeyframeTip
			}
		];
		/**
		* THE FACE'S OWN APPEARANCE (inline, the paint/bbox/orbit law —
		* stroke 95: an embedded leaf face styles ITSELF, never a css
		* module in the emit closure and never the host's stylesheet; the
		* v2vFace.ts export law "no CSS" stays true). The recipes are the
		* studio's established vocabulary: the callRefs panel card for
		* each window row, the modStageCaption voice for the head, the
		* seamModeRow layout for the split seat — dsw tokens for every
		* color, the face reads native in any host. (The appearance
		* audit, operator 2026-11-09: "the modal that appears for vid2vid
		* … looks awful" — the face previously shipped ZERO styling: the
		* windows rendered as a browser-default <ol> with decimal
		* numerals and list indent inside the mod popup's 11px stage
		* column, and the split seat wrapped as unstyled inline blocks.) */
		const FACE = {
			display: "flex",
			flexDirection: "column",
			gap: 4,
			minWidth: 0
		};
		const HEAD = {
			fontSize: 10,
			fontWeight: 600,
			letterSpacing: "0.06em",
			textTransform: "uppercase",
			opacity: .7
		};
		const HINT = {
			fontSize: 9,
			lineHeight: 1.35,
			color: "var(--dsw-alias-label-tertiary)"
		};
		const WINDOWS = {
			margin: 0,
			padding: 0,
			listStyle: "none",
			display: "flex",
			flexDirection: "column",
			gap: 4
		};
		const WINDOW = {
			borderRadius: 6,
			border: "1px solid var(--dsw-alias-border-l1)",
			background: "var(--dsw-alias-bg-layer-1)",
			padding: "4px 6px",
			fontVariantNumeric: "tabular-nums",
			fontSize: 10,
			lineHeight: 1.4,
			overflowWrap: "anywhere"
		};
		const SPLIT_SEAT = {
			display: "flex",
			alignItems: "center",
			gap: 4,
			padding: "2px 2px 0",
			flexWrap: "wrap"
		};
		/** the caption's one-line law (see the render site): the span head
		*  leads, the authored prose ellipsizes — never wraps the row. */
		const ROW_CAPTION = {
			whiteSpace: "nowrap",
			overflow: "hidden",
			textOverflow: "ellipsis",
			minWidth: 0
		};
		/** the segmented three-state (split seat + per-seam rows share the
		*  recipe — inline, the face's own appearance law above). */
		const SEGMENT = {
			display: "inline-flex",
			gap: 4,
			flexWrap: "wrap",
			alignItems: "center"
		};
		/** the per-seam override seat — the compact twin of the strip's
		*  seamModeRow, under its own window's row. */
		const SEAM_SEAT = {
			display: "flex",
			gap: 4,
			flexWrap: "wrap",
			alignItems: "center",
			marginTop: 4
		};
		/** the per-row split seat — seconds INTO this row (one recipe on
		*  every window row, the global seat's own words). */
		const ROW_SPLIT = {
			display: "flex",
			gap: 4,
			alignItems: "center",
			marginTop: 4,
			flexWrap: "wrap"
		};
		const REFUSAL = {
			fontSize: 9,
			lineHeight: 1.35,
			color: "var(--dsw-alias-state-error-primary)",
			overflowWrap: "anywhere"
		};
		/** The windows face itself: the spans list + the split seat. */
		function V2vLeafFace(props) {
			const [splitAtSec, setSplitAtSec] = (0, react.useState)("");
			/** every window row's own split-time-in-seconds field (the
			*  operator's 2026-11-09 order: "the ability in EVERY window to
			*  set the split time by seconds" — seconds stated INTO that
			*  row, never one global field only). */
			const [rowSec, setRowSec] = (0, react.useState)({});
			const [carry, setCarry] = (0, react.useState)("cut");
			const [refusal, setRefusal] = (0, react.useState)(null);
			const calls = props.value.calls;
			const secs = (frames) => (frames / (props.value.fps || 24)).toFixed(2);
			const press = () => {
				const stated = Number(splitAtSec);
				if (splitAtSec.trim() === "" || !Number.isFinite(stated) || stated < 0) {
					setRefusal(studioCopy.v2vFormRefusal);
					return;
				}
				const next = splitCallsAt(calls, Math.round(stated * (props.value.fps || 24)), carry);
				if (next === null) {
					setRefusal(studioCopy.v2vFormRefusal);
					return;
				}
				setRefusal(null);
				props.onChange(next);
			};
			/** THE PER-ROW SPLIT PRESS: the stated seconds are INTO the named
			*  row (frame = row.start + s·fps) — a value past the row's own
			*  end REFUSES (it never silently resolves into another window,
			*  the boundary law the global seat rides); grid legality stays
			*  splitCallsAt's own refusal. */
			const pressRow = (i) => {
				const raw = rowSec[i] ?? "";
				const stated = Number(raw);
				const row = calls[i];
				if (raw.trim() === "" || !Number.isFinite(stated) || stated < 0 || row === void 0) {
					setRefusal(studioCopy.v2vFormRefusal);
					return;
				}
				const frame = Math.round(row.start_frame + stated * (props.value.fps || 24));
				if (frame <= row.start_frame || frame >= row.end_frame) {
					setRefusal(studioCopy.v2vFormRefusal);
					return;
				}
				const next = splitCallsAt(calls, frame, carry);
				if (next === null) {
					setRefusal(studioCopy.v2vFormRefusal);
					return;
				}
				setRefusal(null);
				props.onChange(next);
			};
			/** THE PER-SEAM OVERRIDE (operator 2026-11-09: "no per-window
			*  seam editor in the leaf" — the data carried per-seam
			*  transition, the engine reads it, the split sets it, but the
			*  leaf offered no control to change an EXISTING seam): every
			*  non-first window carries the same compact 3-state segmented
			*  the strip head serves, bound to THAT row's transition and
			*  committed through onChange (the leaf's own envelope channel —
			*  one truth, two views of one draft). */
			const setSeam = (i, value) => {
				const next = calls.map((w, j) => j === i ? {
					...w,
					transition: value
				} : w);
				props.onChange(next);
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: FACE,
				"data-v2v-face": "windows",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: HEAD,
						"data-v2v-head": true,
						children: studioCopy.v2vFormHead
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: HINT,
						"data-v2v-hint": true,
						children: studioCopy.v2vFormHint
					}),
					calls.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: HINT,
						"data-v2v-empty": true,
						children: studioCopy.v2vFormEmptyNote
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ol", {
						style: WINDOWS,
						"data-v2v-windows": true,
						children: calls.map((c, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
							style: WINDOW,
							"data-v2v-window": i,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									style: ROW_CAPTION,
									"data-v2v-caption": i,
									children: studioCopy.v2vWindowRow(i + 1, secs(c.start_frame), secs(c.end_frame), i > 0 ? c.transition ?? "extend" : "", isStarterCallText(c.text ?? "") ? "" : c.text ?? "")
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									style: ROW_SPLIT,
									"data-v2v-row-split": i,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
										type: "number",
										min: 0,
										step: .1,
										style: {
											flex: "1 1 56px",
											minWidth: 0,
											width: 56
										},
										"data-testid": `v2v-row-split-at-${i}`,
										"aria-label": `${studioCopy.v2vFormSplitLabel} — W${i + 1}`,
										title: studioCopy.v2vFormSplitTip,
										placeholder: studioCopy.v2vFormSplitPlaceholder,
										value: rowSec[i] ?? "",
										onInput: (e) => {
											setRowSec({
												...rowSec,
												[i]: e.target.value
											});
										},
										onChange: (e) => {
											setRowSec({
												...rowSec,
												[i]: e.target.value
											});
										}
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "outline",
										size: "sm",
										"data-testid": `v2v-row-split-${i}`,
										"aria-label": `${studioCopy.v2vFormCutAria} — W${i + 1}`,
										title: studioCopy.v2vFormSplitTip,
										onClick: () => {
											pressRow(i);
										},
										children: studioCopy.v2vFormCutAria
									})]
								}),
								i > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									style: SEAM_SEAT,
									"data-v2v-seam": i,
									role: "group",
									"aria-label": `${studioCopy.seamModeAria} — W${i + 1}`,
									children: SEAM_ROWS.map((row) => {
										const active = (c.transition ?? "extend") === row.id;
										return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											variant: active ? "primary" : "outline",
											size: "sm",
											"data-testid": `v2v-seam-${i}-${row.id}`,
											"aria-pressed": active,
											"aria-label": `${studioCopy.seamModeAria}: ${row.label}`,
											title: row.tip,
											onClick: () => {
												setSeam(i, row.id);
											},
											children: row.label
										}, row.id);
									})
								}) : null
							]
						}, i))
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: SPLIT_SEAT,
						"data-v2v-split-seat": true,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
								type: "number",
								min: 0,
								step: .1,
								style: {
									flex: "1 1 72px",
									minWidth: 0
								},
								"data-testid": "v2v-split-at",
								"aria-label": studioCopy.v2vFormSplitLabel,
								title: studioCopy.v2vFormSplitTip,
								placeholder: studioCopy.v2vFormSplitPlaceholder,
								value: splitAtSec,
								onInput: (e) => {
									setSplitAtSec(e.target.value);
								},
								onChange: (e) => {
									setSplitAtSec(e.target.value);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								style: SEGMENT,
								role: "group",
								"aria-label": studioCopy.splitCarryLabel,
								"data-testid": "v2v-split-carry",
								children: CARRY_ROWS.map((row) => {
									const active = carry === row.id;
									return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: active ? "primary" : "outline",
										size: "sm",
										"data-testid": `v2v-split-carry-${row.id}`,
										"aria-pressed": active,
										"aria-label": `${studioCopy.splitCarryLabel}: ${row.label}`,
										title: row.tip,
										onClick: () => {
											setCarry(row.id);
										},
										children: row.label
									}, row.id);
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "primary",
								size: "sm",
								"data-testid": "v2v-split-cut",
								"aria-label": studioCopy.v2vFormCutAria,
								title: studioCopy.v2vFormSplitTip,
								onClick: press,
								children: studioCopy.v2vFormCutAria
							})
						]
					}),
					refusal !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						style: REFUSAL,
						"data-v2v-refusal": true,
						children: refusal
					}) : null
				]
			});
		}
		// src/ui/studio/pickVerdict.ts
		/**
		* pickVerdict — the recipe/axis pick's truth-in-hand law (the
		* collapse: the touched ledger is dead with the mirror).
		*
		* THE MECHANISM IT REPLACED (Cure 3's touched-keys law): the old
		* mirror was a whole-channel snapshot, so keys the operator never
		* touched could sit stale beside the persisted row — the verdict
		* spread the whole mirror over truth and a stale key both refused
		* legal picks and rode the next persist back over truth. The cure
		* filtered the mirror through the touched set.
		*
		* THE COLLAPSE: there is no mirror. The user layer IS the shown
		* document (durable projection + live ops — stated-or-settled by
		* construction), so it composes over the held row WHOLE: no stale
		* value can refuse a legal pick (nothing unstated reaches the
		* gate), and the commit writes the shown value it already has (no
		* rebase — nothing to rebase).
		*
		* G3 (timeline-plane wave-2): the unset signal is the DOOR'S
		* spelling, not the spread's — a materialized undefined in the
		* shown layer is the unset gesture, not a statement, so the held
		* value rides (serializeLayerA's `v !== undefined` skip,
		* docHydrate.ts:312). The plain spread let an undefined overwrite
		* held: after any axis-unset the pick judged `steps: undefined`
		* where the run composes the held 20 — the 94aaa9b74 class at the
		* studio's own seat. Deletion stays the frame's explicit null.
		*/
		/** The pick verdict's document: held (persisted truth) under user
		*  (the shown layerA, serialized — sparse: unstated keys absent,
		*  materialized undefineds dropped as unset) under frame (the
		*  pick's stamps — null deletes, the candidate law). */
		function resolvePickVerdictDoc(held, user, frame) {
			const stated = {};
			for (const k of Object.keys(user)) if (user[k] !== void 0) stated[k] = user[k];
			return (0, _melite_card_base_client.composeCandidateDoc)(held, stated, frame);
		}
		// src/ui/studio/omitLaneRecipe.ts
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
		function omitFilmRecipeRow(spec, row) {
			if (spec === null) return false;
			const stamp = (0, _melite_card_base_client.axisPickPatch)(spec, row, {});
			return Object.keys(stamp).some((k) => FILM_ONLY_KEYS.includes(k));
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
		function omitFilmOnlyField(name) {
			return FILM_ONLY_KEYS.includes(name);
		}
		// src/ui/studio/RunRecipeEngine.tsx
		/**
		* RunRecipeEngine — the Layer A rail.
		*
		* THE GENERIC SEAM LAW (operator, 2026-09-19: "h3 FORM SEAM = THE
		* GENERIC FORM SEAM — we added primitives to the default card UI
		* package to handle this"): the parameter surface IS CardForm —
		* the same component the bench drill seats. Groups, the sampling
		* 2-column grid (sampler + scheduler side by side, the kit's
		* columns/width facts), visible_when, the recipe pills on the
		* model axes, mod-owned exclusion — every layout law lands in
		* card-base ONCE and every card inherits it. The hand-rolled
		* SpecPanel sections and window SpecAtoms are DEAD (the anti-DRY
		* break: any law the generic seam learned, this surface silently
		* missed — the blank-steps and split-sampler crimes both lived
		* here).
		*
		* What stays STUDIO CHROME (never card params): the Model-route
		* pin (the sibling-family switch, a document concept) and the doc
		* FPS (a document-local clock fact, undeclared by design). THE
		* GEOMETRY READOUT IS DEAD (operator 2026-09-21: "WHY DO I STILL
		* SEE THIS READOUT SKIN? 1344×768 @ 24 doc-fps" — a read-only text
		* row outside the generic seam's grid grammar; the Width/Height
		* injects own geometry, one surface).
		*/
		/** Layer A rail: Recipe (clock) + Engine (H3 sampling) + geometry. */
		function RunRecipeEngine({ base, layerA, setLayerAKey, setLayerA, refArtifacts, v2vDoc, onV2vCalls }) {
			const { spec, edit, resolved, refresh } = (0, _melite_card_base_client.useResolvedForm)("h3-timeline", layerA, setLayerAKey, base);
			const family = (0, react.useMemo)(() => deriveWindowFamily(mergeDocLayers(base, layerA)), [base, layerA]);
			const omitDead = family === "t4_chain" ? void 0 : (name) => omitFilmOnlyField(name);
			const omitRecipe = family !== "t4_chain" && spec !== null ? (row) => omitFilmRecipeRow(spec, row) : void 0;
			const wire = {
				candidates: refArtifacts.map((a) => ({
					id: a.name,
					label: a.name,
					url: a.url
				})),
				candidatesFor: (f) => {
					const want = (0, _melite_card_base_client.seatFileKindOf)(f);
					/* v8 ignore next -- the library law, unarmed today: 'all' is an UNHINTED file seat (square-provider's seatFileKindOf), and every file seat the h3 card ships is hinted (source_clip/mannequin video, mask/still image); the branch keeps the seat law whole for the first unhinted seat the card declares */
					if (want === "all") return refArtifacts.map((a) => ({
						id: a.name,
						label: a.name,
						url: a.url
					}));
					return refArtifacts.filter((a) => (0, _melite_card_base_client.urlKindOf)(a.url) === want).map((a) => ({
						id: a.name,
						label: a.name,
						url: a.url
					}));
				},
				loadMedia: _melite_card_base_client.fetchMediaLibrary,
				...spec !== null ? {
					uploadLora: (file, opts) => (0, _melite_card_base_client.uploadLoraDoor)(file, {
						families: (0, _melite_card_base_client.resolveFamilyKey)(spec),
						...opts
					}),
					refreshSpec: refresh
				} : {}
			};
			const [gateFace, setGateFace] = (0, react.useState)(null);
			const v2vBoundFace = (p) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(V2vLeafFace, {
				value: {
					calls: v2vDoc.calls,
					fps: v2vDoc.fps
				},
				onChange: (next) => {
					onV2vCalls(next);
				}
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				gateFace !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					role: "alert",
					"data-gate-face": "1",
					className: studio_module_css_default.gateFace,
					children: gateFace
				}) : null,
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.generalTitle }),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.ControlRow, {
					label: studioCopy.fps,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SpecAtom, {
						f: {
							name: "fps",
							label: studioCopy.fps,
							type: "number",
							min: 1,
							max: 60,
							step: 1
						},
						value: resolved.fps ?? 24,
						onEdit: (_, v) => {
							/* v8 ignore next -- a type fence, never a UI path: the boolean atom is the only onEdit caller that fires non-strings (atoms.tsx onChange(next: boolean)), and fps renders the number seat whose every face fires strings */
							if (typeof v !== "string") return;
							const n = parseSpecNumber(v);
							if (n !== void 0 && n > 0) setLayerAKey("fps", n);
						}
					})
				}),
				spec !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.CardForm, {
					spec,
					user: layerA,
					base,
					omitInputRail: true,
					omitFields: omitDead,
					omitRecipeRow: omitRecipe,
					v2vFace: v2vBoundFace,
					onSet: edit,
					onUnset: (n) => setLayerAKey(n, void 0),
					onPick: (patch) => {
						const candidate = resolvePickVerdictDoc(base ?? {}, layerA, patch);
						const violations = (0, _melite_card_base_client.composeValidate)(spec, candidate);
						if (violations.length > 0) {
							setGateFace("THE COMPOSE GATE REFUSED — " + violations[0].message + " — the write never left the studio. Fix the stated value, or pick a different route.");
							return;
						}
						setGateFace(null);
						setLayerA((prev) => {
							const next = { ...prev };
							for (const [k, v] of Object.entries(patch)) if ((0, _melite_card_base_client.axisUnset)(k, v, spec)) next[k] = void 0;
							else next[k] = v;
							return next;
						});
					},
					wire
				}) : null
			] });
		}
		// src/ui/studio/RunRefsClips.tsx
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx.
		*
		* THE LAYER A/B LAW REWORK (2026-09-17): the RUN-LEVEL identity
		* refs panel is GONE — refs are PER-CALL (a call's SourceRow group
		* in CallCard); nothing at run level ever staged them. What remains
		* is the legitimate Layer A NLE concept: the positioned AUDIO CLIPS
		* bed (the Music row). THE DIALOGUE HALF (2026-09-21): a clip that
		* spans a window CONDITIONS that window (the model hears it — the
		* lip-sync lane, one of the 3 audio lanes; a full bus refuses loud
		* at compose), mixes over the final cut at film time (the audible
		* authority), and ducks the generated voice under the real clip.
		* Music-only clips (no window overlap) overlay clean, no lane.
		*/
		/** Layer A rail: the audio-clips upload door (3189–3315, refs cut) +
		* THE LANE INSPECTOR (2026-09-22): every clip's lane and words/event
		* text — the authored half of the D-M-E law (the text is what tells
		* the model WHAT the audio is; the pin is the other half). */
		function RunRefsClips({ layerA, updateAudioClip, deleteAudioClip }) {
			const clipCount = layerA.audio_clips?.length ?? 0;
			const [openLane, setOpenLane] = (0, react.useState)(null);
			const laneRows = [
				{
					id: "dialogue",
					label: studioCopy.laneDialogue
				},
				{
					id: "music",
					label: studioCopy.laneMusic
				},
				{
					id: "sfx",
					label: studioCopy.laneSfx
				}
			];
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.clipsRow,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.clipsTitle }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: studio_module_css_default.clipsNote,
						children: clipCount > 0 ? studioCopy.clipsCountNote(clipCount) : studioCopy.clipsEmptyHint
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: studio_module_css_default.clipsHint,
						"data-testid": "tl-clips-lane-hint",
						children: studioCopy.clipsGuardHint
					})
				]
			}), (layerA.audio_clips?.length ?? 0) > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.laneInspector,
				"data-testid": "tl-lane-inspector",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.lanesInspectorTitle }), layerA.audio_clips.map((c) => {
					const cls = c.class ?? (c.text ? "dialogue" : "music");
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.laneRow,
						"data-testid": "tl-lane-row",
						"data-clip": c.name,
						"data-lane": cls,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: studio_module_css_default.laneName,
								title: c.src,
								children: c.name
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
								open: openLane === c.id,
								onClose: () => {
									setOpenLane(null);
								},
								compact: true,
								portal: true,
								items: laneRows,
								selectedId: cls,
								onSelect: (id) => {
									setOpenLane(null);
									updateAudioClip(c.id, { class: id });
								},
								anchor: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									className: studio_module_css_default.laneSelect,
									"data-testid": "tl-lane-class",
									"aria-label": studioCopy.laneSelectLabel(c.name),
									onClick: () => {
										setOpenLane(openLane === c.id ? null : c.id);
									},
									children: laneRows.find((r) => r.id === cls)?.label ?? ""
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Input, {
								className: studio_module_css_default.laneText,
								"data-testid": "tl-lane-text",
								type: "text",
								placeholder: cls === "dialogue" ? studioCopy.dialoguePlaceholder : cls === "sfx" ? studioCopy.sfxPlaceholder : studioCopy.musicPlaceholder,
								value: c.text ?? "",
								onChange: (e) => updateAudioClip(c.id, { text: e.target.value })
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								variant: "ghost",
								className: studio_module_css_default.laneDelete,
								"data-testid": "tl-lane-delete",
								title: studioCopy.removeClip,
								onClick: () => deleteAudioClip(c.id),
								children: "×"
							})
						]
					}, c.id);
				})]
			})] });
		}
		// src/ui/studio/CallCardPrompt.tsx
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. (2026-09-15, the operator's cut: NO
		* prompt segments, NO prompt beats — text mode only, forever.)
		*
		* WHY-NOT SpecAtom (2026-10-27, UI-conformance audit job 3): the
		* textarea is bound to the DocCall DOCUMENT (c.text via
		* handlePromptUpdate), not a FormSpec field — SpecAtom's textarea
		* face needs a field spec + resolveValue/onSet, so seating it here
		* would mean a synthetic field + adapter for zero gain (LAW 2).
		* The enhance/undo/error chrome (useEnhance, tl-call-enhance
		* testids) is H3 behavior no atom owns. This file is inside h3's
		* sanctioned cards.stage.view takeover (client/index.ts:1-19, the
		* mount law: the card package's own studio on the bench slot —
		* content no renderer can declare rides beside the renderer, never
		* a fork) — a doc-model editor, not a spec row. Revisit only if the
		* prompt ever becomes a real spec field.
		*/
		/** One call's prompt editor: ONE textarea + ✨ H3 style. */
		function CallCardPrompt({ c, i, handlePromptUpdate, enhanceOne, undoEnhance, enhancing, enhanceErr, enhanceUndo }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.beatsWrap,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.textHead,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
							className: studio_module_css_default.textLabel,
							children: studioCopy.promptHead
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: studio_module_css_default.enhanceRow,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								type: "button",
								title: studioCopy.enhanceAction,
								"aria-label": studioCopy.enhanceCallPromptLabel(i),
								"data-testid": "tl-call-enhance",
								disabled: !(c.text ?? "").trim() || enhancing["call-" + i] === true,
								onClick: () => void enhanceOne("call-" + i, c.text, (t) => handlePromptUpdate("call-" + i, t)),
								className: studio_module_css_default.enhanceBtn,
								children: enhancing["call-" + i] === true ? studioCopy.enhancingNow : studioCopy.enhanceStyleAction
							}), enhanceUndo["call-" + i] !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
								type: "button",
								"aria-label": studioCopy.undoEnhanceCallPromptLabel(i),
								"data-testid": "tl-call-enhance-undo",
								onClick: () => undoEnhance("call-" + i, (t) => handlePromptUpdate("call-" + i, t)),
								className: studio_module_css_default.undoBtn,
								children: studioCopy.undoAction
							})]
						})]
					}),
					enhanceErr["call-" + i] && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: studio_module_css_default.beatErr,
						"data-testid": "tl-call-enhance-error",
						children: enhanceErr["call-" + i]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
						value: c.text ?? "",
						placeholder: studioCopy.promptPlaceholder,
						"aria-label": studioCopy.callPromptAria(i),
						"data-testid": "tl-call-prompt",
						rows: 2,
						onChange: (e) => handlePromptUpdate(`call-${i}`, e.target.value),
						className: (0, _melite_card_base_client.cn)(studio_module_css_default.promptBox, !(c.text ?? "").trim() && studio_module_css_default.promptBoxEmpty)
					})
				]
			});
		}
		// src/ui/studio/CallCard.tsx
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*/
		/** THE SEAT-HELD LAW LINES (the dictionary's own bound): computed
		*  hover titles narrating their lane's rule with live numbers are
		*  one-of-a-kind per seat — the wording lives HERE, never in the
		*  dictionary. Each rides a call (opaque to the copy census, as any
		*  locale lookup is) so the static faces stay the census's subject.
		*  No `: string` return annotation on purpose: the census descends
		*  explicit string returns in .tsx, which would re-flag these lines;
		*  the template infers string regardless. Names dodge the census's
		*  copy-suffixes for the same reason (the wording, not the name, is
		*  the law). */
		/** The generic bucket's count-tail hover (bus holds / overrides / defaults). */
		function refsTailLine(info) {
			if (info.over) return `${info.count} claimed — the bus holds ${info.cap}`;
			if (info.overrides) return `${info.count} of ${info.cap} — this call overrides the card defaults`;
			if (info.declaredCount > 0) return `${info.count} of ${info.cap} — the card defaults (add a chip to override)`;
			return `${info.count} of ${info.cap}`;
		}
		/** The mods lane's count-tail hover (loader slots / card mods). The
		*  MERGE LAW's word (2026-11-08, G7): a stated call lane rides WITH
		*  the card mods — the count is the union, never a replacement. */
		function modsTailLine(info) {
			if (info.over) return `${info.count} claimed — the loader holds ${info.cap} slots (the compose refuses the overflow loud)`;
			if (info.overrides) return `${info.count} of ${info.cap} — the card mods + this call's (merged)`;
			if (info.declaredCount > 0) return `${info.count} of ${info.cap} — the card mods (add a path to add this call's own)`;
			return `${info.count} of ${info.cap}`;
		}
		/** The mods lane's CLOSED-UPLOAD REFUSAL (the 2026-10-24 engine-side
		*  files law — a seat-held law wording like modsTailLine above: the
		*  lane's own rule, named per gesture; the dictionary would only
		*  rename it). The upload door stays closed — packs are engine files
		*  under models/refmods/, never run artifacts, so a file gesture can
		*  only refuse: pick from the engine's listing or type the path. */
		/** The card header's span hover (frames + seam-carried delivery). */
		function cardSpanLine(start, end, delivered) {
			return `frames ${start}–${end} (end exclusive) — delivered ${delivered}f after the seam's carry`;
		}
		/** A CARD-LEVEL reference chip (the Layer A/B canon, 2026-10-24):
		*  display-only for the ref lanes — the studio never writes the
		*  declared surface (the agent path owns it), so there is no edit
		*  door to lie about. THE EXCEPTION IS THE MOD LANE (G7's writer
		*  seat, 2026-11-09): a threaded DOC writer arms the detach control
		*  — the press writes the run-level ref_mods key minus the pack
		*  (the last pack unstamps the key, the absent-key law); no writer,
		*  no control (a control whose press cannot write is a dead
		*  control). It renders only while this call's lane states no chips
		*  (the inherit arm); a stated lane REPLACES the defaults. The full
		*  URL rides the title; a dead URL shows its broken thumb honestly. */
		function DeclaredChip({ url, kind, onRemove, removeLabel }) {
			const short = declaredShortName(url);
			const [open, setOpen] = (0, react.useState)(false);
			const served = declaredServableUrl(url);
			const [dead, setDead] = (0, react.useState)(null);
			const thumb = served !== null && dead !== served ? served : null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: studio_module_css_default.declaredChip,
				"data-testid": "tl-declared-ref",
				title: kind === "mod" ? studioCopy.modDeclaredChipTitle(url) : studioCopy.declaredChipTitle(url),
				children: [
					thumb !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
						type: "button",
						variant: "ghost",
						className: studio_module_css_default.declaredThumbBtn,
						"aria-label": studioCopy.imagePreviewAria(short),
						onClick: () => {
							setOpen(true);
						},
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
							src: thumb,
							alt: short,
							className: studio_module_css_default.declaredThumb,
							onError: () => {
								setDead(served);
							}
						})
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: studio_module_css_default.declaredName,
						children: short
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: studio_module_css_default.declaredTag,
						children: studioCopy.declaredCardTag
					}),
					onRemove !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
						type: "button",
						variant: "ghost",
						className: studio_module_css_default.declaredThumbBtn,
						"aria-label": removeLabel,
						"data-testid": "tl-declared-mod-remove",
						onClick: onRemove,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, { className: studio_module_css_default.sz10 })
					}) : null,
					open ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.ImageLightbox, {
						src: thumb ?? served ?? url,
						alt: short,
						labels: {
							dialog: studioCopy.imagePreviewDialog,
							close: studioCopy.imagePreviewClose
						},
						onClose: () => {
							setOpen(false);
						}
					}) : null
				]
			});
		}
		/** ONE ref bucket — the estate's SourceRow per chip (the operator's
		*  2026-09-13 law: SourceRow owns EVERY input slot): pick from the
		*  available artifacts, upload inline (data: URL chip), remove via
		*  clear. The wire form is the comma string (the card's wireList
		*  law — trimmed entries, empties absent).
		*
		*  ONE BUCKET SINCE 2026-10-31 (the rail-law audit's S1): the image
		*  lane — a ~130-line inline copy of this exact bucket — rides THIS
		*  component through its parameterization (anchor slot, bus-count
		*  offset, custom count title, over-bus wording). The wall
		*  (studio-call-buckets.spec.tsx) drives both seats through one
		*  face; a second inline copy is a contract break. */
		function RefsBucket({ label, kind, cap, countOffset = 0, overWord = studioCopy.overCapTail, countTestId, countTitle, addLabel, anchorSlot, value, artifacts, onChange, disabled, disabledHint, declared, errorTestId }) {
			const [fileError, setFileError] = (0, react.useState)(null);
			const chips = splitRefList(value);
			const overrides = chips.length > 0;
			const bus = overrides ? chips : declared;
			const total = countOffset + bus.length;
			const over = total > cap;
			const shown = chips.map((ch, idx) => ({
				ch,
				idx
			}));
			const candidates = artifacts.filter((a) => refGenreOf(a.name, a.url) === kind && !chips.includes(a.name)).map((a) => ({
				id: a.name,
				label: a.name,
				url: a.url
			}));
			const setChips = (next) => onChange(next.length ? next.join(", ") : "");
			const up = REF_UPLOAD_SPEC[kind];
			const disabledTitle = disabledHint ?? studioCopy.pinnedStanddown;
			const tailTitle = countTitle !== void 0 ? countTitle({
				total,
				cap,
				over,
				overrides,
				declaredCount: declared.length
			}) : disabled ? disabledTitle : refsTailLine({
				count: bus.length,
				cap,
				over,
				overrides,
				declaredCount: declared.length
			});
			const chipOf = (v) => {
				const media = estateMediaChip(v);
				if (media !== null) return media;
				const byUrl = candidates.find((c) => c.url === v);
				if (byUrl !== void 0) return byUrl.id;
				return v;
			};
			const chipUrl = new Map(artifacts.map((a) => [a.name, a.url]));
			const commitChip = (v) => {
				if (/^https?:\/\//.test(v) && !candidates.some((c) => c.url === v)) {
					setFileError(FOREIGN_URL_REFUSAL);
					return false;
				}
				return true;
			};
			const commitUpload = async (f, at) => {
				if (f.size > up.maxMb * 1024 * 1024) {
					setFileError(`file too large (max ${up.maxMb} MB)`);
					return;
				}
				try {
					const data = await (0, _melite_card_base_client.readAsDataURL)(f);
					setFileError(null);
					setChips(at === null ? [...chips, data] : chips.map((x, idx) => idx === at ? data : x));
				} catch {
					setFileError("could not read that file");
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.refRow,
				"data-testid": "tl-call-ref-bucket",
				"data-disabled": disabled ? "true" : void 0,
				title: disabled ? disabledTitle : void 0,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
						tail: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(BusCount, {
							total,
							cap,
							over,
							overWord,
							pinned: disabled === true,
							overrides,
							title: tailTitle,
							testId: countTestId
						}),
						children: label
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.chips,
						style: disabled ? {
							opacity: .45,
							pointerEvents: "none"
						} : void 0,
						children: [
							anchorSlot,
							!overrides && declared.map((url) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DeclaredChip, {
								url,
								kind
							}, `declared-${url}`)),
							shown.map(({ ch: chip, idx: ci }) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SourceRow, {
								label: chip.startsWith("data:") ? studioCopy.uploadChipLabel(ci + 1) : chip,
								kind: kind === "image" ? "image" : "file",
								media: kind === "image" ? void 0 : kind,
								value: displaySource(chip, chipUrl),
								onEdit: (v) => {
									if (v === "") setChips(chips.filter((_, x) => x !== ci));
									else if (commitChip(v)) {
										setFileError(null);
										setChips(chips.map((x, idx) => idx === ci ? chipOf(v) : x));
									}
								},
								candidates,
								loadMedia: _melite_card_base_client.fetchMediaLibrary,
								onFile: (f) => {
									commitUpload(f, ci);
								}
							}, `chip-${ci}`)),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SourceRow, {
								label: addLabel,
								ariaLabel: addLabel,
								hideLabel: true,
								kind: kind === "image" ? "image" : "file",
								media: kind === "image" ? void 0 : kind,
								value: null,
								onEdit: (v) => {
									if (v !== "" && commitChip(v)) {
										setFileError(null);
										setChips([...chips, chipOf(v)]);
									}
								},
								candidates,
								loadMedia: _melite_card_base_client.fetchMediaLibrary,
								onFile: (f) => {
									commitUpload(f, null);
								}
							})
						]
					}),
					fileError && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						"data-testid": errorTestId,
						className: studio_module_css_default.fileErr,
						children: fileError
					})
				]
			});
		}
		/** THE BUS COUNT FACE (the rail-law audit's H5, 2026-10-31 — the
		*  count tail lived as three hand-rolled spellings): `n/cap`, the
		*  over word, the guard dot, the arm dot. The hover title stays at
		*  the seat (lane law wording); the FACE is one spelling.
		* @param total claimed slots (chips, or inherited defaults, + the
		*  lane's out-of-chips seats like the anchor).
		* @param cap the bus's slot count.
		* @param over total past the cap (red + the over word).
		* @param overWord the over-tail's word (the dictionary's overCapTail).
		* @param pinned the door guard's stand-down dot.
		* @param overrides a stated lane replaces the declared defaults.
		* @param title the hover title (the seat's own law wording).
		* @param testId the count face's testid. */
		function BusCount({ total, cap, over, overWord = studioCopy.overCapTail, pinned = false, overrides = false, overridesWord = studioCopy.countOverridesTail, title, testId }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: over || pinned ? studio_module_css_default.refCountOver : void 0,
				title,
				"data-testid": testId,
				children: [
					total,
					"/",
					cap,
					over ? ` ${overWord}` : "",
					pinned ? studioCopy.countPinnedTail : "",
					overrides ? overridesWord : ""
				]
			});
		}
		/** The mods seat's not-media face (the square's OWN pre-validation
		*  voice — the compose keeps its loud refusal for the entries the
		*  wire actually carries; this face names a refused DROP at the
		*  gesture, in the seat's words, never the compose's text). */
		function modsNotMediaLine(entry) {
			return `${entry} is not media — drop an image, video, or audio file (the system bakes the pack); pre-baked .safetensors stems ride the engine listing`;
		}
		/** (DEAD 2026-10-16, the square-grammar cure: the chip that floated
		*  its own thumbnail OVER the square is gone — a committed image
		*  renders INSIDE its SourceRow square like every input lane, and
		*  the square's own face owns the lightbox. ModChipThumb deleted,
		*  never revived.) */
		/** THE MODS LANE (2026-10-24, the operator's compound report: "at
		*  layer B, i do not see a refmod spot") — reusable reference-mod
		*  packs. THE ANY-MEDIA LAW (operator, 2026-11-06): the seat takes
		*  ANY media kind — stills, videos, audio — and THE SYSTEM HANDLES
		*  THE CONVERSION (compose wires the Create H3 RefMod node; audio
		*  rides its own extractor). The .safetensors-only square was the
		*  regression (4f2342f46 → ce79f052a), never the law: pre-baked
		*  .safetensors stems under models/refmods/ stay legal REUSE
		*  currency through the engine listing (the loader's combo).
		*  REFMOD IS NOT REFERENCE: its own lane and its own mechanic —
		*  reference tokens through all DiT blocks, no bundle-bus slot.
		*  THE SQUARE: the pick arm commits the engine listing's stems in
		*  the wire form the compose stems (`stem.safetensors`); the file
		*  arm ACCEPTS any media (read → data: chip; the run's staging walk
		*  bakes it into the engine's input tree); From media boards the
		*  estate's live media (canonical /melite-media paths). Same wire
		*  form as the other lanes (the comma string), the canon's override
		*  display (stated lane replaces; absent inherits), same cap tail. */
		function ModsBucket({ label, cap, value, onChange, declared, listing, artifacts, onDeclaredRemove }) {
			const [fileError, setFileError] = (0, react.useState)(null);
			const chips = splitRefList(value);
			const overrides = chips.length > 0;
			const bus = [...declared, ...chips.filter((c) => !declared.includes(c))];
			const over = bus.length > cap;
			const setChips = (next) => onChange(next.length ? next.join(", ") : "");
			const held = new Set(chips.map((chip) => {
				const base = chip.split(/[\\/]/).pop();
				return base.endsWith(".safetensors") ? base.slice(0, -12) : base;
			}));
			const heldUrls = new Set(chips);
			const candidates = [...(listing ?? []).filter((stem) => !held.has(stem)).map((stem) => ({
				id: stem,
				label: stem,
				url: `${stem}.safetensors`
			})), ...(artifacts ?? []).filter((a) => !heldUrls.has(a.url)).map((a) => ({
				id: a.name,
				label: a.name,
				url: a.url
			}))];
			const chipUrl = /* @__PURE__ */ new Map();
			const chipOfListing = (v) => {
				const byUrl = candidates.find((c) => c.url === v);
				if (byUrl !== void 0) return byUrl.url;
				const media = estateMediaChip(v);
				return media !== null ? media : v;
			};
			const commitListingChip = (v) => {
				if (/^https?:\/\//.test(v) && !candidates.some((c) => c.url === v) && estateMediaChip(v) === null) {
					setFileError(FOREIGN_URL_REFUSAL);
					return false;
				}
				return true;
			};
			const commitUpload = async (f, at) => {
				const fam = f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : f.type.startsWith("audio/") ? "audio" : null;
				if (fam === null) {
					setFileError(modsNotMediaLine(f.name));
					return;
				}
				const up = REF_UPLOAD_SPEC[fam];
				if (f.size > up.maxMb * 1024 * 1024) {
					setFileError(`file too large (max ${up.maxMb} MB)`);
					return;
				}
				try {
					const data = await (0, _melite_card_base_client.readAsDataURL)(f);
					setFileError(null);
					setChips(at === null ? [...chips, data] : chips.map((x, idx) => idx === at ? data : x));
				} catch {
					setFileError("could not read that file");
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.refRow,
				"data-testid": "tl-call-mods-bucket",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
						tail: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(BusCount, {
							total: bus.length,
							cap,
							over,
							overrides,
							overridesWord: studioCopy.countMergedTail,
							title: modsTailLine({
								count: bus.length,
								cap,
								over,
								overrides,
								declaredCount: declared.length
							}),
							testId: "tl-call-mods-count"
						}),
						children: label
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.chips,
						children: [
							declared.map((path) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DeclaredChip, {
								url: path,
								kind: "mod",
								onRemove: onDeclaredRemove === void 0 ? void 0 : () => onDeclaredRemove(path),
								removeLabel: studioCopy.modDeclaredRemoveTitle(path)
							}, `declared-${path}`)),
							chips.map((chip, ci) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SourceRow, {
								label: chip.startsWith("data:") ? studioCopy.uploadChipLabel(ci + 1) : declaredShortName(chip),
								kind: "file",
								media: "mod",
								value: displaySource(chip, chipUrl),
								onEdit: (v) => {
									if (v === "") setChips(chips.filter((_, x) => x !== ci));
									else if (commitListingChip(v)) {
										setFileError(null);
										setChips(chips.map((x, idx) => idx === ci ? chipOfListing(v) : x));
									}
								},
								candidates,
								loadMedia: _melite_card_base_client.fetchMediaLibrary,
								onFile: (f) => {
									commitUpload(f, ci);
								}
							}, `modchip-${ci}`)),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SourceRow, {
								label: `+ ${label.toLowerCase()}`,
								ariaLabel: `+ ${label.toLowerCase()}`,
								kind: "file",
								media: "mod",
								hideLabel: true,
								candidates,
								loadMedia: _melite_card_base_client.fetchMediaLibrary,
								onEdit: (v) => {
									if (v !== "" && commitListingChip(v)) {
										setFileError(null);
										setChips([...chips, chipOfListing(v)]);
									}
								},
								onFile: (f) => {
									commitUpload(f, null);
								}
							})
						]
					}),
					fileError && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						"data-testid": "tl-call-mods-error",
						className: studio_module_css_default.fileErr,
						children: fileError
					})
				]
			});
		}
		/** One focused model-call card (monolith lines 3418–3466 + 3641–3844;
		*  the prompt block lives in CallCardPrompt). */
		function CallCard({ c, i, deps }) {
			const { selected, fps, layerA, knobFields, callCardRefs, artifactIndex, linkGroups, guideLinks, refArtifacts, handlePromptDelete, handlePromptUpdate, enhanceOne, undoEnhance, enhancing, enhanceErr, enhanceUndo, setCallSpan, setCallGuide, setCallTransition, setCallRefs, setCallKnob, voicePinnedCalls, audioClipsPresent, setLayerAKey } = deps;
			const modsListing = deps.modsListing;
			const [knobsOpen, setKnobsOpen] = (0, react.useState)(false);
			if (selected != null && i !== selected.callIdx) return null;
			const activeKnobs = c.knobs ? Object.keys(c.knobs).length : 0;
			const callSelected = selected?.callIdx === i;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				"data-call-card": i,
				"data-guides": GUIDE_KINDS.filter((k) => (c[k] ?? "").trim()).join(" ") || void 0,
				"data-knobs": activeKnobs || void 0,
				"data-selected": callSelected ? "true" : void 0,
				ref: (el) => {
					callCardRefs.current[i] = el;
				},
				className: (0, _melite_card_base_client.cn)(studio_module_css_default.callCard, callSelected && studio_module_css_default.callCardSel),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.cardHead,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: studio_module_css_default.cardId,
								children: studioCopy.modelCallHead(i)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: studio_module_css_default.cardSpan,
								title: cardSpanLine(c.start_frame, c.end_frame, deliveredFrames(c, i)),
								children: studioCopy.spanReadout(c.start_frame, c.end_frame, ((c.end_frame - c.start_frame) / fps).toFixed(1), (deliveredFrames(c, i) / fps).toFixed(1))
							}),
							activeKnobs > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Pill, {
								className: studio_module_css_default.knobTag,
								children: studioCopy.knobTag(activeKnobs)
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: "Delete this call — its span merges into the neighbor",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									onClick: () => handlePromptDelete(`call-${i}`),
									"aria-label": studioCopy.deleteCallAria(i),
									className: studio_module_css_default.delBtn,
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineRegular, { className: studio_module_css_default.sz10 }),
										" ",
										studioCopy.deleteAction
									]
								})
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CallCardPrompt, {
						c,
						i,
						handlePromptUpdate,
						enhanceOne,
						undoEnhance,
						enhancing,
						enhanceErr,
						enhanceUndo
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.spanRow,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: studio_module_css_default.spanLabel,
								children: studioCopy.spanWord
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SpecAtom, {
								f: {
									name: `call_${i}_start_frame`,
									label: studioCopy.callStartLabel(i),
									type: "number",
									min: 0,
									step: 1
								},
								value: c.start_frame,
								placeholder: "",
								onEdit: (_, v) => {
									const n = parseFrameEdit(v);
									if (n !== void 0) setCallSpan(i, "start", n);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: studio_module_css_default.spanDash,
								children: "–"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SpecAtom, {
								f: {
									name: `call_${i}_end_frame`,
									label: studioCopy.callEndLabel(i),
									type: "number",
									min: 0,
									step: 1
								},
								value: c.end_frame,
								placeholder: "",
								onEdit: (_, v) => {
									const n = parseFrameEdit(v);
									if (n !== void 0) setCallSpan(i, "end", n);
								}
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: studioCopy.spanNote,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: studio_module_css_default.spanInfo,
									"data-testid": "tl-span-info",
									children: "ⓘ"
								})
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.callRefs,
						"data-testid": "tl-call-refs",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.refsHead }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: studio_module_css_default.callRefsBody,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefsBucket, {
									label: studioCopy.imagesBusLabel,
									kind: "image",
									cap: REF_CAPS.images,
									overWord: studioCopy.overBusTail,
									countTestId: "tl-call-ref-images",
									countTitle: ({ total, over, overrides, declaredCount }) => over ? `${total} image slots claimed — the bus holds ${REF_CAPS.images}; the compose slices the overflow` : `${total} of ${REF_CAPS.images} image slots on the bus${overrides ? " — this call overrides the card defaults" : declaredCount > 0 ? " — the card defaults (add a chip to override)" : ""}`,
									addLabel: studioCopy.addRefImage,
									value: c.refs?.images,
									artifacts: refArtifacts,
									onChange: (next) => setCallRefs(i, "images", next),
									declared: normalizeDeclaredRefs(layerA?.ref_images),
									errorTestId: "tl-call-ref-images-error"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefsBucket, {
									label: studioCopy.refVideos,
									addLabel: studioCopy.addRefVideo,
									kind: "video",
									cap: REF_CAPS.videos,
									value: c.refs?.videos,
									artifacts: refArtifacts,
									onChange: (v) => setCallRefs(i, "videos", v),
									declared: normalizeDeclaredRefs(layerA?.ref_videos),
									errorTestId: "tl-call-ref-videos-error"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefsBucket, {
									label: studioCopy.refAudios,
									addLabel: studioCopy.addRefAudio,
									kind: "audio",
									cap: REF_CAPS.audios,
									value: c.refs?.audios,
									artifacts: refArtifacts,
									onChange: (v) => setCallRefs(i, "audios", v),
									declared: normalizeDeclaredRefs(layerA?.ref_audios),
									disabled: audioClipsPresent || (voicePinnedCalls?.has(i) ?? false),
									disabledHint: audioClipsPresent ? "THE BLOCKER: the timeline carries audio clips — the clips own the model's audio inputs; clear the D-M-E lanes to use reference audio" : "a dialogue/sfx clip pins this window — the pin owns its audio conditioning (remove the clip or move it to hear this input again)",
									errorTestId: "tl-call-ref-audios-error"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModsBucket, {
									label: studioCopy.refMods,
									cap: REF_CAPS.refmods,
									value: c.refs?.mods,
									onChange: (v) => setCallRefs(i, "mods", v),
									declared: normalizeDeclaredRefs(layerA?.ref_mods),
									listing: modsListing,
									artifacts: refArtifacts,
									onDeclaredRemove: setLayerAKey === void 0 ? void 0 : (path) => {
										const kept = normalizeDeclaredRefs(layerA?.ref_mods).filter((p) => p !== path);
										setLayerAKey("ref_mods", kept.length ? kept : void 0);
									}
								})
							]
						})]
					}),
					i > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.callRefs,
						"data-testid": "tl-call-seam-mode",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, { children: studioCopy.seamModeHead }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: studio_module_css_default.seamModeRow,
							role: "group",
							"aria-label": studioCopy.seamModeAria,
							children: [
								[
									"cut",
									studioCopy.seamModeStock,
									studioCopy.seamModeStockTip
								],
								[
									"extend",
									studioCopy.seamModeCarry,
									studioCopy.seamModeCarryTip
								],
								[
									"carry+keyframe",
									studioCopy.seamModeCarryKeyframe,
									studioCopy.seamModeCarryKeyframeTip
								]
							].map(([value, label, tip]) => {
								const active = (c.transition ?? "extend") === value;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
									tip,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: active ? "primary" : "outline",
										size: "sm",
										className: studio_module_css_default.seamModeBtn,
										"aria-pressed": active,
										"aria-label": `${studioCopy.seamModeAria}: ${label}`,
										onClick: () => setCallTransition(i, value),
										children: label
									})
								}, value);
							})
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.DisclosureRow, {
						className: studio_module_css_default.knobFold,
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconSlidersTwoOutlineRegular, { size: 14 }),
						title: studioCopy.knobsHead,
						open: knobsOpen,
						expandable: true,
						expandOnRowClick: true,
						onToggle: () => {
							setKnobsOpen((v) => !v);
						},
						keepContentWhenOpen: true,
						collapsedContent: activeKnobs > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Pill, {
							className: studio_module_css_default.knobCount,
							children: activeKnobs
						}) : null,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: studio_module_css_default.knobGrid,
							children: KNOB_ORDER.map((knob) => {
								if (SECOND_PASS_KNOBS.has(knob) && layerA?.second_pass_enabled !== true) return null;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.OverlayKnob, {
									name: knob,
									field: knobFields[knob],
									value: c.knobs?.[knob],
									base: layerA?.[knob],
									ariaLabel: studioCopy.callKnobAria(i, knob),
									onEdit: (v) => setCallKnob(i, knob, v)
								}, knob);
							})
						})
					})
				]
			}, i);
		}
		// src/ui/studio/CallCardsPanel.tsx
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*
		* DEFECT B (operator 2026-11-06): the keyframe editor is its OWN
		* STANDALONE SUBVIEW — the CALL modal submenu's grammar, mirrored.
		* When kfView is open the rail renders the keyframe panel ALONE:
		* Layer A (the run fold) and Layer B (the call cards) are banned
		* from rendering alongside it. Inside the subview: the add door is
		* an UPLOAD ICON beside the title (the audio-lane grammar — never a
		* timeline-bar lane icon), and the rows work like the audio upload
		* inputs — a pick icon per row, NO input image square.
		*/
		/** Layer B rail: compact call rows ⇄ focused call editor + the
		*  standalone keyframes subview (defect B, 2026-11-06). */
		function CallCardsPanel({ calls, selected, setSelected, fps, sourceOptions, keyframes, handleKeyframeMove, handleKeyframeDelete, setKeyframeImage, kfView, exitKfView, addKeyframeWithImage, playheadDocFrame, deps }) {
			const [kfUploadErrors, setKfUploadErrors] = (0, react.useState)({});
			const setKfUploadError = (i, err) => {
				setKfUploadErrors((prev) => ({
					...prev,
					[i]: err
				}));
			};
			const [kfAddError, setKfAddError] = (0, react.useState)(null);
			const pickRow = (0, react.useRef)(0);
			const kfField = () => ({
				name: "keyframe:frame",
				label: studioCopy.imageGuideLane,
				type: "file"
			});
			const flowRows = sourceOptions.map((o) => ({
				id: o.name,
				label: `${o.title} · ${o.name}`,
				url: deps.artifactIndex.byName.get(o.name) ?? ""
			}));
			/** Both pick doors ride refUtils' commitKeyframePinImage — the
			*  judge + the fit in one seat (E7, KF-A(1): the name arm's fit).
			*  The refusal's words ride the door's own error seat. */
			const { square: kfAddSquare, wireMenu: kfAddMenu } = (0, _melite_card_base_client.useSquareProvider)((_name, v) => {
				if (typeof v !== "string" || v === "") return;
				commitKeyframePinImage(v, deps.artifactIndex.byUrl, deps.layerA?.width ?? 1344, deps.layerA?.height ?? 768).then((got) => {
					if ("refusal" in got) {
						setKfAddError(got.refusal);
						return;
					}
					setKfAddError(null);
					addKeyframeWithImage(got.image, playheadDocFrame);
				});
			}, {
				candidates: flowRows,
				loadMedia: loadImageMedia,
				onFile: (file) => {
					const err = refUploadError(file, "image");
					if (err !== null) {
						setKfAddError(err);
						return;
					}
					(async () => {
						try {
							const raw = await (0, _melite_card_base_client.readAsDataURL)(file);
							addKeyframeWithImage(await fitImageToAspect(raw, deps.layerA?.width ?? 1344, deps.layerA?.height ?? 768), playheadDocFrame);
							setKfAddError(null);
						} catch {
							setKfAddError(REF_READ_ERROR);
						}
					})();
				}
			});
			const { square: kfRowSquare, wireMenu: kfRowMenu } = (0, _melite_card_base_client.useSquareProvider)((_name, v) => {
				if (typeof v !== "string" || v === "") return;
				const i = pickRow.current;
				commitKeyframePinImage(v, deps.artifactIndex.byUrl, deps.layerA?.width ?? 1344, deps.layerA?.height ?? 768).then((got) => {
					if ("refusal" in got) {
						setKfUploadError(i, got.refusal);
						return;
					}
					setKeyframeImage(i, got.image);
					setKfUploadError(i, null);
				});
			}, {
				candidates: flowRows,
				loadMedia: loadImageMedia,
				onFile: (file) => {
					const i = pickRow.current;
					const err = refUploadError(file, "image");
					if (err !== null) {
						setKfUploadError(i, err);
						return;
					}
					(async () => {
						try {
							const raw = await (0, _melite_card_base_client.readAsDataURL)(file);
							setKeyframeImage(i, await fitImageToAspect(raw, deps.layerA?.width ?? 1344, deps.layerA?.height ?? 768));
							setKfUploadError(i, null);
						} catch {
							setKfUploadError(i, REF_READ_ERROR);
						}
					})();
				}
			});
			if (kfView) return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.panel,
				"data-testid": "tl-keyframe-panel",
				children: [
					kfAddMenu,
					kfRowMenu,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: studio_module_css_default.focusHead,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RailBackButton, { onClick: exitKfView }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
								tail: studioCopy.keyframesHint,
								children: studioCopy.keyframesTitle
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
								tip: studioCopy.kfAddTip,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
									variant: "ghost",
									size: "sm",
									"data-testid": "tl-kf-add",
									"aria-label": studioCopy.kfAddAria,
									className: studio_module_css_default.uploadBtn,
									onClick: (e) => {
										kfAddSquare(kfField())?.verbs.onPick?.(e.currentTarget);
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Upload, { "aria-hidden": true })
								})
							})
						]
					}),
					kfAddError != null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						"data-testid": "tl-kf-add-error",
						className: studio_module_css_default.fileErr,
						children: kfAddError
					}),
					keyframes.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.EmptyState, {
						variant: "bare",
						className: studio_module_css_default.kfEmpty,
						title: studioCopy.kfEmptyNote
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: studio_module_css_default.compactList,
						children: keyframes.map((k, i) => {
							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								"data-kf-row": i,
								"data-wired": k.image.trim() ? "true" : "false",
								className: studio_module_css_default.kfRow,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
										tip: studioCopy.kfAddTip,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											variant: "ghost",
											size: "sm",
											"data-testid": `tl-kf-source-${i}`,
											"aria-label": studioCopy.kfRowPickAria(i),
											className: studio_module_css_default.uploadBtn,
											onClick: (e) => {
												pickRow.current = i;
												kfRowSquare(kfField())?.verbs.onPick?.(e.currentTarget);
											},
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Upload, { "aria-hidden": true })
										})
									}),
									kfUploadErrors[i] != null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										"data-testid": `tl-kf-source-error-${i}`,
										className: studio_module_css_default.fileErr,
										children: kfUploadErrors[i]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: studio_module_css_default.kfTime,
										title: studioCopy.keyframeFrameLabel(i),
										children: studioCopy.secondsLabel((k.frame / fps).toFixed(2))
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.Tip, {
										tip: studioCopy.deleteKeyframeTip,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
											variant: "ghost",
											onClick: () => handleKeyframeDelete(`kf-${i}`),
											"aria-label": studioCopy.deleteKeyframeAria(i),
											className: studio_module_css_default.kfDel,
											children: "×"
										})
									})
								]
							}, i);
						})
					})
				]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: studio_module_css_default.panel,
				"data-testid": "tl-call-panel",
				children: [selected != null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: studio_module_css_default.focusHead,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RailBackButton, { onClick: () => {
						setSelected(null);
					} }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
						tail: studioCopy.previewCutMeta(selected.callIdx, calls.length),
						children: studioCopy.modelCallHead(selected.callIdx)
					})]
				}), selected != null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: studio_module_css_default.focusList,
					children: calls.map((c, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CallCard, {
						c,
						i,
						deps
					}, i))
				})]
			}) });
		}
		// ../../web-kit/contracts/src/filmMix.ts
		/** Parse raw audio_clips rows — the card's one law for what a clip
		*  IS: a src without a numeric start_frame refuses loud (never a
		*  silent misplacement); a row that states anything without src
		*  refuses loud (never a silent phantom row); only the contentless
		*  row (no stated key at all) is junk and skips; the class auto law
		*  (text → dialogue, textless → music) rides here. */
		function parseFilmMixClips(rows) {
			const clips = [];
			const INT_STRING = /^[+-]?\d+$/;
			const wireInt = (x) => typeof x === "string" && INT_STRING.test(x.trim()) ? Number(x.trim()) : x;
			for (const c of rows) {
				if (c === null || typeof c !== "object") continue;
				const row = c;
				row["start_frame"] = wireInt(row["start_frame"]);
				row["dur_frames"] = wireInt(row["dur_frames"]);
				row["in_frames"] = wireInt(row["in_frames"]);
				const src = typeof row.src === "string" ? row.src.trim() : "";
				if (src === "") {
					if (row.start_frame !== void 0 || row.dur_frames !== void 0 || typeof row.text === "string" && row.text.trim() !== "" || typeof row.class === "string" && row.class.trim() !== "" || typeof row.id === "string" && row.id.trim() !== "" || typeof row.name === "string" && row.name.trim() !== "") throw new Error("audio_clips: a positioned clip row has no src — the film mix cannot place a source-less row");
					if (Object.keys(row).some((k) => row[k] !== void 0)) throw new Error("audio_clips: a clip row has no src — the film mix cannot mix a source-less row; state src or drop the row");
					continue;
				}
				if (typeof row.start_frame !== "number" || !Number.isFinite(row.start_frame)) throw new Error(`audio_clips: a clip with src but no numeric start_frame — the audio lanes own placement (re-add the clip)`);
				const dur = typeof row.dur_frames === "number" && Number.isFinite(row.dur_frames) && row.dur_frames > 0 ? row.dur_frames : 0;
				let srcIn = 0;
				if (row.in_frames !== void 0) {
					if (typeof row.in_frames !== "number" || !Number.isFinite(row.in_frames) || row.in_frames < 0) throw new Error(`audio_clips: a clip with in_frames ${JSON.stringify(row.in_frames)} — the source in-point must be a non-negative number of frames (omit to play from the head)`);
					srcIn = row.in_frames;
				}
				const text = typeof row.text === "string" ? row.text.trim() : "";
				const clsRaw = typeof row.class === "string" ? row.class.trim().toLowerCase() : "";
				if (clsRaw !== "" && clsRaw !== "dialogue" && clsRaw !== "sfx" && clsRaw !== "music") throw new Error(`audio_clips: unknown class "${clsRaw}" — dialogue | sfx | music (omit for auto: text → dialogue, else music)`);
				const cls = clsRaw !== "" ? clsRaw : text !== "" ? "dialogue" : "music";
				clips.push({
					src,
					start: row.start_frame,
					dur,
					srcIn,
					text,
					cls
				});
			}
			return clips;
		}
		// src/ui/studio/docHydrate.ts
		/** Card-level ref lists hydrate to arrays; absent/empty stays absent
		* (undefined = the compose sees no declared surface — same as today). */
		function optRefs(raw, k) {
			const list = normalizeDeclaredRefs(raw?.[k]);
			return list.length > 0 ? list : void 0;
		}
		function arrayValue(value, field) {
			if (Array.isArray(value)) return value;
			if (typeof value !== "string" || !value.trimStart().startsWith("[")) return [];
			try {
				return JSON.parse(value);
			} catch {
				console.error(`VideoTimelineStudio: params.${field} is array-shaped but unparseable — the audio timeline is corrupt; the film composes WITHOUT it. Fix or re-author the clips.`);
				return [];
			}
		}
		function hydrateAudioClips(value) {
			const clips = [];
			for (const [index, raw] of arrayValue(value, "audio_clips").entries()) {
				if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
					console.warn(`VideoTimelineStudio: audio_clips[${index}] is not a clip row — dropped.`);
					continue;
				}
				const row = raw;
				let parsed;
				try {
					parsed = parseFilmMixClips([{ ...row }])[0];
				} catch (e) {
					console.warn(`VideoTimelineStudio: audio_clips[${index}] failed to hydrate (${String(e).slice(0, 120)}) — dropped; the film composes without this clip.`);
					continue;
				}
				if (parsed === void 0) {
					console.warn(`VideoTimelineStudio: audio_clips[${index}] carries no src and no position — not a clip row; dropped.`);
					continue;
				}
				const id = typeof row.id === "string" && row.id.trim() !== "" ? row.id.trim() : `aclip-${index}`;
				const fallbackName = parsed.src.startsWith("data:") ? `clip-${index}` : parsed.src.split("/").pop();
				const name = typeof row.name === "string" && row.name.trim() !== "" ? row.name.trim() : fallbackName;
				const gain = typeof row.gain === "number" && Number.isFinite(row.gain) ? row.gain : void 0;
				clips.push({
					id,
					name,
					src: parsed.src,
					start_frame: parsed.start,
					dur_frames: parsed.dur,
					...gain !== void 0 ? { gain } : {},
					...typeof row.class === "string" && row.class.trim() !== "" ? { class: parsed.cls } : {},
					...parsed.text !== "" ? { text: parsed.text } : {}
				});
			}
			return clips.length > 0 ? clips : void 0;
		}
		/** The family's loras flavor catalog (id by filename) — the mod bag
		* resolves legacy lora knob picks; rows without a catalog match were
		* decorative (compose never read the knob pair) and drop. */
		const LORA_FILENAME_TO_ID = {
			"h3/minimax_h3_fl2v_lightx2v_v0.1_dareties_v4_step600_comfy_fro.safetensors": "h3_lightx2v_dareties",
			"h3/minimax_h3_fl2v_lightx2v_turbo_4to8step_v0.1-v1.0_768p_v4_step600_dareties.safetensors": "h3_lightx2v_turbo"
		};
		function migrateLayerARaw(raw) {
			if (raw === void 0) return raw;
			const out = {};
			for (const [k, v] of Object.entries(raw)) {
				const mapped = LEGACY_LAYERA_KEY[k] ?? k;
				out[mapped] = v;
			}
			const legacyName = typeof raw.lora_name === "string" ? raw.lora_name.trim() : "";
			if (legacyName !== "" && LORA_FILENAME_TO_ID[legacyName] !== void 0) {
				const bag = Array.isArray(out.loras) ? out.loras : [];
				bag.push({
					id: LORA_FILENAME_TO_ID[legacyName],
					strength: typeof raw.lora_strength === "number" ? raw.lora_strength : 1
				});
				out.loras = bag;
			}
			return out;
		}
		function hydrateLayerA(rawDoc) {
			const raw = migrateLayerARaw(rawDoc);
			const num = (k, d) => {
				const v = raw?.[k];
				const n = typeof v === "number" ? v : Number(v);
				return Number.isFinite(n) && n > 0 ? n : d;
			};
			const optNum = (k) => {
				const v = raw?.[k];
				if (v == null || v === "") return void 0;
				const n = Number(v);
				return Number.isFinite(n) ? n : void 0;
			};
			const optStr = (k) => typeof raw?.[k] === "string" && raw[k].trim() !== "" ? raw[k] : void 0;
			return {
				fps: (() => {
					const f = optNum("fps");
					return f !== void 0 && f > 0 ? f : void 0;
				})(),
				seed: num("seed", 42),
				shift_video: optNum("shift_video"),
				shift_audio: optNum("shift_audio"),
				steps: optNum("steps"),
				denoise: optNum("denoise"),
				width: optNum("width"),
				height: optNum("height"),
				length: optNum("length"),
				sampler_name: optStr("sampler_name"),
				sched_name: optStr("sched_name"),
				sla_enabled: raw?.sla_enabled !== false,
				sla_sparsity: optNum("sla_sparsity"),
				sla_block_size: raw?.sla_block_size === "32" || raw?.sla_block_size === "64" || raw?.sla_block_size === "128" ? raw.sla_block_size : void 0,
				sla_min_seq_len: optNum("sla_min_seq_len"),
				sla_dense_last_steps: optNum("sla_dense_last_steps"),
				sla_protect_audio: raw?.sla_protect_audio !== false,
				sla_stabilize_motion: raw?.sla_stabilize_motion !== false,
				sla_reference_protection: raw?.sla_reference_protection === "Off" || raw?.sla_reference_protection === "Light" || raw?.sla_reference_protection === "Heavy Enforcement" ? raw.sla_reference_protection : void 0,
				sla_dense_backend: raw?.sla_dense_backend === "comfy_kitchen" || raw?.sla_dense_backend === "pytorch" || raw?.sla_dense_backend === "auto" ? raw.sla_dense_backend : void 0,
				sla_dense_steps: typeof raw?.sla_dense_steps === "string" && /^\s*[0-9]+(-[0-9]+)?(\s*,\s*[0-9]+(-[0-9]+)?)*\s*$/.test(raw.sla_dense_steps) ? raw.sla_dense_steps.trim() : void 0,
				sla_disable_fp16_accum: raw?.sla_disable_fp16_accum === true,
				sharpen_enabled: raw?.sharpen_enabled === true,
				persist_latent: raw?.persist_latent === true,
				sharpen_method: raw?.sharpen_method === "rcas" || raw?.sharpen_method === "adaptive_usm" || raw?.sharpen_method === "high_pass" || raw?.sharpen_method === "deconvolution" ? raw.sharpen_method : void 0,
				sharpen_strength: optNum("sharpen_strength"),
				sharpen_radius: optNum("sharpen_radius"),
				sharpen_threshold: optNum("sharpen_threshold"),
				sharpen_iterations: optNum("sharpen_iterations"),
				interpolate_enabled: raw?.interpolate_enabled === true,
				interp_model: raw?.interp_model === "film_net_fp16.safetensors" || raw?.interp_model === "rife47.pth" ? raw.interp_model : void 0,
				interp_multiplier: optNum("interp_multiplier"),
				sr_switch: raw?.sr_switch === true,
				sr_model: raw?.sr_model === "seedvr2_ema_3b_fp16.safetensors" || raw?.sr_model === "seedvr2_ema_3b_fp8_e4m3fn.safetensors" ? raw.sr_model : void 0,
				sr_resolution: optNum("sr_resolution"),
				sr_color_correction: [
					"none",
					"lab",
					"wavelet",
					"wavelet_adaptive",
					"hsv",
					"adain"
				].includes(raw?.sr_color_correction) ? raw?.sr_color_correction : void 0,
				refmod_mode: raw?.refmod_mode === "Full Reference" ? "Full Reference" : void 0,
				refmod_pool: optNum("refmod_pool"),
				refmod_identity: optNum("refmod_identity"),
				refmod_save: raw?.refmod_save === false ? false : void 0,
				attention_backend: raw?.attention_backend === "pytorch attention" || raw?.attention_backend === "comfy kitchen attention" ? raw.attention_backend : void 0,
				second_pass_enabled: raw?.second_pass_enabled === true,
				refine_lora: typeof raw?.refine_lora === "string" && raw.refine_lora !== "" ? raw.refine_lora : void 0,
				refine_strength: optNum("refine_strength"),
				refine_steps: optNum("refine_steps"),
				refine_denoise: optNum("refine_denoise"),
				upscale_route: raw?.upscale_route === "latent_2x" ? "latent_2x" : void 0,
				upscale_model: typeof raw?.upscale_model === "string" && raw.upscale_model !== "" ? raw.upscale_model : void 0,
				ref_image_size: raw?.ref_image_size === "match" || raw?.ref_image_size === "max" ? raw.ref_image_size : void 0,
				loras: Array.isArray(raw?.loras) ? raw.loras.filter((r) => !!r && typeof r.id === "string").map((r) => {
					const steps = typeof r.steps === "number" && Number.isFinite(r.steps) ? r.steps : void 0;
					const strength = typeof r.strength === "number" && Number.isFinite(r.strength) ? r.strength : void 0;
					return {
						id: r.id,
						...strength !== void 0 ? { strength } : {},
						...steps !== void 0 ? { steps } : {}
					};
				}) : void 0,
				variant: optStr("variant"),
				quant: optStr("quant"),
				model: optStr("model"),
				...raw?.edit !== void 0 ? { edit: raw.edit } : {},
				...raw?.reshoot !== void 0 ? { reshoot: raw.reshoot } : {},
				audio_stem: optStr("audio_stem"),
				output_name: optStr("output_name"),
				audio_clips: (() => {
					const parsed = hydrateAudioClips(raw?.audio_clips);
					const stem = optStr("audio_stem");
					if (stem !== void 0 && parsed === void 0) return [stemToClip(stem, optNum("fps"))];
					return parsed;
				})(),
				ref_images: optRefs(raw, "ref_images"),
				ref_videos: optRefs(raw, "ref_videos"),
				ref_audios: optRefs(raw, "ref_audios"),
				ref_mods: optRefs(raw, "ref_mods"),
				ref_video_trims: Array.isArray(raw?.ref_video_trims) ? raw.ref_video_trims.filter((t) => !!t && typeof t === "object" && Number.isFinite(Number(t.start_time)) && Number.isFinite(Number(t.duration))).map((t) => ({
					start_time: Number(t.start_time),
					duration: Number(t.duration)
				})) : void 0,
				duck_depth_db: optNum("duck_depth_db")
			};
		}
		/** Layer A → the persisted doc shape: ONLY card wire keys, ONLY
		* non-undefined (undefined = absent = the family default rides — the
		* engine default must never be pinned by a control never touched).
		* THE CONTRACT (pinned by the studio-contract wall test): every key
		* here ∈ the h3-timeline card's declared surface and READ by
		* compose. fps and variant ARE card doc keys (card.ts's own list)
		* and the RunRecipe control writes fps — they ride when stated.
		*
		* THE DELETE RIDE (R2, 2026-10-27): the save door is per-key JSON
		* Merge Patch — an absent key leaves the persisted value standing.
		* A gesture that CLEARS a field (state → undefined, or "" / an
		* emptied array) therefore rode nothing and the old value survived
		* every save: silent-wrong-data on reload. With `base` (the
		* persisted doc's raw layer-A record) the serializer emits an
		* explicit `null` for exactly the keys the base carries whose
		* state is now cleared — the door's own delete. Keys whose state
		* exists but the serializer gates (sr_* under a false switch) ride
		* nothing and delete nothing: their state survives a refresh. */
		/** The layer-A serializer's emit loop — every key serialized when
		*  state exists (the `for` list in serializeLayerA below). Hoisted
		*  so the DELETE RIDE universe DERIVES from it: the loop and the
		*  universe cannot drift (audit A4, 2026-11-07: `length` was emitted
		*  here but the hand universe missed it — a base-carried length
		*  survived every save, never deletable). */
		const LAYERA_EMIT_LOOP_KEYS = [
			"fps",
			"variant",
			"quant",
			"shift_video",
			"shift_audio",
			"steps",
			"denoise",
			"width",
			"height",
			"length",
			"sampler_name",
			"sched_name",
			"sla_sparsity",
			"sla_block_size",
			"sla_min_seq_len",
			"sla_dense_last_steps",
			"sla_reference_protection",
			"sla_dense_backend",
			"sla_dense_steps",
			"sharpen_method",
			"sharpen_strength",
			"sharpen_radius",
			"sharpen_threshold",
			"sharpen_iterations",
			"interp_model",
			"interp_multiplier",
			"attention_backend",
			"duck_depth_db",
			"ref_image_size",
			"model",
			"audio_stem",
			"output_name"
		];
		/** THE WRITABLE MOD BAGS (the modleaf-add journey audit, 2026-11-09
		* — the operator's burn: "literally does nothing after I press
		* add"). The doc-plane bag keys the studio can author — ONE roster
		* for the emit loop, the delete-ride universe, and the Layer A
		* seats. The roster is hand-listed HERE only because the client
		* bundle must not carry the card def (card.ts drags the graph
		* chains); the studio-modbag-write wall derives the same roster from
		* the SERVED spec and reds by name the day a served kind lacks its
		* seat — the roster cannot drift silent. The legacy pre-collapse
		* spellings (replace/repair/extend/refine/upscale) stay OFF this
		* list by law: the studio writes the ONE modern key; a legacy bag a
		* pre-collapse doc carries rides merge-patch preserved and the
		* compose door translates it (compose-through). */
		const STUDIO_MOD_BAG_KEYS = [
			"edit",
			"reshoot",
			"loras"
		];
		/** The layer-A serializer's whole key universe — DERIVED: the emit
		*  loop above plus every special-cased emission (the always-emit
		*  out literal, the pin-equals-default booleans, the conditional
		*  riders) plus the writable mod bags. The DELETE RIDE gates on
		*  this set: a base key outside the universe (calls, keyframes,
		*  document — other doc planes) never deletes, whatever the state
		*  says. */
		const LAYERA_KEY_UNIVERSE = /* @__PURE__ */ new Set([
			...LAYERA_EMIT_LOOP_KEYS,
			...STUDIO_MOD_BAG_KEYS,
			"seed",
			"sla_protect_audio",
			"sla_stabilize_motion",
			"sla_disable_fp16_accum",
			"sharpen_enabled",
			"interpolate_enabled",
			"sr_switch",
			"sr_model",
			"sr_resolution",
			"sr_color_correction",
			"second_pass_enabled",
			"refine_lora",
			"refine_strength",
			"refine_steps",
			"refine_denoise",
			"persist_latent",
			"upscale_route",
			"upscale_model",
			"refmod_mode",
			"refmod_pool",
			"refmod_identity",
			"refmod_save",
			"sla_enabled",
			"audio_clips",
			"ref_images",
			"ref_videos",
			"ref_audios",
			"ref_mods",
			"ref_video_trims"
		]);
		function serializeLayerA(a, base) {
			const out = {
				seed: a.seed,
				sla_protect_audio: a.sla_protect_audio,
				sla_stabilize_motion: a.sla_stabilize_motion,
				sla_disable_fp16_accum: a.sla_disable_fp16_accum,
				sharpen_enabled: a.sharpen_enabled === true,
				interpolate_enabled: a.interpolate_enabled === true
			};
			const aRecord = a;
			for (const k of LAYERA_EMIT_LOOP_KEYS) {
				const v = aRecord[k];
				if (v !== void 0 && v !== "") out[k] = v;
			}
			for (const k of STUDIO_MOD_BAG_KEYS) {
				const v = aRecord[k];
				if (v !== void 0) out[k] = v;
			}
			if (a.sr_switch === true) {
				out.sr_switch = true;
				if (a.sr_model != null) out.sr_model = a.sr_model;
				if (a.sr_resolution != null) out.sr_resolution = a.sr_resolution;
				if (a.sr_color_correction != null) out.sr_color_correction = a.sr_color_correction;
			}
			if (a.second_pass_enabled === true) {
				out.second_pass_enabled = true;
				if (a.refine_lora != null && a.refine_lora !== "") out.refine_lora = a.refine_lora;
				if (a.refine_strength != null) out.refine_strength = a.refine_strength;
				if (a.refine_steps != null) out.refine_steps = a.refine_steps;
				if (a.refine_denoise != null) out.refine_denoise = a.refine_denoise;
				if (a.upscale_route != null && a.upscale_route !== "off") out.upscale_route = a.upscale_route;
				if (a.upscale_model != null && a.upscale_model !== "") out.upscale_model = a.upscale_model;
			}
			if (a.sla_enabled === false) out.sla_enabled = false;
			if (a.persist_latent === true) out.persist_latent = true;
			if (a.refmod_mode != null) out.refmod_mode = a.refmod_mode;
			if (a.refmod_pool != null) out.refmod_pool = a.refmod_pool;
			if (a.refmod_identity != null) out.refmod_identity = a.refmod_identity;
			if (a.refmod_save === false) out.refmod_save = false;
			if (a.audio_clips?.length) out.audio_clips = a.audio_clips;
			if (a.ref_images?.length) out.ref_images = a.ref_images;
			if (a.ref_videos?.length) out.ref_videos = a.ref_videos;
			if (a.ref_audios?.length) out.ref_audios = a.ref_audios;
			if (a.ref_mods?.length) out.ref_mods = a.ref_mods;
			if (a.ref_video_trims !== void 0 && a.ref_video_trims.length > 0) out.ref_video_trims = a.ref_video_trims;
			if (base !== void 0) {
				const cleared = (k, v) => k === "sla_enabled" ? v === void 0 || v === true : v === void 0 || v === "" || v === false || Array.isArray(v) && v.length === 0;
				const state = a;
				for (const k of Object.keys(base)) if (LAYERA_KEY_UNIVERSE.has(k) && !(k in out) && base[k] !== void 0 && base[k] !== null && cleared(k, state[k])) out[k] = null;
			}
			return out;
		}
		// src/ui/studio/docCalls.ts
		/** An array-SHAPED string that will not parse (or parses to a
		* non-array) is a CORRUPT calls/beats document — the 2026-08-30 crime
		* class ("the persist effect wrote 1 call back, and the multi-call
		* plan was destroyed permanently"). The parseable case self-heals
		* (parse → the mount commit writes it as a real array); the
		* corrupt case must never fall to the starter SILENTLY. The studio
		* shows the starter as VIEW state, the corruption is named loudly
		* here, and useShownDoc's sentinel treats the field as PRESENT so no
		* mount commit ever writes the starter back over the corrupt
		* source. Non-array-shaped strings ("not-json") are foreign values
		* the vocabulary has always tolerated — not this crime. */
		function corruptCallsField(raw) {
			for (const field of ["calls", "beats"]) {
				const v = raw[field];
				if (typeof v !== "string" || !v.trimStart().startsWith("[")) continue;
				try {
					if (Array.isArray(JSON.parse(v))) continue;
				} catch {}
				return field;
			}
			return null;
		}
		function hydrateCalls(raw, starter = true) {
			const corrupt = corruptCallsField(raw);
			if (corrupt !== null) console.error(`VideoTimelineStudio: params.${corrupt} is array-shaped but unparseable — the document is corrupt. The starter is shown as view state ONLY; nothing persists over the corrupt source until you edit.`);
			let callsRaw = raw.calls;
			if (typeof callsRaw === "string" && callsRaw.trimStart().startsWith("[")) try {
				const parsed = JSON.parse(callsRaw);
				if (Array.isArray(parsed)) callsRaw = parsed;
			} catch {}
			let beatsRaw = raw.beats;
			if (typeof beatsRaw === "string" && beatsRaw.trimStart().startsWith("[")) try {
				const parsed = JSON.parse(beatsRaw);
				if (Array.isArray(parsed)) beatsRaw = parsed;
			} catch {}
			const list = Array.isArray(callsRaw) && callsRaw.length > 0 ? callsRaw : Array.isArray(beatsRaw) && beatsRaw.length > 0 ? beatsRaw : null;
			if (!list) return starter ? STARTER_CALLS : [];
			const calls = [];
			for (const [index, c] of list.entries()) {
				if (typeof c !== "object" || c === null) {
					console.warn(`VideoTimelineStudio: calls[${index}] is not a call row — dropped.`);
					continue;
				}
				const r = c;
				const start = Number(r.start_frame);
				const end = Number(r.end_frame);
				if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
					console.warn(`VideoTimelineStudio: calls[${index}] has an unusable span (start_frame=${String(r.start_frame)}, end_frame=${String(r.end_frame)}) — dropped; a shot needs two finite frames with end > start.`);
					continue;
				}
				const call = {
					text: "",
					start_frame: Math.round(start),
					end_frame: Math.round(end)
				};
				const rawSegs = r.beats;
				if (Array.isArray(rawSegs) && rawSegs.length > 0) {
					const joined = [];
					for (const sg of rawSegs) if (typeof sg === "object" && sg !== null) {
						const t = sg.text;
						if (typeof t === "string" && t.trim()) joined.push(t.trim());
					}
					if (joined.length) {
						console.warn(`VideoTimelineStudio: call ${calls.length} carried prompt segments — their texts joined into the one prompt (segments were cut 2026-09-15; no words lost)`);
						call.text = joined.join(" ");
					}
				}
				if (!call.text.trim() && typeof r.text === "string") call.text = r.text;
				for (const kind of GUIDE_KINDS) {
					const src = r[kind];
					if (typeof src === "string" && src.trim()) call[kind] = src;
				}
				if (typeof r.last_frame === "string" && r.last_frame.trim()) call.last_frame = r.last_frame.trim();
				for (const kind of ["clip", "audio"]) {
					const src = r[kind];
					if (typeof src === "string" && src.trim()) console.warn(`VideoTimelineStudio: call ${calls.length} carried a ${kind} guide (${src}) — dropped; no compose arm reads a per-call ${kind} (the reference bus and the audio lanes own conditioning)`);
				}
				if (r.transition === "extend" || r.transition === "cut" || r.transition === "carry+keyframe") call.transition = r.transition;
				const refs = {};
				const rr = r.refs !== null && typeof r.refs === "object" && !Array.isArray(r.refs) ? r.refs : {};
				const im = joinRefList(rr.images ?? r.ref_images);
				const vi = joinRefList(rr.videos ?? r.ref_videos);
				const au = joinRefList(rr.audios ?? r.ref_audios);
				const mo = joinRefList(rr.mods);
				if (im) refs.images = im;
				if (vi) refs.videos = vi;
				if (au) refs.audios = au;
				if (mo) refs.mods = mo;
				if (Object.keys(refs).length) call.refs = refs;
				if (r.knobs !== null && typeof r.knobs === "object") {
					const knobs = {};
					for (const [rawK, v] of Object.entries(r.knobs)) {
						const k = migrateCallKnobKey(rawK);
						if (!CALL_KNOB_KEYS.has(k)) {
							console.warn(`VideoTimelineStudio: dropping unknown call knob "${rawK}" (the card's knob vocabulary)`);
							continue;
						}
						if (v === null || v === void 0 || v === "") continue;
						const target = knobs;
						if (k === "length" || k === "steps" || k === "denoise" || k === "shift_video" || k === "shift_audio" || k === "sla_sparsity" || k === "sla_min_seq_len" || k === "sla_dense_last_steps" || k === "sharpen_strength" || k === "sharpen_radius" || k === "sharpen_threshold" || k === "sharpen_iterations" || k === "interp_multiplier") {
							const n = Number(v);
							if (Number.isFinite(n)) target[k] = n;
						} else if (k === "sampler_name" || k === "sched_name") {
							if (typeof v === "string" && v.trim()) target[k] = v;
						} else if (k === "sla_block_size") {
							if (v === "32" || v === "64" || v === "128") target.sla_block_size = v;
						} else if (k === "sla_reference_protection") {
							if (v === "Off" || v === "Light" || v === "Heavy Enforcement") target.sla_reference_protection = v;
						} else if (k === "sla_dense_backend") {
							if (v === "comfy_kitchen" || v === "pytorch" || v === "auto") target.sla_dense_backend = v;
						} else if (k === "sla_dense_steps") {
							if (typeof v === "string" && /^[0-9]+(-[0-9]+)?(,[0-9]+(-[0-9]+)?)*$/.test(v.trim())) target.sla_dense_steps = v.trim();
						} else if (k === "sharpen_method") {
							if (v === "rcas" || v === "adaptive_usm" || v === "high_pass" || v === "deconvolution") target.sharpen_method = v;
						} else if (k === "interp_model") {
							if (v === "film_net_fp16.safetensors" || v === "rife47.pth") target.interp_model = v;
						} else {
							const b = typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : void 0;
							if (b !== void 0) target[k] = b;
						}
					}
					if (Object.keys(knobs).length) call.knobs = knobs;
				}
				calls.push(call);
			}
			if (calls.length === 0) return starter ? STARTER_CALLS : [];
			return healOffGridCalls(calls.sort((a, b) => a.start_frame - b.start_frame));
		}
		/** The keyframe pin channel's hydration (the keyframe lane's shape,
		*  2026-11-05: `{image, frame}` — FILM-absolute frame, square-grammar
		*  source). Forgiving like every channel: non-object rows and rows
		*  without a finite frame skip. LEGACY MIGRATION (the kinded rows —
		*  `{frame, kind, source}`): the `source` alias rides onto `image`
		*  for image-kind (and kind-absent) rows — no source lost; clip/audio
		*  rows drop with a LOUD warn (the pin channel is image pins only;
		*  a clip/audio diamond never had a compose meaning — the last_frame
		*  precedent: named, never silent). Sorted by frame (the plan
		*  vocabulary is sorted pins — hydrateCalls' own law).
		*
		* THE ANCHOR SEAT'S UI LEG (the timeline-visibility cure, 2026-11-13):
		* `anchor` is the doc-level anchor shorthand the compose reads —
		* `p.image ?? p.image_name ?? p.ref_image` (schema.ts admits all three
		* guide spellings; the agent docs teach `params.image` as "the frame-0
		* shorthand for the same rail"). The shorthand and a frame-0 pin are
		* ONE SEAT: the any-frame setup law lifts a frame-0 row onto the
		* anchor and seats the anchor when no row overrides it. The projection
		* used to read only the pin spelling, so an agent-authored anchor
		* composed while the timeline card showed nothing — the
		* authored-but-not-shown split. When the pins hold no frame-0 row, the
		* anchor rides the lane as the frame-0 pin it already is. View-side
		* only: no write fires until an operator gesture, and a gesture
		* materializes the pin under the compose's own precedence (a frame-0
		* row overrides the anchor at the lift), so the shown lane never
		* disagrees with what composes.
		*
		* @param raw the persisted `keyframes` array (any legacy spelling).
		* @param anchor the doc-level anchor shorthand value (undefined =
		*   the doc states no anchor; a non-string rides as none). */
		function hydrateKeyframes(raw, anchor) {
			const out = [];
			if (Array.isArray(raw)) for (const k of raw) {
				if (typeof k !== "object" || k === null) continue;
				const r = k;
				const frame = Number(r.frame);
				if (!Number.isFinite(frame)) continue;
				const kind = typeof r.kind === "string" && r.kind !== "" ? r.kind : "image";
				const legacySource = typeof r.source === "string" ? r.source : "";
				const image = typeof r.image === "string" ? r.image : legacySource;
				if (kind !== "image") {
					console.warn(`VideoTimelineStudio: keyframe at frame ${Math.round(frame)} carried kind "${kind}" — dropped; the pin channel is image pins (a ${kind} diamond had no compose meaning)`);
					continue;
				}
				out.push({
					image,
					frame: Math.round(frame)
				});
			}
			if (!out.some((k) => k.frame === 0) && typeof anchor === "string" && anchor.trim() !== "") out.push({
				image: anchor.trim(),
				frame: 0
			});
			return out.sort((a, b) => a.frame - b.frame);
		}
		/** The keyframes channel's persisted shape (the sorted-write law,
		*  2026-11-05): vocabulary-only rows `{image, frame}`, sorted by
		*  frame — the door never carries a stale kind/source spelling, and
		*  row order is the frame order (the retirement digest is
		*  order-sensitive, so both doors ride THIS serializer). */
		function serializeKeyframes(kfs) {
			return [...kfs].sort((a, b) => a.frame - b.frame).map((k) => ({
				image: k.image,
				frame: k.frame
			}));
		}
		const hasKnobs = (c) => !!c.knobs && Object.keys(c.knobs).length > 0;
		/** Document → bar prompts. end_frame inclusive; uuid is the call's index
		* (index-derived ids are stable for the life of a gesture — no gesture
		* spans a structural change, and every render re-derives consistently).
		* `override` = the call carries per-call knobs → the cyan dot (Layer C
		* shows where a call departs from the run's globals). */
		function callsToPrompts(calls, fps) {
			const clock = typeof fps === "number" && fps > 0 ? fps : 24;
			return calls.map((c, i) => ({
				uuid: `call-${i}`,
				text: studioCopy.clipHeader(i, ((c.end_frame - c.start_frame) / Math.max(1, clock)).toFixed(1), c.text ?? ""),
				start_frame: c.start_frame,
				end_frame: c.end_frame - 1,
				color: null,
				override: hasKnobs(c),
				audio: !!(c.audio ?? "").trim(),
				refImages: (() => {
					return splitRefList(c.refs?.images).length + ((c.image ?? "").trim() ? 1 : 0);
				})(),
				seam: c.transition === "cut" ? "cut" : c.transition === "carry+keyframe" ? "carry+keyframe" : "extend"
			}));
		}
		/** The chip thumb's displayable-source check (slice 3, 2026-11-05):
		*  the SHARED isImageUrl rule (card-base square.ts — the same law the
		*  Link2 groups ride: data:image/blob, or an http(s)/root-relative
		*  path with an image extension). Anything else is a bare artifact
		*  NAME (or a foreign seat) — the derived view resolves names through
		*  artifactIndex.byName, and an unresolvable name leaves the thumb
		*  ABSENT (the diamond-only chip — never a broken <img>).
		*
		* @param src the pin's square-grammar source.
		* @returns true when the source renders in an <img> verbatim. */
		function displayableThumbUrl(src) {
			return src !== "" && (0, _melite_card_base_client.isImageUrl)(src);
		}
		/** Document keyframes → bar diamonds. Same index-derived uuid contract.
		*  Every pin rides the IMAGE track — the pin channel is image pins
		*  (the keyframe lane's design); the clip/audio lane decls stay for
		*  the strip's track table, they simply carry no diamonds. Legacy/
		*  frame-exact keyframes only — beat-attached guides are NOT lane
		*  diamonds (2026-08-15): the beat is one entity and its guides live in
		*  the beat panel; the lanes render only when the document actually
		*  carries hand keyframes. (Slice 3) a displayable source rides the
		*  chip's `thumbUrl` (displayableThumbUrl — names resolve in the
		*  derived view, never here: this mapper stays index-free). */
		function keyframesToLanes(kfs) {
			return kfs.map((k, i) => {
				return {
					uuid: `kf-${i}`,
					track_id: "image",
					frame: k.frame < 0 ? 0 : k.frame,
					value: null,
					...displayableThumbUrl(k.image) ? { thumbUrl: k.image } : {}
				};
			});
		}
		/** Calls → the persisted document shape (the `calls` vocabulary, Layer
		* B): guide keys ride ONLY when non-blank (blank = none — the planner's
		* contract, kept here so the saved doc never carries "" noise); knobs
		* ride only when non-empty, and every knob value is written VERBATIM
		* (undefined was never stored — the setter deletes the key, so absent
		* IS inherit, never null). The prompt is ONE `text` — segments were
		* cut 2026-09-15 (hydration joins old beats' texts; the serializer
		* never writes beats). */
		function serializeCalls(calls) {
			return calls.map((c) => {
				const out = {
					text: c.text ?? "",
					start_frame: c.start_frame,
					end_frame: c.end_frame
				};
				for (const kind of GUIDE_KINDS) {
					const src = c[kind];
					if (src && src.trim()) out[kind] = src;
				}
				if (c.last_frame && c.last_frame.trim()) out.last_frame = c.last_frame.trim();
				if (c.transition === "extend" || c.transition === "cut" || c.transition === "carry+keyframe") out.transition = c.transition;
				if (c.refs) {
					const images = joinRefList(splitRefList(c.refs.images));
					const videos = joinRefList(splitRefList(c.refs.videos));
					const audios = joinRefList(splitRefList(c.refs.audios));
					const mods = joinRefList(splitRefList(c.refs.mods));
					if (images || videos || audios || mods) out.refs = {
						...images ? { images } : {},
						...videos ? { videos } : {},
						...audios ? { audios } : {},
						...mods ? { mods } : {}
					};
				}
				if (hasKnobs(c)) out.knobs = { ...c.knobs };
				return out;
			});
		}
		const callIndexOf = (id) => {
			const i = Number(id.replace(/^call-/, ""));
			return Number.isInteger(i) ? i : -1;
		};
		const kfIndexOf = (id) => {
			const i = Number(id.replace(/^kf-/, ""));
			return Number.isInteger(i) ? i : -1;
		};
		// src/ui/studio/pendingOps.ts
		/** The plain-face predicate the calls channel rides everywhere in
		* this file (THE STARTER PLAIN-FACE LAW, operator 2026-11-18: "WHY
		* DO I SEE THIS PROMPT ON RESHOOT BY DEFAULT … THIS PROMPT THAT
		* DOESN'T DO ANYTHING?"): the starter placeholder mints only for a
		* disarmed doc. One spelling, the starter-persist gate's own
		* (useShownDoc): `deriveCommissions(params).length === 0`. It must
		* ride projectDoc AND the op overlay's re-hydration — a `[]` calls
		* op under an armed bag would otherwise re-mint the starter in
		* overlayDoc and never retire (its healed digest could never equal
		* the empty doc it settled into). */
		function starterOwedFor(params) {
			return deriveCommissions(params).length === 0;
		}
		/** Canonical JSON for content comparison (A1, 2026-10-27): keys
		* sorted recursively, arrays order-preserved (row order is
		* semantic), undefined-valued keys SKIPPED (the door's own JSON
		* serialization drops them — `{k: undefined}` ≡ `{}` at the wire;
		* an explicit null is NOT undefined and stays, until patchView
		* strips it for retirement). JSON.stringify's key-order dependence
		* made retirement a coin flip — a settlement that wrote equal
		* content in a different key order left its op live forever.
		* Every comparison in this file (and useShownDoc's no-op law)
		* rides this digest. */
		function canonicalJson(v) {
			if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
			if (v !== null && typeof v === "object") {
				const rec = v;
				return `{${Object.keys(rec).filter((k) => rec[k] !== void 0).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(rec[k])}`).join(",")}}`;
			}
			return JSON.stringify(v) ?? "null";
		}
		/** The merge-patch view of a layer-A payload: an explicit null IS
		* the delete — after the door settles it, the key is simply ABSENT.
		* Retirement therefore compares both sides with nulls stripped: an
		* op carrying `{k: null}` retires exactly when the settled doc's
		* payload carries no `k` (P2's delete ride, 2026-10-27). */
		function patchView(v) {
			if (v !== null && typeof v === "object" && !Array.isArray(v)) {
				const out = {};
				for (const [k, val] of Object.entries(v)) if (val !== null) out[k] = val;
				return out;
			}
			return v;
		}
		/** Content-equal under the door's merge-patch semantics. */
		function settledEquals(a, b) {
			return canonicalJson(patchView(a)) === canonicalJson(patchView(b));
		}
		/** Pure projection: the bench row hydrated (the doc, verbatim). */
		function projectDoc(params) {
			return {
				calls: hydrateCalls({
					calls: params?.calls,
					beats: params?.beats
				}, starterOwedFor(params)),
				keyframes: hydrateKeyframes(params?.keyframes, params?.image ?? params?.image_name ?? params?.ref_image),
				layerA: hydrateLayerA(params)
			};
		}
		/** Serialize one projected channel into the door's shape (the
		*  retirement comparison's common currency). */
		function serializeChannel(doc, channel) {
			switch (channel) {
				case "calls": return serializeCalls(doc.calls);
				case "keyframes": return serializeKeyframes(doc.keyframes);
				case "layerA": return serializeLayerA(doc.layerA);
			}
		}
		/** An op's value healed into view space — the retirement
		*  comparison's honest currency (2026-11-06, the ghost wall's named
		*  blind spot, cured): the settled doc's channel is ALWAYS hydrated
		*  (the grid-heal rides hydrateCalls), so a raw-payload comparison
		*  could keep an off-grid op live forever — its digest never matches
		*  the healed doc it settled into. Both sides project; the op
		*  retires when the doc HEALS to it. overlayDoc already re-hydrates
		*  op values the same way — retirement now agrees with the shown
		*  doc. */
		function healedChannelValue(op, starter) {
			switch (op.channel) {
				case "calls": return serializeCalls(hydrateCalls({ calls: op.value }, starter));
				case "keyframes": return serializeKeyframes(hydrateKeyframes(op.value));
				case "layerA": return serializeLayerA(hydrateLayerA(op.value));
			}
		}
		/** The live ops: ops whose value the projected doc does not yet
		* contain. Derived per render — never bookkept, so nothing can
		* leak or go stale (an op is retired by the settlement itself).
		* @param starter the calls channel's plain-face flag (the law at
		* the file head) — it rides the healed comparison so an empty
		* calls op under an armed bag retires against the empty doc. */
		function liveOps(doc, ops, starter = true) {
			return ops.filter((op) => !settledEquals(serializeChannel(doc, op.channel), healedChannelValue(op, starter)));
		}
		/** The shown document: the projection with the live ops applied
		*  (latest op per channel wins; hydration re-runs so the shown doc
		*  is always well-formed view state, never raw payload).
		* @param starter the calls channel's plain-face flag (the law at
		* the file head) — it rides the op re-hydration so an empty calls
		* op under an armed bag shows [], never a re-minted starter. */
		function overlayDoc(doc, ops, starter = true) {
			const live = liveOps(doc, ops, starter);
			const latest = (channel) => {
				let out;
				for (const op of live) if (op.channel === channel && (out === void 0 || op.seq > out.seq)) out = op;
				return out;
			};
			const callsOp = latest("calls");
			const kfOp = latest("keyframes");
			const layerOp = latest("layerA");
			if (callsOp === void 0 && kfOp === void 0 && layerOp === void 0) return doc;
			return {
				calls: callsOp === void 0 ? doc.calls : hydrateCalls({
					calls: callsOp.value,
					beats: void 0
				}, starter),
				keyframes: kfOp === void 0 ? doc.keyframes : hydrateKeyframes(kfOp.value),
				layerA: layerOp === void 0 ? doc.layerA : hydrateLayerA(layerOp.value)
			};
		}
		// src/ui/studio/useShownDoc.ts
		/**
		* useShownDoc — THE COLLAPSE (the rework, 2026-10-27: one truth).
		*
		* THE LAW (DSH doc law: presenters are pure functions of durable
		* truth; the adapter owns writes; live incrementality is transient
		* and marked): the bench doc is the ONLY document state. This hook
		* holds NO mirror — it projects the row (projectDoc), overlays the
		* transient op log (overlayDoc), and commits every gesture
		* straight through the adapter (onSave) while appending the exact
		* sent value as an op. An op retires when the durable doc itself
		* contains it. No guard, no resend epoch, no unsettled probe, no
		* touched set — a stale refresh cannot rewrite stated content
		* because there is no second state to rewrite into.
		*
		* REPLACES useDocState (mirror + guard + epoch + probe + touched)
		* and useDocEffects' three persist arms (moved to the gesture).
		* The view-sync thirds (playhead clamp, selection scroll/guard)
		* live in useStudioViewSync — no save, no guards.
		*
		* THE LANE-LAW RETIREMENT (2026-11-15, the operator's gate-11 burn):
		* the old FLIP WRITER (B2, 2026-11-06) unstamped T4_ONLY residue
		* from any commit whose post-gesture doc derived t4r — the writer
		* that silently discarded the operator's finish knobs under a guide
		* flip. The t4r arm now mounts the post chain, no key is lane-dead,
		* and the writer is DELETED: a commit stores exactly the state the
		* operator sees. There is no family-conditional commit path left.
		*/
		function channelPayload(channel, value) {
			if (channel === "calls") return { calls: value };
			if (channel === "keyframes") return { keyframes: value };
			return value;
		}
		function useShownDoc(stage, onSave) {
			const projected = (0, react.useMemo)(() => projectDoc(stage.params), [canonicalJson(stage.params)]);
			const [ops, setOps] = (0, react.useState)([]);
			const seqRef = (0, react.useRef)(0);
			const projectedRef = (0, react.useRef)(projected);
			projectedRef.current = projected;
			const baseRef = (0, react.useRef)(stage.params);
			baseRef.current = stage.params;
			const opsRef = (0, react.useRef)(ops);
			opsRef.current = ops;
			const stageIdRef = (0, react.useRef)(stage.id);
			if (stageIdRef.current !== stage.id) {
				stageIdRef.current = stage.id;
				opsRef.current = [];
				setOps([]);
			}
			const params = stage.params;
			const rawList = Array.isArray(params?.calls) && (params?.calls).length > 0 ? params?.calls : Array.isArray(params?.beats) && (params?.beats).length > 0 ? params?.beats : null;
			const docArrivedRef = (0, react.useRef)(rawList !== null);
			if (!docArrivedRef.current && rawList !== null) {
				docArrivedRef.current = true;
				opsRef.current = opsRef.current.filter((o) => o.channel !== "calls");
				setOps(opsRef.current);
			} else if (docArrivedRef.current && rawList === null) docArrivedRef.current = false;
			const starterFace = deriveCommissions(params).length === 0;
			const starterOwed = rawList === null && corruptCallsField({
				calls: params?.calls,
				beats: params?.beats
			}) === null && starterFace;
			(0, react.useEffect)(() => {
				if (starterOwed) {
					const payload = serializeCalls(projectedRef.current.calls);
					onSave({ calls: payload });
					const op = {
						channel: "calls",
						value: payload,
						seq: seqRef.current++
					};
					opsRef.current = [op];
					setOps([op]);
				}
			}, [stage.id]);
			const live = (0, react.useMemo)(() => liveOps(projected, ops, starterFace), [
				projected,
				ops,
				starterFace
			]);
			const shown = (0, react.useMemo)(() => overlayDoc(projected, live, starterFace), [
				projected,
				live,
				starterFace
			]);
			/** Retract one appended op by its commit order (the P8 async arm —
			*  a mount-local helper, never a render read: refs stay the
			*  within-tick truth, state follows). */
			function dropOp(seq) {
				opsRef.current = opsRef.current.filter((o) => o.seq !== seq);
				setOps(opsRef.current);
			}
			const commit = (channel, serialize, getShown) => (u) => {
				const prev = getShown(overlayDoc(projectedRef.current, liveOps(projectedRef.current, opsRef.current, starterFace), starterFace));
				let payload = serialize(typeof u === "function" ? u(prev) : u);
				if (canonicalJson(payload) === canonicalJson(serialize(prev))) return;
				const answer = onSave(channelPayload(channel, payload));
				if (answer === false) return;
				const op = {
					channel,
					value: payload,
					seq: seqRef.current++
				};
				const seq = op.seq;
				const kept = opsRef.current.filter((o) => o.channel !== channel);
				opsRef.current = [...kept, op];
				setOps(opsRef.current);
				if (answer instanceof Promise) answer.then((landed) => {
					if (landed === false) dropOp(seq);
				}, () => {
					dropOp(seq);
				});
			};
			const updateCalls = (0, react.useMemo)(() => commit("calls", serializeCalls, (d) => d.calls), [onSave]);
			const updateKeyframes = (0, react.useMemo)(() => commit("keyframes", serializeKeyframes, (d) => d.keyframes), [onSave]);
			const updateLayerA = (0, react.useMemo)(() => commit("layerA", (v) => serializeLayerA(v, baseRef.current), (d) => d.layerA), [onSave]);
			const setLayerAKey = (0, react.useMemo)(() => (k, v) => {
				updateLayerA((prev) => prev[k] === v ? prev : {
					...prev,
					[k]: v
				});
			}, [updateLayerA]);
			return {
				calls: shown.calls,
				keyframes: shown.keyframes,
				layerA: shown.layerA,
				updateCalls,
				updateKeyframes,
				updateLayerA,
				setLayerAKey
			};
		}
		// src/ui/studio/useStudioViewSync.ts
		/**
		* useStudioViewSync — the collapse's view thirds (the rework).
		*
		* WHAT SURVIVED of useDocEffects: the playhead clamp, the
		* selection→sidebar scroll, and the stale-selection guard. NO
		* save, NO guards, NO persist — the adapter owns writes (a gesture
		* commits; this hook only keeps the VIEW coherent). Takes the
		* SHOWN calls (f(doc, pendingOps)), so its bounds are never stale.
		*/
		function useStudioViewSync(args) {
			const { totalFrames, setFrameIdx, selected, setSelected, calls, callCardRefs } = args;
			(0, react.useEffect)(() => {
				setFrameIdx((f) => Math.min(f, Math.max(0, totalFrames - 1)));
			}, [totalFrames]);
			(0, react.useEffect)(() => {
				if (!selected) return;
				callCardRefs.current[selected.callIdx]?.scrollIntoView({
					block: "nearest",
					behavior: "smooth"
				});
			}, [selected]);
			(0, react.useEffect)(() => {
				if (!selected) return;
				if (selected.callIdx >= calls.length) setSelected(null);
			}, [calls, selected]);
		}
		// src/ui/studio/useViewSelection.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx, reworked 2026-10-31 (the rail-law audit):
		* the dead beat-selection arm is deleted (Layer C beats left the bar
		* 2026-09-15 — text mode only; the parser, the beat refs, and the
		* beat flag were a contract with no producer), junk clip ids no
		* longer clear the seat (a deselect is an explicit gesture — null,
		* the empty timeline, or the back button), and a stage switch resets
		* the selection (the bench slot can receive a new stage without
		* remounting; an index carried across stages points at a different
		* stage's call).
		*
		* DEFECT B + THE SUBMENU LAW (operator 2026-11-06): the rail holds
		* DISTINCT, NON-OVERLAPPING submenus reached BY CLICKING ON THE
		* TIMELINE BAR — audio, model call, keyframes — each left by its own
		* back-to-global verb at the top. The old Layer A "fold" is dead:
		* nothing collapses; the rail is exactly ONE view at a time. The
		* model-call arm rides `selected` (its historical shape); `sub` owns
		* the audio and keyframes arms. Mutually exclusive in BOTH
		* directions: entering any submenu clears the others; picking a call
		* leaves every other submenu.
		*/
		/** THE DELETE-FOLLOW LAW (the rail-law audit, 2026-10-31): calls are
		*  INDEX-addressed, so a delete repoints the focused editor at
		*  whatever slid into the index unless the seat follows the doc.
		*  Deleting the SELECTED call clears the focus (the editor that
		*  replaces it would silently be a different call's); deleting an
		*  EARLIER call walks the focus back one so the editor stays on the
		*  call it was editing; anything else leaves the seat untouched.
		*
		*  @param selected the live selection (null = global rail).
		*  @param deletedId the bar/card delete gesture's clip id (`call-N`).
		*  @returns the selection the rail should hold after the delete. */
		function nextSelectionAfterDelete(selected, deletedId) {
			if (selected == null || !/^call-\d+$/.test(deletedId)) return selected;
			const i = Number(deletedId.slice(5));
			if (i === selected.callIdx) return null;
			if (i < selected.callIdx) return { callIdx: selected.callIdx - 1 };
			return selected;
		}
		function useViewSelection(calls, layerA, stageId) {
			const [frameIdx, setFrameIdx] = (0, react.useState)(0);
			const [selected, setSelected] = (0, react.useState)(null);
			const [sub, setSub] = (0, react.useState)(null);
			const callCardRefs = (0, react.useRef)([]);
			const stageIdRef = (0, react.useRef)(stageId);
			if (stageIdRef.current !== stageId) {
				stageIdRef.current = stageId;
				setSelected(null);
				setSub(null);
			}
			/** Bar clip id → the sidebar selection. `call-N` → that call's
			*  card; null = a click on the empty timeline — the sidebar shifts
			*  back to global params (the mode-switching rail: global ⇄ the
			*  selected call). An UNRECOGNIZED id changes nothing: only an
			*  explicit deselect gesture (null, the empty timeline, the back
			*  button) leaves the focused editor — a junk id is not one. */
			const handleTimelineSelect = (id) => {
				if (id === null) {
					setSelected(null);
					setSub(null);
					return;
				}
				const callMatch = /^call-(\d+)$/.exec(id);
				if (callMatch !== null) {
					setSub(null);
					setSelected({ callIdx: Number(callMatch[1]) });
				}
			};
			/** Enters a bar-navigated submenu (the strip's doors): the call
			*  focus clears — the submenu renders ALONE, nothing else rides. */
			const enterSub = (next) => {
				setSelected(null);
				setSub(next);
			};
			/** Leaves the current submenu (the back button's verb). */
			const exitSub = () => {
				setSub(null);
			};
			return {
				frameIdx,
				setFrameIdx,
				selected,
				setSelected,
				callCardRefs,
				handleTimelineSelect,
				fps: layerA.fps ?? 24,
				totalFrames: calls.length ? calls[calls.length - 1].end_frame : layerA.length ?? 56,
				sub,
				enterSub,
				exitSub,
				kfView: sub === "keyframes",
				enterKfView: () => {
					enterSub("keyframes");
				},
				exitKfView: exitSub,
				enterAudioView: () => {
					enterSub("audio");
				}
			};
		}
		// src/ui/studio/useFilmSync.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*/
		/** Player↔bar playhead sync + rail readout stats (tenant §3). Verbatim lines 1592–1670. */
		function useFilmSync(args) {
			const { fps, totalFrames, keyframes, calls, setFrameIdx } = args;
			const filmRef = (0, react.useRef)(null);
			const isScrubbingRef = (0, react.useRef)(false);
			const wasPlayingRef = (0, react.useRef)(false);
			const handleScrubStart = (0, react.useCallback)(() => {
				isScrubbingRef.current = true;
				wasPlayingRef.current = filmRef.current ? !isPausedRef.current : false;
				if (wasPlayingRef.current) filmRef.current?.pause();
			}, []);
			const handleScrubEnd = (0, react.useCallback)(() => {
				isScrubbingRef.current = false;
				if (wasPlayingRef.current) {
					wasPlayingRef.current = false;
					filmRef.current?.play();
				}
			}, []);
			const filmFpsRef = (0, react.useRef)(null);
			const axisFps = (0, react.useCallback)(() => filmFpsRef.current ?? fps, [fps]);
			const handleFilmTime = (0, react.useCallback)((sec) => {
				if (isScrubbingRef.current) return;
				const f = Math.round(sec * axisFps());
				setFrameIdx((prev) => prev === f ? prev : f);
			}, [axisFps]);
			const handleBarFrame = (0, react.useCallback)((f) => {
				setFrameIdx(f);
				filmRef.current?.seekTo(f / axisFps());
			}, [axisFps]);
			/** Playing state mirror — needed by handleScrubStart to know whether
			*  to resume on release (the handle has no isPaused getter; keep one
			*  frame of truth here from onPlayingChange). */
			const isPausedRef = (0, react.useRef)(true);
			const handlePlayingChange = (0, react.useCallback)((playing) => {
				isPausedRef.current = !playing;
				setFilmPlaying(playing);
			}, []);
			/** (Layer A NLE) film playing mirror — the mixer drives clip elements
			*  from this + frameIdx; the FilmPlayer's own track (dialogue + any
			*  window audio) plays from the player element itself. */
			const [filmPlaying, setFilmPlaying] = (0, react.useState)(false);
			return {
				filmRef,
				isScrubbingRef,
				wasPlayingRef,
				handleScrubStart,
				handleScrubEnd,
				filmFpsRef,
				axisFps,
				handleFilmTime,
				handleBarFrame,
				isPausedRef,
				handlePlayingChange,
				filmPlaying,
				seconds: (totalFrames / fps).toFixed(1),
				unwired: keyframes.filter((k) => !k.image.trim()).length,
				emptyText: calls.filter((c) => !c.text.trim()).length,
				guideCount: calls.reduce((n, c) => n + GUIDE_KINDS.filter((k) => (c[k] ?? "").trim()).length, 0),
				knobOverrides: calls.filter(hasKnobs).length
			};
		}
		// src/ui/studio/useFilmAudio.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*/
		/** Davinci map, artifact index, positioned audio clips + the mixer
		*  (tenant §5). Verbatim lines 1731–1946. */
		function useFilmAudio(args) {
			const { stage, upstreams, layerA, setLayerA, setLayerAKey, fps, frameIdx, filmPlaying, filmFpsRef } = args;
			const filmMap = (0, react.useMemo)(() => {
				const m = (stage.result?.metadata)?.film;
				return m && Array.isArray(m.windows) && m.windows.length > 0 && m.totalFrames ? m : null;
			}, [stage.result]);
			filmFpsRef.current = filmMap?.fps ?? null;
			const filmFromDoc = (0, react.useCallback)((f) => {
				const ws = filmMap?.windows;
				if (!ws) return f;
				let w = ws[0];
				for (const c of ws) if (f >= c.docStart) w = c;
				else break;
				const scale = w.docSpan > 0 ? (w.len - w.trim) / w.docSpan : 1;
				if (f <= w.docStart + w.docSpan) return Math.round(w.start + w.trim + (f - w.docStart) * scale);
				return w.start + w.len;
			}, [filmMap]);
			const docFromFilm = (0, react.useCallback)((g) => {
				const ws = filmMap?.windows;
				if (!ws) return g;
				let w = ws[ws.length - 1];
				for (const c of ws) if (g < c.start + c.len) {
					w = c;
					break;
				}
				const scale = w.docSpan > 0 ? (w.len - w.trim) / w.docSpan : 1;
				const t = Math.max(0, g - w.start - w.trim);
				return Math.round(w.docStart + Math.min(t / scale, w.docSpan));
			}, [filmMap]);
			const artifactIndex = (0, react.useMemo)(() => {
				const byName = /* @__PURE__ */ new Map();
				const byUrl = /* @__PURE__ */ new Map();
				const ownArts = stage.result?.artifacts;
				if (ownArts) {
					for (const [name, url] of Object.entries(ownArts)) if (typeof url === "string" && url) {
						byName.set(name, url);
						byUrl.set(url, name);
					}
				}
				for (const u of upstreams ?? []) {
					const arts = u.result?.artifacts;
					if (!arts) continue;
					for (const [name, url] of Object.entries(arts)) if (typeof url === "string" && url) {
						byName.set(name, url);
						byUrl.set(url, name);
					}
				}
				const censusFill = (census) => {
					if (!census || typeof census !== "object" || Array.isArray(census)) return;
					for (const [name, url] of Object.entries(census)) {
						if (typeof url !== "string" || !url || byName.has(name) || byUrl.has(url)) continue;
						byName.set(name, url);
						byUrl.set(url, name);
					}
				};
				censusFill(stage.result?.metadata?.run_artifacts);
				for (const u of upstreams ?? []) censusFill(u.result?.metadata?.run_artifacts);
				return {
					byName,
					byUrl
				};
			}, [upstreams, stage.result]);
			/** The refs pickers' candidates: the full artifact index (own run
			* ∪ upstreams — see artifactIndex), genre-filtered per bucket inside
			* RefPickerRow (2026-09-02: own outputs included, not just upstream). */
			const refArtifacts = (0, react.useMemo)(() => [...artifactIndex.byName.entries()].map(([name, url]) => ({
				name,
				url
			})), [artifactIndex]);
			/** Resolve a clip's src to a PLAYABLE url: a data: URL is itself; an
			* artifact name maps through the index. Unresolvable → null (the
			* mixer skips it — never a bad fetch). */
			const audioSrcUrl = (0, react.useCallback)((src) => {
				if (src.startsWith("data:")) return src;
				return artifactIndex.byName.get(src) ?? null;
			}, [artifactIndex.byName]);
			/** Add a clip: probe its duration (Audio metadata), land it at the
			* frame. dur fallback 4s worth of frames — VISIBLE, then correctable
			* by the probe's completion. */
			const addAudioClip = (0, react.useCallback)((name, src, startFrame, cls) => {
				const id = `aclip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
				const f = fps;
				const clip = {
					id,
					name,
					src,
					start_frame: Math.max(0, Math.round(startFrame)),
					dur_frames: Math.round(4 * f),
					...cls ? { class: cls } : {}
				};
				setLayerA((prev) => ({
					...prev,
					audio_clips: [...prev.audio_clips ?? [], clip]
				}));
				const url = src.startsWith("data:") ? src : null;
				const probe = new Audio();
				probe.preload = "metadata";
				const done = () => {
					if (Number.isFinite(probe.duration) && probe.duration > 0) {
						const durF = Math.max(1, Math.round(probe.duration * f));
						setLayerA((prev) => ({
							...prev,
							audio_clips: (prev.audio_clips ?? []).map((c) => c.id === id ? {
								...c,
								dur_frames: durF
							} : c)
						}));
					}
				};
				probe.addEventListener("loadedmetadata", done, { once: true });
				probe.src = url ?? artifactIndex.byName.get(src) ?? "";
				return id;
			}, [
				fps,
				artifactIndex.byName,
				setLayerA
			]);
			const moveAudioClip = (0, react.useCallback)((clipId, docFrame) => {
				setLayerA((prev) => prev.audio_clips?.some((c) => c.id === clipId) ? {
					...prev,
					audio_clips: prev.audio_clips.map((c) => c.id === clipId ? {
						...c,
						start_frame: Math.max(0, Math.round(docFrame))
					} : c)
				} : prev);
			}, []);
			const deleteAudioClip = (0, react.useCallback)((clipId) => {
				setLayerA((prev) => {
					const clips = (prev.audio_clips ?? []).filter((c) => c.id !== clipId);
					if (clips.length === 0 && prev.audio_stem !== void 0) return {
						...prev,
						audio_clips: clips,
						audio_stem: void 0
					};
					return {
						...prev,
						audio_clips: clips
					};
				});
			}, []);
			/** Patch a clip's lane/text (the inspector's pen): only the
			* authored fields move — placement/duration own their own doors. */
			const updateAudioClip = (0, react.useCallback)((clipId, patch) => {
				setLayerA((prev) => prev.audio_clips?.some((c) => c.id === clipId) ? {
					...prev,
					audio_clips: prev.audio_clips.map((c) => c.id === clipId ? {
						...c,
						...patch
					} : c)
				} : prev);
			}, []);
			/** OS file → clip: audio only, 30 MB cap. A refusal is VISIBLE —
			* the every-seat upload law (2026-10-26, the upload audit's C1):
			* this arm silently dropped wrong-type files, oversize files and
			* unreadable files (three bare returns) reachable from the
			* lane-picker From-file arm AND OS drops on the strip. The
			* gesture seat owns the face; the refusal rides onError with the
			* same message vocabulary the call card's lanes use. */
			const takeAudioFile = (0, react.useCallback)((file, startFrame, cls, onError) => {
				if (!file.type.startsWith("audio/")) {
					onError?.(file.type ? `not an audio file (${file.type}) — the lanes take audio only` : "not an audio file — the lanes take audio only");
					return;
				}
				if (file.size > 31457280) {
					onError?.(`file too large (max 30 MB)`);
					return;
				}
				(0, _melite_card_base_client.readAsDataURL)(file).then((dataUrl) => {
					addAudioClip(file.name, dataUrl, startFrame, cls);
				}).catch(() => {
					onError?.("could not read that file");
				});
			}, [addAudioClip]);
			const clipElsRef = (0, react.useRef)(/* @__PURE__ */ new Map());
			(0, react.useEffect)(() => {
				const live = clipElsRef.current;
				const ids = new Set((layerA.audio_clips ?? []).map((c) => c.id));
				for (const [id, el] of live) if (!ids.has(id)) {
					el.pause();
					live.delete(id);
				}
				for (const c of layerA.audio_clips ?? []) if (!live.has(c.id)) live.set(c.id, new Audio());
			}, [layerA.audio_clips]);
			(0, react.useEffect)(() => {
				if (!layerA.audio_clips?.length) return;
				const fpsEff = filmMap?.fps ?? fps;
				const t = frameIdx / fpsEff;
				for (const c of layerA.audio_clips) {
					const el = clipElsRef.current.get(c.id);
					const url = audioSrcUrl(c.src);
					if (!el || !url) continue;
					if (el.src !== url) el.src = url;
					el.volume = c.gain != null ? Math.max(0, Math.min(1, c.gain)) : 1;
					const startSec = (filmMap ? filmFromDoc(c.start_frame) : c.start_frame) / fpsEff;
					const mediaSec = c.dur_frames / fps;
					const local = t - startSec;
					if (filmPlaying && local >= 0 && local < mediaSec) {
						if (el.paused) {
							el.currentTime = local;
							el.play().catch(() => {});
						} else if (Math.abs(el.currentTime - local) > .12) el.currentTime = local;
					} else if (!el.paused) el.pause();
				}
			}, [
				frameIdx,
				filmPlaying,
				layerA.audio_clips,
				audioSrcUrl,
				filmMap,
				filmFromDoc,
				fps
			]);
			(0, react.useEffect)(() => () => {
				for (const [, el] of clipElsRef.current) el.pause();
				clipElsRef.current.clear();
			}, []);
			return {
				filmMap,
				filmFromDoc,
				docFromFilm,
				artifactIndex,
				refArtifacts,
				audioSrcUrl,
				addAudioClip,
				moveAudioClip,
				deleteAudioClip,
				updateAudioClip,
				takeAudioFile,
				clipElsRef
			};
		}
		// src/ui/studio/docPatch.ts
		/** Copy the array with the element at `i` replaced by `next` — the
		*  single-index patch every one-field setter rides.
		*
		* @param xs the array to copy (the state's previous value).
		* @param i the index to replace (bounds-guarded at the seat).
		* @param next the replacement element.
		* @returns the copied array with `next` seated at `i`. */
		function patchAt(xs, i, next) {
			const copy = [...xs];
			copy[i] = next;
			return copy;
		}
		// src/ui/studio/usePromptMutations.ts
		/** Bar↔card prompt gestures (tenant §6). Verbatim lines 1948–2042.
		* @param setCalls the calls write door
		* @param starterOwed whether the doc owes the starter placeholder
		* (THE PLAIN-FACE LAW, operator 2026-11-18: "WHY DO I SEE THIS
		* PROMPT ON RESHOOT BY DEFAULT … THIS PROMPT THAT DOESN'T DO
		* ANYTHING?"): deleting the only call mints the starter ONLY on the
		* disarmed film route — under an armed commission the doc empties
		* (`[]`), the lane names its face, and the dictionary's hint is the
		* invitation, never re-minted film prose an armed run would read. */
		function usePromptMutations(setCalls, starterOwed = true) {
			const handlePromptResize = (id, s, e) => {
				const i = callIndexOf(id);
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const cur = prev[i];
					const next = [...prev];
					if (s !== cur.start_frame && i > 0) {
						const cut = cur.start_frame + snapCutDelta(s - cur.start_frame);
						if (cut === cur.start_frame) return prev;
						next[i] = {
							...cur,
							start_frame: cut
						};
						next[i - 1] = {
							...prev[i - 1],
							end_frame: cut
						};
					} else if (e !== cur.end_frame - 1) {
						const end = i < prev.length - 1 ? cur.end_frame + snapCutDelta(e + 1 - cur.end_frame) : snapCallEnd(cur, i, e + 1);
						if (end === cur.end_frame) return prev;
						next[i] = {
							...cur,
							end_frame: end
						};
						if (i < prev.length - 1) next[i + 1] = {
							...prev[i + 1],
							start_frame: end
						};
					} else return prev;
					return next;
				});
			};
			const handlePromptMove = (id, s, e) => {
				const i = callIndexOf(id);
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const cur = prev[i];
					if (s === cur.start_frame && e + 1 === cur.end_frame) return prev;
					const next = [...prev];
					next[i] = {
						...cur,
						start_frame: s,
						end_frame: e + 1
					};
					if (i > 0) next[i - 1] = {
						...next[i - 1],
						end_frame: s
					};
					if (i < prev.length - 1) next[i + 1] = {
						...next[i + 1],
						start_frame: e + 1
					};
					return next;
				});
			};
			const handlePromptDelete = (id) => {
				const i = callIndexOf(id);
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					if (prev.length === 1) return starterOwed ? STARTER_CALLS.map((c) => ({ ...c })) : [];
					const next = prev.filter((_, j) => j !== i);
					if (i > 0) next[i - 1] = {
						...next[i - 1],
						end_frame: prev[i].end_frame
					};
					else next[0] = {
						...next[0],
						start_frame: prev[0].start_frame
					};
					return next;
				});
			};
			const handlePromptUpdate = (id, text) => {
				const i = callIndexOf(id);
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const cur = prev[i];
					if (cur.text === text) return prev;
					return patchAt(prev, i, {
						...cur,
						text
					});
				});
			};
			return {
				handlePromptResize,
				handlePromptMove,
				handlePromptDelete,
				handlePromptUpdate
			};
		}
		// ../../web-kit/catalog/src/sleep.ts
		/**
		* sleep.ts — ONE delay for the package (the hand-roll audit's 7.9).
		*
		* Four clones across this package's own sources carried three
		* different contracts: an abortable sleep that rejects with an
		* `AbortError` (api.ts's retry backoff), a plain delay
		* (text-to-pose's poll), and two inline `new Promise(r =>
		* setTimeout(r, ms))` waits (FlowProtocol's poll ticks). They are one
		* function with an optional signal: a caller with no signal gets the
		* plain delay, a caller with one gets the abort that clears the timer.
		*
		* Why this is a local module and not the DSH timer seat: this package
		* is a browser client (no `Context`), and `ctx.timeout` is fiber-owned
		* by the Cordis plugin. The cross-package fold the row names is
		* unavailable to every one of these sites for that reason alone; what
		* IS available is one implementation per package, which is this.
		* @module @melite/catalog/sleep
		*/
		/**
		* Await `ms` milliseconds; an `AbortSignal` clears the timer and
		* rejects with a DOM `AbortError`, the spelling the retry path
		* already catches.
		* @param ms - delay in milliseconds.
		* @param signal - optional cancellation; an already-aborted signal rejects without waiting.
		* @returns resolves after the delay, rejects on abort.
		*/
		function sleep$1(ms, signal) {
			return new Promise((resolve, reject) => {
				if (signal?.aborted === true) {
					reject(new DOMException("Aborted", "AbortError"));
					return;
				}
				const timer = setTimeout(() => {
					signal?.removeEventListener("abort", onAbort);
					resolve();
				}, ms);
				const onAbort = () => {
					clearTimeout(timer);
					reject(new DOMException("Aborted", "AbortError"));
				};
				signal?.addEventListener("abort", onAbort, { once: true });
			});
		}
		var init_sleep$1 = __esmMin((() => {}));
		// ../../web-kit/catalog/src/clientStore.ts
		/**
		* clientStore — THE client store seat: a bound, zustand-shaped store over the
		* DSH platform snapshot store (`@deepseek-ai/dsh-client-store`, the
		* zustand/immer engine the web shell shares through its frozen module table —
		* see packages/web/shared/web-platform.ts).
		*
		* The engine owns observation, synchronous publication, and Immer-backed
		* updates. This module owns the binding every browser store in the repository
		* shares: the module-level lifetime (the document survives remounts and is
		* shared across tenants), the `getState`/`setState`/`subscribe`/
		* `getInitialState`/`destroy` statics module-level callers use, and the
		* selector hook.
		*
		* `setState` shallow-merges a patch into the record and replaces the record
		* whole when `replace` is true. A patch that leaves the record unchanged keeps
		* the current snapshot and notifies nobody.
		*/
		function createClientStore$1(init) {
			const engine = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(void 0);
			const stops = /* @__PURE__ */ new Set();
			let initialState;
			const getState = () => engine.getSnapshot();
			const setState = (partial, replace) => {
				const patch = typeof partial === "function" ? partial(getState()) : partial;
				if (replace === true) {
					engine.set(patch);
					return;
				}
				engine.update((draft) => {
					Object.assign(draft, patch);
				});
			};
			const subscribe = (listener) => {
				let previous = getState();
				const stop = engine.subscribe(() => {
					const next = getState();
					const before = previous;
					previous = next;
					listener(next, before);
				});
				stops.add(stop);
				return () => {
					stops.delete(stop);
					stop();
				};
			};
			const api = {
				setState,
				getState,
				getInitialState: () => initialState,
				subscribe,
				destroy: () => {
					for (const stop of stops) stop();
					stops.clear();
				}
			};
			const initial = typeof init === "function" ? init(setState, getState, api) : init;
			engine.set(initial);
			initialState = initial;
			function useStore(selector, equalityFn = Object.is) {
				const selectorRef = (0, react.useRef)(selector);
				selectorRef.current = selector;
				const equalityRef = (0, react.useRef)(equalityFn);
				equalityRef.current = equalityFn;
				const getSnapshot = (0, react.useMemo)(() => {
					let prev;
					let hasPrev = false;
					return () => {
						const sel = selectorRef.current;
						const next = sel ? sel(getState()) : getState();
						if (hasPrev && equalityRef.current(prev, next)) return prev;
						hasPrev = true;
						prev = next;
						return next;
					};
				}, []);
				return (0, react.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
			}
			/* v8 ignore stop */
			return Object.assign(useStore, api);
		}
		var init_clientStore$1 = __esmMin((() => {}));
		// ../../web-kit/catalog/src/api.ts
		/** The named escape for non-table URLs. Every use is deliberate and
		* greppable. */
		function externalUrl$1(u) {
			return u;
		}
		function shouldRetryStatus$1(status, method) {
			return GATEWAY_CODES$1.has(status) || SAFE_METHODS$1.has(method) && status >= 500 && status < 600;
		}
		function getBackendState$1() {
			return backendStore$1.getState().state;
		}
		/** Subscribe to backend liveness changes. Returns an unsubscribe fn. */
		function onBackendState$1(cb) {
			return backendStore$1.subscribe((next) => {
				cb(next.state);
			});
		}
		function setState$1(next) {
			if (next === backendStore$1.getState().state) return;
			backendStore$1.setState({ state: next });
		}
		/** True if `input` targets our own backend (same-origin or root-relative). */
		function isBackendUrl$1(input) {
			if (input.startsWith("/")) return true;
			try {
				return new URL(input, window.location.origin).origin === window.location.origin;
			} catch {
				return false;
			}
		}
		function backoffMs$1(attempt) {
			const exp = Math.min(CAP_MS$1, BASE_MS$1 * 2 ** attempt);
			return Math.round(exp * (.5 + Math.random() * .5));
		}
		/**
		* Drop-in replacement for `fetch()` with retry, backoff, GET dedup, and a
		* global liveness signal. Throws only on persistent network failure (after
		* MAX_RETRIES) or caller AbortError. Returns the Response for any HTTP
		* status (including 4xx/5xx) so existing `if (!res.ok)` checks keep working.
		*/
		async function apiFetch$1(input, init = {}) {
			const method = (init.method ?? "GET").toUpperCase();
			const backend = isBackendUrl$1(input);
			const dedupKey = method === "GET" && backend ? input : null;
			if (dedupKey && inflight$1.has(dedupKey)) return inflight$1.get(dedupKey).then((r) => {
				if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
				if (r && typeof r.clone === "function") return r.clone();
				return r;
			});
			const run = async () => {
				const deadline = Date.now() + TOTAL_BUDGET_MS$1;
				let lastErr = null;
				for (let attempt = 0; attempt <= MAX_RETRIES$1; attempt++) {
					if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
					try {
						const ctrl = new AbortController();
						const callerSignal = init.signal;
						const bridge = () => ctrl.abort();
						callerSignal?.addEventListener("abort", bridge, { once: true });
						let res;
						try {
							res = await fetch(input, {
								...init,
								signal: ctrl.signal
							});
						} finally {
							callerSignal?.removeEventListener("abort", bridge);
						}
						if (shouldRetryStatus$1(res.status, method) && attempt < MAX_RETRIES$1 && Date.now() < deadline) {
							if (backend) setState$1("degraded");
							await sleep$1(backoffMs$1(attempt), callerSignal);
							continue;
						}
						if (backend) {
							consecutiveFail$1 = 0;
							setState$1("online");
						}
						return res;
					} catch (err) {
						if (err instanceof DOMException && err.name === "AbortError") throw err;
						lastErr = err;
						if (backend) {
							consecutiveFail$1++;
							setState$1(consecutiveFail$1 >= OFFLINE_THRESHOLD$1 ? "offline" : "degraded");
						}
						if (attempt < MAX_RETRIES$1 && Date.now() < deadline) {
							const backSig = init.signal;
							await sleep$1(backoffMs$1(attempt), backSig);
						}
					}
				}
				throw lastErr instanceof Error ? lastErr : /* @__PURE__ */ new Error("network request failed");
			};
			const p = run();
			if (dedupKey) {
				inflight$1.set(dedupKey, p);
				p.then(() => {
					inflight$1.delete(dedupKey);
				}, () => {
					inflight$1.delete(dedupKey);
				});
			}
			return p;
		}
		/**
		* Convenience for JSON endpoints. Throws an Error on non-2xx (message
		* includes status + body excerpt) so callers can use try/catch directly.
		*/
		async function apiJson$1(input, init) {
			const res = await apiFetch$1(input, init);
			if (!res.ok) {
				let body = "";
				try {
					body = await res.text();
				} catch (readErr) {
					throw new Error(`${input}: ${res.status} ${res.statusText} (body read failed: ${readErr instanceof Error ? readErr.message : String(readErr)})`);
				}
				throw new Error(`${input}: ${res.status} ${res.statusText} ${body.slice(0, 200)}`);
			}
			return res.json();
		}
		var MAX_RETRIES$1, BASE_MS$1, CAP_MS$1, OFFLINE_THRESHOLD$1, TOTAL_BUDGET_MS$1, SAFE_METHODS$1, GATEWAY_CODES$1, backendStore$1, consecutiveFail$1, inflight$1;
		var init_api$1 = __esmMin((() => {
			init_sleep$1();
			init_clientStore$1();
			MAX_RETRIES$1 = 4;
			BASE_MS$1 = 400;
			CAP_MS$1 = 4e3;
			OFFLINE_THRESHOLD$1 = 3;
			TOTAL_BUDGET_MS$1 = 15e3;
			SAFE_METHODS$1 = /* @__PURE__ */ new Set(["GET", "HEAD"]);
			GATEWAY_CODES$1 = /* @__PURE__ */ new Set([
				502,
				503,
				504
			]);
			backendStore$1 = createClientStore$1({ state: "online" });
			consecutiveFail$1 = 0;
			inflight$1 = /* @__PURE__ */ new Map();
		}));
		// ../../web-kit/catalog/src/contractToast.ts
		/**
		* Wire the toast pusher the contract stores report through.
		* @param toast - the row's addToast (browser), a test recorder, or
		*                null to unwire (face teardown / HMR reload).
		*/
		function setContractToastSink$1(toast) {
			sink$1 = toast;
		}
		/**
		* Fire one contract toast through the wired sink.
		* @param type - toast severity.
		* @param message - the operator-facing text.
		* @param action - optional Retry-style button.
		* @throws when no sink is wired — an unwired verdict must surface,
		*          not vanish.
		*/
		function contractToast$1(type, message, action) {
			if (sink$1 === null) throw new Error("contract toast sink unset — call setContractToastSink() from the owning client face before reporting");
			sink$1(type, message, action);
		}
		var sink$1;
		var init_contractToast$1 = __esmMin((() => {
			sink$1 = null;
		}));
		// ../../web-kit/catalog/src/catalogContract.ts
		function validateCatalogContract$1(catalog) {
			const violations = [];
			if (!isObj$3(catalog)) return {
				valid: false,
				violations: [{
					kind: "catalog",
					message: "Catalog is not an object — this is an error body, not a contract."
				}]
			};
			const families = catalog.families;
			if (!isObj$3(families)) violations.push({
				kind: "catalog",
				message: "Catalog has no `families` record — no family can be located."
			});
			const models = catalog.models;
			if (!isObj$3(models)) violations.push({
				kind: "catalog",
				message: "Catalog has no `models` record — no model can be located."
			});
			const capabilities = catalog.capabilities;
			if (capabilities !== void 0 && !isObj$3(capabilities)) violations.push({
				kind: "catalog",
				message: "`capabilities` is not a record keyed by id — capability routing is dead."
			});
			if (families === void 0 || models === void 0) return {
				valid: false,
				violations
			};
			if (isObj$3(families)) for (const [id, entry] of Object.entries(families)) {
				if (!isObj$3(entry)) {
					violations.push({
						kind: id,
						message: `Family ${id} is not an object.`
					});
					continue;
				}
				if (!isNonEmptyString$1(entry.label)) violations.push({
					kind: id,
					message: `Family ${id} declares no "label" — it would render as an empty picker entry.`
				});
				const modifiers = entry.modifiers;
				if (modifiers !== void 0 && modifiers !== null && !Array.isArray(modifiers)) violations.push({
					kind: id,
					message: `Family ${id} declares "modifiers" but it is not an array — modifier capability is unreadable.`
				});
				else if (Array.isArray(modifiers)) for (const raw of modifiers) {
					if (!isObj$3(raw) || typeof raw.kind !== "string") continue;
					if (raw.kind !== "controlnet" && raw.kind !== "lora") continue;
					const options = Array.isArray(raw.options) ? raw.options : [];
					if ((raw.cardinality ?? "list") === "list" && options.length === 0 && !raw.upload_dir) violations.push({
						kind: id,
						message: `Family ${id} modifier kind "${raw.kind}" carries ZERO options and no upload_dir — the dropdown would render empty (phantom capability).`
					});
				}
			}
			if (isObj$3(models)) for (const [id, entry] of Object.entries(models)) {
				if (!isObj$3(entry)) {
					violations.push({
						kind: id,
						message: `Model ${id} is not an object.`
					});
					continue;
				}
				const missing = [];
				if (!isNonEmptyString$1(entry.family)) missing.push("family");
				if (!isNonEmptyString$1(entry.form)) missing.push("form");
				if (!isNonEmptyString$1(entry.label)) missing.push("label");
				if (missing.length > 0) violations.push({
					kind: id,
					message: `Model ${id} is missing required key(s) ${missing.join(", ")} — it cannot route or render.`
				});
			}
			if (isObj$3(capabilities)) for (const [id, entry] of Object.entries(capabilities)) {
				if (!isObj$3(entry)) {
					violations.push({
						kind: id,
						message: `Capability ${id} is not an object.`
					});
					continue;
				}
				const missing = [];
				if (!isNonEmptyString$1(entry.label)) missing.push("label");
				const declaredFam = entry.default_family;
				if (declaredFam !== void 0 && !isNonEmptyString$1(declaredFam)) missing.push("default_family (present but not a string)");
				const resolved = entry.resolved;
				const hasRoute = isObj$3(resolved) && isNonEmptyString$1(resolved.family) && isNonEmptyString$1(resolved.model);
				if (!(Array.isArray(entry.families) && entry.families.length === 0) && !hasRoute && !isNonEmptyString$1(declaredFam)) missing.push("default_family or resolved route");
				if (!Array.isArray(entry.families)) missing.push("families");
				else if (entry.families.some((f) => !isNonEmptyString$1(f))) missing.push("families (non-string entries)");
				else if (entry.families.length === 0 && (isNonEmptyString$1(declaredFam) || hasRoute)) missing.push("families (routed but empty — the default points at no family)");
				if (missing.length > 0) violations.push({
					kind: id,
					message: `Capability ${id} is missing required key(s) ${missing.join(", ")} — it cannot route.`
				});
			}
			return {
				valid: violations.length === 0,
				violations
			};
		}
		var CatalogContractError$1, isObj$3, isNonEmptyString$1;
		var init_catalogContract$1 = __esmMin((() => {
			CatalogContractError$1 = class extends Error {
				constructor(violations) {
					super(`Catalog contract violation (${violations.length}): ${violations[0]?.message ?? "unknown"}`);
					this.name = "CatalogContractError";
					this.violations = violations;
				}
			};
			isObj$3 = (v) => v != null && typeof v === "object" && !Array.isArray(v);
			isNonEmptyString$1 = (v) => typeof v === "string" && v.trim().length > 0;
		}));
		// ../../web-kit/catalog/src/modelCatalog.ts
		var modelCatalog_exports$1 = /* @__PURE__ */ __exportAll({
			activeVariantForRoute: () => activeVariantForRoute$1,
			axisCellExists: () => axisCellExists$1,
			canvasDefaultModel: () => canvasDefaultModel$1,
			composeVariantRoute: () => composeVariantRoute$1,
			controlnetTypesOf: () => controlnetTypesOf$1,
			dropdownModels: () => dropdownModels$1,
			ensureCatalog: () => ensureCatalog$1,
			familiesForForm: () => familiesForForm$1,
			familyAccepts: () => familyAccepts$1,
			familyCardSummary: () => familyCardSummary$1,
			familyConditioning: () => familyConditioning$1,
			familyGenre: () => familyGenre$1,
			familyHasVariantAxis: () => familyHasVariantAxis$1,
			familyLabel: () => familyLabel$1,
			familyOf: () => familyOf$1,
			familyOptionalOutputs: () => familyOptionalOutputs$1,
			familyPrimaryRoute: () => familyPrimaryRoute$1,
			familyTransformMatrix: () => familyTransformMatrix$1,
			formOf: () => formOf$1,
			getCachedCatalog: () => getCachedCatalog$1,
			hiddenFromDropdown: () => hiddenFromDropdown$1,
			isCatalogLoaded: () => isCatalogLoaded$1,
			loadCatalog: () => loadCatalog$1,
			modelDescription: () => modelDescription$1,
			modelLabel: () => modelLabel$1,
			narrowGenre: () => narrowGenre$1,
			onCatalogReady: () => onCatalogReady$1,
			presetsForRoute: () => presetsForRoute$1,
			primeCatalog: () => primeCatalog$1,
			routeCoordinates: () => routeCoordinates$1,
			studioOf: () => studioOf$1,
			variantLabel: () => variantLabel$1,
			variantSiblings: () => variantSiblings$1,
			variantsForRoute: () => variantsForRoute$1
		});
		/** Narrow the wire's plain string genre (string | null — the backend
		* Literal does not survive the wire as a type) onto the view union.
		* Out-of-vocabulary values return undefined (callers fall back) — never a
		* silent cast: an unknown genre must NOT masquerade as a known one. */
		function narrowGenre$1(g) {
			return CARD_GENRES$1.find((genre) => genre === g);
		}
		/** CN type keys a family declares — derived from its ``modifiers:`` block
		* (kind=controlnet options; the ONLY source of truth, Phase A finalé).
		* ServicePicker advertises CN support per tile from this — the "weird
		* reason" most models show no CN subcards: only families that declare a
		* controlnet kind have CN support (DiT models without compatible CN
		* trainings correctly declare nothing). */
		function controlnetTypesOf$1(family) {
			return ((family?.modifiers ?? []).find((m) => m.kind === "controlnet")?.options ?? []).map((o) => ({
				type: o.value,
				label: o.label
			}));
		}
		/** Subscribe to catalog readiness. Called when the catalog transitions from
		* null → populated. Returns an unsubscribe fn. R-S10 (2026-10-22): the
		* guard honors the doc — background TTL refreshes (setState with a new
		* catalog) re-fire nothing; only the null → populated transition fires. */
		function onCatalogReady$1(fn) {
			return catalogStore$1.subscribe((next, prev) => {
				if (!prev.catalog && next.catalog) fn();
			});
		}
		/** True after the catalog has been successfully loaded at least once. */
		function isCatalogLoaded$1() {
			return catalogStore$1.getState().loaded;
		}
		/** Fetch the model catalog. THROWS on non-2xx (no silent empty `{}`).
		* The caller MUST surface the error. Returning a fake empty catalog here
		* is what hid every "model dropdown is empty" bug — the user saw nothing
		* and the console warning was invisible. Loud failure is honest. */
		/** The ONE ingest gate (2026-08-11): validate BEFORE caching.
		* A catalog that violates the contract is a BACKEND bug — reported to the
		* contract store, NEVER cached, and the caller gets a
		* CatalogContractError (ensureCatalog will not auto-retry it). */
		function _ingest$1(data) {
			const { valid, violations } = validateCatalogContract$1(data);
			if (!valid) throw new CatalogContractError$1(violations);
			useCatalogContractStore$1.getState().reportOk();
			const catalog = data;
			_cacheTime$1 = Date.now();
			catalogStore$1.setState({
				catalog,
				loaded: true
			});
			return catalog;
		}
		async function loadCatalog$1(opts) {
			const cached = catalogStore$1.getState().catalog;
			if (cached && !opts?.force) {
				if (Date.now() - _cacheTime$1 > _CACHE_TTL_MS$1 && !_inflight$5) _inflight$5 = (async () => {
					try {
						_ingest$1(await apiJson$1("/v1/model-catalog"));
					} catch (e) {
						if (e instanceof CatalogContractError$1) useCatalogContractStore$1.getState().reportViolation(e.violations);
						else useCatalogContractStore$1.getState().reportError(e instanceof Error ? e.message : String(e));
					}
					return catalogStore$1.getState().catalog;
				})().finally(() => {
					_inflight$5 = null;
				});
				return cached;
			}
			if (_inflight$5) return _inflight$5;
			_inflight$5 = (async () => {
				try {
					return _ingest$1(await apiJson$1("/v1/model-catalog"));
				} catch (e) {
					if (e instanceof CatalogContractError$1) useCatalogContractStore$1.getState().reportViolation(e.violations);
					else useCatalogContractStore$1.getState().reportError(e instanceof Error ? e.message : String(e));
					throw e;
				}
			})().finally(() => {
				_inflight$5 = null;
			});
			return _inflight$5;
		}
		/** Fire-and-forget background load with auto-retry. If the first attempt
		* fails (gateway reloading, network blip), schedules a retry after 3s.
		* Keeps trying until the catalog loads, then notifies subscribers.
		* Safe to call multiple times — collapses into a single inflight request. */
		function ensureCatalog$1() {
			if (catalogStore$1.getState().loaded) return;
			if (_inflight$5) return;
			loadCatalog$1().then(() => {
				if (_bgRetryTimer$1) {
					clearTimeout(_bgRetryTimer$1);
					_bgRetryTimer$1 = null;
				}
			}).catch((e) => {
				if (e instanceof CatalogContractError$1) {
					console.error("[modelCatalog] catalog contract violation — not auto-retrying:", e.message);
					return;
				}
				console.warn("[modelCatalog] load failed, will retry in 3s:", e);
				if (_bgRetryTimer$1) clearTimeout(_bgRetryTimer$1);
				_bgRetryTimer$1 = setTimeout(() => {
					_bgRetryTimer$1 = null;
					ensureCatalog$1();
				}, 3e3);
			});
		}
		function getCachedCatalog$1() {
			return catalogStore$1.getState().catalog;
		}
		/** Seed the cache with pre-fetched data (test utility — production code uses
		* loadCatalog/ensureCatalog which fetch from the endpoint). Lets tests inject
		* a fake catalog without going to the network. */
		function primeCatalog$1(data) {
			catalogStore$1.setState({
				catalog: data,
				loaded: true
			});
		}
		/**
		* For route keys that are NOT top-level catalog entries (e.g. a quant-tier
		* sibling that only appears as a variant route on its parent), find the
		* parent model that owns the route via its ``variants:`` block.
		*/
		function parentModelForRoute$1(routeKey, cat) {
			for (const [key, spec] of Object.entries(cat.models)) if ((spec.variants ?? []).some((v) => v.route === routeKey)) return key;
		}
		function familyOf$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!cat?.models) return void 0;
			const own = cat.models[routeKey]?.family;
			if (own) return own;
			const parent = parentModelForRoute$1(routeKey, cat);
			return parent ? cat.models[parent].family : void 0;
		}
		function studioOf$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.studio ?? void 0;
		}
		/**
		* The catalog-declared FORM for a route key (the model's ``form`` — the
		* same id _FORM_CONFIGS keys by on the backend). Resolves variants to
		* their parent model like familyOf. The tag routes the model's
		* editor surface (the FORM LAW: a model without a form cannot route
		* or render). The 2026-09-18 retirement: the retired per-form alias
		* tables are gone — forms no longer reshape slot keys.
		*/
		function formOf$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!cat?.models) return void 0;
			const own = cat.models[routeKey]?.form;
			if (own) return own;
			const parent = parentModelForRoute$1(routeKey, cat);
			return parent ? cat.models[parent].form : void 0;
		}
		function familyLabel$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return routeKey;
			return cat.families?.[fam]?.label ?? routeKey;
		}
		/**
		* The family-declared media genre for a route key. Resolves model routes
		* AND raw family ids (``detect``) — the catalog passthrough
		* emits ``genre:`` verbatim. Non-catalog services (trellis, kimodo, yaml
		* brick families) return undefined → callers fall back to their generic
		* badge. The schema-driven replacement for engine-name substring
		* classifiers.
		*/
		function familyGenre$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			return narrowGenre$1((fam ? cat.families?.[fam]?.genre : void 0) ?? cat.families?.[routeKey]?.genre);
		}
		/**
		* The source-media types a family declares it ingests (FamilyEntry.accepts,
		* a closed literal on the backend). Returns the declared list, or
		* [] when the family declares none / is unknown.
		*
		* THE READER TODAY, STATED HONESTLY (the accepts-consumer audit,
		* 2026-10-10): this gate is SERVED (catalogEmission puts the DECL's
		* accepts on the /v1/model-catalog families block) and READ here,
		* but the promised last-mile consumer — a canvas drop handler
		* spawning an input card only for accepted media types — does not
		* exist in this checkout (the drop surface targets card slots via
		* the shared ASSET_DRAG_MIME contract, never spawns). The DECL's
		* truth is not a lie; the old comment's consumer was. The wiring
		* is owed work on the ROADMAP (canvas drop-spawn), and this
		* reader is the gate it will call — never a free-coded
		* isImageFile prefix check. (authored 2026-08-09; corrected
		* 2026-10-10)
		*/
		function familyAccepts$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			return cat.families?.[fam ?? routeKey]?.accepts ?? [];
		}
		/**
		* The media-type→param applicability matrix for a family's gated source
		* params: {paramName → [media types it applies to]}. Returns {} when the
		* family declares no transforms / is unknown. The InputCardEditor gates
		* field renders on this (no trim control for an image — no time axis) and
		* applySource strips params whose declared types no longer include the new
		* source's type — both driven ENTIRELY by this declaration, no hardcoded
		* image/video/audio branches. ONE source (input_prep.yaml transforms:),
		* TWO consumers (this editor + backend _validate_params_for_media), zero
		* drift. (2026-08-09)
		*/
		function familyTransformMatrix$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			const transforms = cat.families?.[fam ?? routeKey]?.transforms;
			if (!transforms) return {};
			const out = {};
			for (const t of transforms) out[t.name] = t.applies_to;
			return out;
		}
		/**
		* The family's declared video conditioning slots ([first_frame,
		* last_frame] for ltx) —
		* schema-driven input-wiring labels (no engine-name classifiers).
		*/
		/**
		* The compact card's declared size line (FamilyEntry.card_summary, a
		* validated block on the backend). Returns {width_param, height_param}
		* for generation families (rendered "WxH") OR {size_param, size_suffix} for
		* the Enhance / upscale families (rendered as a single value), or null when
		* the family declares no size line / is unknown. The CardTile reads whichever
		* is declared — no free-coded per-family dimension logic in the view.
		* (2026-08-09; size_param added 2026-08-10.)
		*/
		function familyCardSummary$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			return cat.families?.[fam ?? routeKey]?.card_summary ?? null;
		}
		function familyConditioning$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.video?.conditioning ?? void 0;
		}
		/**
		* The family's declared optional outputs (Option A — the optional-outputs
		* vocabulary). Empty/undefined when the family declares none (legacy
		* single-output compat). Consumers render one editor per entry, keyed by
		* ``genre`` — the input card no longer declares any (mask removed
		* 2026-08-14), so this is the vocabulary for OTHER families that do.
		*/
		function familyOptionalOutputs$1(familyId, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return cat.families?.[familyId]?.optional_outputs ?? [];
		}
		/**
		* The catalog-declared Canvas default model route — the model whose entry
		* carries ``canvas_default: true`` (krea-2). Replaces the hardcoded
		* CANVAS_DEFAULT_MODEL; returns undefined before the catalog loads (the
		* caller keeps its own pre-catalog bootstrap value).
		*/
		function canvasDefaultModel$1(cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return Object.entries(cat.models).find(([, m]) => m.canvas_default)?.[0];
		}
		/** Display name for a model within its family variant picker (Turbo / Base / Raw / …). */
		function variantLabel$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models?.[routeKey];
			return m?.variant_label ?? m?.label ?? routeKey;
		}
		/**
		* One entry per model family that has dropdown-visible members in the given
		* form. The primaryRoute is the catalog-declared `default_model` if present
		* (and visible), else the member whose key equals the family ID, else the
		* first visible member. Used to drive the family-level dropdown and the
		* empty-model seed. The default is FULLY catalog-declared — the frontend
		* never picks a default itself.
		*/
		function familiesForForm$1(formTag, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const visible = dropdownModels$1(formTag, cat);
			const seen = /* @__PURE__ */ new Set();
			const result = [];
			for (const key of visible) {
				const fam = cat.models[key]?.family ?? key;
				if (seen.has(fam)) continue;
				seen.add(fam);
				const members = visible.filter((k) => (cat.models[k]?.family ?? k) === fam);
				const declared = cat.families[fam]?.default_model;
				const primary = (declared && members.includes(declared) ? declared : void 0) ?? members.find((k) => k === fam) ?? members[0];
				result.push({
					familyId: fam,
					primaryRoute: primary,
					label: cat.families[fam]?.label ?? fam
				});
			}
			return result;
		}
		/**
		* Given a route key (including quant-tier variants like z-image-sd-q8),
		* return the family's primary route key — the one to use as the dropdown
		* value so the dropdown always shows the family even when a sub-variant is
		* selected.
		*/
		function familyPrimaryRoute$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return routeKey;
			const declared = cat.families[fam]?.default_model;
			if (declared && cat.models[declared]?.family === fam) return declared;
			const members = Object.entries(cat.models).filter(([, s]) => s.family === fam).map(([k]) => k);
			return members.find((k) => k === fam) ?? members[0];
		}
		function modelLabel$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models[routeKey];
			if (!m) return routeKey;
			return m.label ?? cat.families[m.family]?.label ?? routeKey;
		}
		/** Description for a model route, or undefined. Callers provide their own
		* fallback string — this returns `undefined` so `??` works. Reads the
		* `description:` declared on the model's family in the catalog YAML. */
		function modelDescription$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.description ?? void 0;
		}
		function dropdownModels$1(formTag, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const out = [];
			for (const [key, spec] of Object.entries(cat.models)) {
				if (spec.hide_from_dropdown) continue;
				if (formTag) {
					if (spec.form !== formTag) continue;
				} else if (spec.edit_only) continue;
				out.push(key);
			}
			return out.sort();
		}
		function variantSiblings$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			if (!fam) return routeKey ? [routeKey] : [];
			return Object.entries(cat.models).filter(([, s]) => s.family === fam).map(([k]) => k);
		}
		/**
		* Models hidden from the dropdown because they're reachable only via a
		* variant toggle (e.g. z-image-q5 — picked by clicking the Q5 button).
		*/
		function hiddenFromDropdown$1(cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return new Set(Object.entries(cat.models).filter(([, m]) => m.hide_from_dropdown).map(([k]) => k));
		}
		/**
		* The ``variants:`` list for a model — resolves through the parent if the
		* route key is a quant-tier sibling (e.g. z-image-q5 inherits z-image's
		* variants). Returns ``[]`` for models without variants.
		*/
		function variantsForRoute$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const own = cat.models[routeKey]?.variants;
			if (own) return own;
			const parent = parentModelForRoute$1(routeKey, cat);
			return parent ? cat.models[parent].variants : [];
		}
		/**
		* The route's served recipe presets — the LOAD-TIME per-route merge
		* (2026-08-18, compose model): every route's ``presets`` dict is the
		* head base layer (presets/ on the model head) ⊕ the owning variant's
		* layer (variants/<vid>/presets/), both only_routes-filtered AT LOAD
		* (variant wins on id collision). Own-only read: the backend attaches
		* the merged dict to EVERY route, so a fallback chain (tree-head scan,
		* the retired family-block carve-out) would be a second precedence —
		* the exact two-sources drift the composer's contract forbids. The
		* card and the run door read the SAME per-route dict, so the
		* h3-timeline incident dies by construction. only_routes gating is
		* not re-derived here — the wire never carries a gated-out preset.
		*/
		function presetsForRoute$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const own = cat.models[routeKey]?.presets;
			return own && typeof own === "object" && Object.keys(own).length > 0 ? own : void 0;
		}
		/**
		* Find the variant whose route matches ``routeKey`` — used to highlight the
		* active toggle when the form is hydrated from saved state.
		*/
		function activeVariantForRoute$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const ownList = variantsForRoute$1(routeKey, cat);
			const own = ownList.find((v) => v.route === routeKey && (v.group ?? "Quant") === "Quant") ?? ownList.find((v) => v.route === routeKey);
			if (own) return own;
			for (const spec of Object.values(cat.models)) {
				const list = spec.variants ?? [];
				const hit = list.find((v) => v.route === routeKey && (v.group ?? "Quant") === "Quant") ?? list.find((v) => v.route === routeKey);
				if (hit) return hit;
			}
		}
		/**
		* The matrix coordinates of a route within its family's variant grid —
		* the values that distinguish it from its siblings. Read from the model
		* spec's ``variant`` (Turbo / Raw / Distilled / Base …) and ``quant``
		* (fp8 / q8 / q5 …) fields, resolving the FP8 default's quant through
		* its variant entries (the default route omits ``quant:`` since it IS
		* the fp8 tier).
		*
		* This is the ONE model for how variant axes compose (2026-08-08): every
		* axis is a labeled toggle row declared in ``variant_groups``, and the
		* routes are the cells of the grid. Krea 2 = Variant (Turbo/Raw) × Quant
		* (FP8/Q8/Q5) → 6 routes. The composer below switches one axis while
		* preserving the others.
		*/
		function routeCoordinates$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models[routeKey];
			return {
				variant: m?.variant ?? void 0,
				quant: m?.quant ?? activeVariantForRoute$1(routeKey, cat)?.quant ?? void 0
			};
		}
		/**
		* Resolve the route that combines the clicked variant's axis with the
		* current route's OTHER axes. Scans the family's routes (including the
		* ``hide_from_dropdown`` quant siblings) for the coordinate match, so
		* clicking "Raw" while on Turbo+Q8 lands on Raw+Q8 — never Raw+FP8.
		*
		* Group → axis mapping: a ``Quant`` group switches the quant tier (base
		* variant preserved); a ``Variant`` group switches the base variant (quant
		* preserved). The vocabulary is closed to Variant/Quant (the
		* canonical variant-group law, 2026-08-09 — "Speed" was a duplicate name for
		* the Variant axis). Patch-only entries (Lightning/Standard LoRA style)
		* with no ``route:`` never reach here — the caller handles those as draft
		* overlays.
		*
		* Falls back to the clicked entry's own ``route`` when no matrix sibling
		* matches (single-axis families, or a quant tier with no sibling for the
		* target variant). This is the ONE composition path — there is no longer
		* a separate sibling-picker (2026-08-08).
		*/
		/** The wanted matrix coordinates after one axis switch — the ONE
		* derivation shared by the composer and the existence check (a second
		* copy of this arithmetic would be the exact two-sources drift the
		* composer's contract forbids). A ``Quant`` click keeps the current
		* variant and takes the clicked quant; a ``Variant`` click keeps the
		* current quant and takes the clicked variant. */
		function axisWants$1(currentRoute, clicked, cat) {
			const cur = routeCoordinates$1(currentRoute, cat);
			const tgt = routeCoordinates$1(clicked.route, cat);
			const switchesQuant = clicked.group === "Quant";
			return {
				variant: switchesQuant ? cur.variant : tgt.variant ?? cur.variant,
				quant: switchesQuant ? clicked.quant ?? tgt.quant : cur.quant
			};
		}
		/** The ONE matrix-cell lookup: the route in ``fam`` whose coordinates are
		* exactly (variant, quant), or undefined when no such cell exists. */
		function matrixCell$1(fam, variant, quant, cat) {
			for (const [key, spec] of Object.entries(cat.models)) {
				if ((spec.family ?? key) !== fam) continue;
				const rc = routeCoordinates$1(key, cat);
				if (rc.variant === variant && rc.quant === quant) return key;
			}
		}
		function composeVariantRoute$1(currentRoute, clicked, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(currentRoute, cat);
			const clickedRoute = clicked.route;
			if (!fam || !clickedRoute) return clickedRoute ?? currentRoute;
			const wants = axisWants$1(currentRoute, clicked, cat);
			return matrixCell$1(fam, wants.variant, wants.quant, cat) ?? clickedRoute;
		}
		/**
		* Only-existing-combinations (2026-08-16 — "ONLY show models combinations
		* that exist"): does clicking `clicked` from `currentRoute` land on a
		* REAL catalog cell?
		*
		* Derives the SAME wanted coordinates as the composer (axisWants — one
		* derivation) and asks the matrix directly whether that cell exists
		* (matrixCell). This is NOT derivable from composeVariantRoute's return:
		* the composer falls back to ``clicked.route`` when the cell is missing,
		* so a phantom combo and a real one return the same string — the silent
		* sibling-axis switch the fallback causes is exactly the phantom
		* combination this check keeps OUT of the axis dropdowns.
		*
		* Patch-only variants (no ``route``) always compose — they layer onto
		* whatever cell is active, so they always exist. An unresolvable family
		* (catalog not loaded yet) also passes: without the matrix we cannot
		* positively know a cell is missing, and the served variants list is
		* itself catalog-derived — hiding is only correct on positive evidence.
		*/
		function axisCellExists$1(currentRoute, clicked, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!clicked.route) return true;
			const fam = familyOf$1(currentRoute, cat);
			if (!fam) return true;
			const wants = axisWants$1(currentRoute, clicked, cat);
			return matrixCell$1(fam, wants.variant, wants.quant, cat) !== void 0;
		}
		/**
		* True when the family owns its version axis via a declared ``Variant``
		* group (Krea 2 Turbo/Raw, …). The legacy sibling-picker defers to the
		* matrix system in that case so the two never render duplicate rows
		* (2026-08-08 — one system, not two).
		*/
		function familyHasVariantAxis$1(routeKey, cat = catalogStore$1.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf$1(routeKey, cat);
			const groups = fam ? cat.families?.[fam]?.variant_groups : void 0;
			return !!groups && "Variant" in groups;
		}
		var CARD_GENRES$1, catalogStore$1, _cacheTime$1, _CACHE_TTL_MS$1, _inflight$5, _bgRetryTimer$1;
		var init_modelCatalog$1 = __esmMin((() => {
			init_api$1();
			init_catalogContract$1();
			init_catalogContractStore$1();
			init_clientStore$1();
			CARD_GENRES$1 = [
				"image",
				"video",
				"audio",
				"3d",
				"motion",
				"other",
				"text"
			];
			catalogStore$1 = createClientStore$1({
				catalog: null,
				loaded: false
			});
			_cacheTime$1 = 0;
			_CACHE_TTL_MS$1 = 3e4;
			_inflight$5 = null;
			_bgRetryTimer$1 = null;
			/* v8 ignore next -- module warm-load runs only in browser builds
			* (Vite sets MODE to exactly "development"/"production"); under vitest
			* MODE is "test", and under a plain-Node import (the release probe)
			* import.meta.env is undefined — both arms never reach the load, so
			* no fetch fires and no retry timer keeps the process alive
			* (2026-09-12). */
			if ({}.env?.MODE === "development" || {}.env?.MODE === "production") ensureCatalog$1();
		}));
		// ../../web-kit/catalog/src/catalogContractStore.ts
		/** Wall-clock stamp for error surfaces — a once-only toast may outlive the
		*  outage that produced it, so the operator should also see WHEN it fired.
		*  24h local time, seconds resolution. */
		function _stamp$1() {
			return (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour12: false });
		}
		/** Sink-safe toast for the STORE report paths (audit R-S4, 2026-10-22):
		*  `contractToast` stays loud for direct callers — an unwired sink must
		*  surface — but the outcome paths themselves must never throw through
		*  their result. At cold boot the module-warm ensureCatalog can race the
		*  entry face that wires the sink; an unwired reportOk used to throw
		*  BEFORE catalogStore.setState — a healthy load rejected and every
		*  retry re-failed. The toast is lost + logged here; the record stands.
		*/
		function _reportToast$1(type, message, action) {
			try {
				contractToast$1(type, message, action);
			} catch (err) {
				console.error("[catalogContract] toast not delivered (sink unwired):", message, err);
			}
		}
		/** Retry = force re-fetch the catalog (bypasses the TTL cache), which
		*  re-validates + re-reports. Lazy import: modelCatalog imports THIS store
		*  (for CatalogContractError reporting) — a static import would be circular. */
		function retryCatalog$1() {
			Promise.resolve().then(() => (init_modelCatalog$1(), modelCatalog_exports$1)).then(({ loadCatalog }) => loadCatalog({ force: true })).catch((err) => {
				console.error("[catalogContract] retryCatalog failed:", err);
			});
		}
		var IDLE$1, _lastToastedOutage$1, useCatalogContractStore$1;
		var init_catalogContractStore$1 = __esmMin((() => {
			init_clientStore$1();
			init_contractToast$1();
			IDLE$1 = {
				state: "idle",
				violations: [],
				error: null
			};
			_lastToastedOutage$1 = null;
			useCatalogContractStore$1 = createClientStore$1((set, get) => ({
				record: IDLE$1,
				reportOk: () => {
					const wasOutage = get().record.state === "error";
					_lastToastedOutage$1 = null;
					set({ record: {
						state: "loaded",
						violations: [],
						error: null
					} });
					if (wasOutage) _reportToast$1("info", `Catalog back online (at ${_stamp$1()}).`);
				},
				reportViolation: (violations) => {
					console.error(`[catalogContract] catalog contract violation (at ${_stamp$1()}):`, violations);
					set({ record: {
						state: "violation",
						violations,
						error: null
					} });
					const first = violations[0];
					_reportToast$1("error", `Catalog contract violation — ${first ? first.kind && first.kind !== "catalog" ? `${first.kind}: ${first.message}` : first.message : "the catalog response did not match the expected shape"} (at ${_stamp$1()}). Some models may be missing. Retry re-fetches the catalog.`, {
						label: "Retry",
						onClick: retryCatalog$1
					});
				},
				reportError: (message) => {
					const clean = message.trim();
					console.error(`[catalogContract] catalog fetch failed (at ${_stamp$1()}):`, clean);
					set({ record: {
						state: "error",
						violations: [],
						error: clean
					} });
					if (clean === _lastToastedOutage$1) return;
					_lastToastedOutage$1 = clean;
					_reportToast$1("error", `Catalog unavailable — ${clean} (at ${_stamp$1()}). Retry re-fetches the catalog.`, {
						label: "Retry",
						onClick: retryCatalog$1
					});
				},
				clear: () => {
					_lastToastedOutage$1 = null;
					set({ record: IDLE$1 });
				}
			}));
		}));
		// ../../web-kit/catalog/src/runStatusContract.ts
		/** Validate a status payload against the ONE status-channel contract.
		* Accepts a parsed body of ANY response (200 or non-ok) — the caller
		* decides what a violation means on its branch. */
		function validateRunStatusContract$1(payload) {
			const violations = [];
			if (!isObj$2(payload)) return {
				valid: false,
				violations: [{
					field: "body",
					kind: "shape",
					message: "Status payload is not an object — this is an error body, not a contract."
				}]
			};
			if (typeof payload.run_id !== "string" || !payload.run_id) violations.push({
				field: "run_id",
				kind: "missing",
				message: "Status payload has no run_id — it cannot identify the run."
			});
			if (typeof payload.status !== "string" || !RUN_STATUSES$1.has(payload.status)) violations.push({
				field: "status",
				kind: "invalid",
				message: `Run-level status ${JSON.stringify(payload.status)} is not in the backend vocabulary (${[...RUN_STATUSES$1].join(", ")}).`
			});
			if (!Array.isArray(payload.stages)) violations.push({
				field: "stages",
				kind: "missing",
				message: "Status payload has no stages array — stage progress cannot be located."
			});
			else payload.stages.forEach((stage, i) => {
				if (!isObj$2(stage)) {
					violations.push({
						field: `stages.${i}`,
						kind: "shape",
						message: `Stage ${i} is not an object.`
					});
					return;
				}
				const core = [
					["id", stage.id],
					["name", stage.name],
					["index", stage.index],
					["status", stage.status]
				];
				for (const [field, value] of core) if (field === "index" ? typeof value !== "number" : typeof value !== "string") violations.push({
					field: `stages.${i}.${field}`,
					kind: "missing",
					message: `Stage ${i} has no ${field} — the stage cannot be rendered.`
				});
			});
			return {
				valid: violations.length === 0,
				violations
			};
		}
		/** True when a non-ok body carries the backend's contract-violation
		* signature (flow_status 500s: {error, run_id, violations: [...]}). */
		function hasViolationsSignature$1(body) {
			return isObj$2(body) && Array.isArray(body.violations);
		}
		var _RUN_STATUS_VALUES$1, RUN_STATUSES$1, RunStatusContractError$1, isObj$2;
		var init_runStatusContract$1 = __esmMin((() => {
			_RUN_STATUS_VALUES$1 = [
				"pending",
				"running",
				"completed",
				"failed",
				"stopped",
				"interrupted",
				"unknown",
				"queued"
			];
			RUN_STATUSES$1 = new Set(_RUN_STATUS_VALUES$1);
			RunStatusContractError$1 = class extends Error {
				constructor(runId, violations) {
					super(`Run status contract violation for ${runId} (${violations.length}): ${violations[0]?.message ?? "unknown"}`);
					this.name = "RunStatusContractError";
					this.violations = violations;
				}
			};
			isObj$2 = (v) => v != null && typeof v === "object" && !Array.isArray(v);
		}));
		// ../../web-kit/catalog/src/runStatusContractStore.ts
		/** Re-poll the run — the toast's Retry action. Recovered → clear; still
		*  bad → re-report (a fresh toast). Lazy import: FlowProtocol pulls the
		*  whole protocol layer; the store only needs it on click. */
		function repoll$1(runId) {
			if (repollInFlight$1.has(runId)) return;
			repollInFlight$1.add(runId);
			Promise.resolve().then(() => (init_FlowProtocol(), FlowProtocol_exports)).then(({ pollFlowRun }) => pollFlowRun(runId, void 0, {
				maxWaitMs: 3e4,
				intervalMs: 2e3
			})).then(() => useRunStatusContractStore$1.getState().clear()).catch((err) => {
				console.error("[runStatusContract] repoll failed:", runId, err);
			}).finally(() => {
				repollInFlight$1.delete(runId);
			});
		}
		function toastVerdict$1(v) {
			const toast = contractToast$1;
			if (v.kind === "violation") {
				const first = v.violations[0]?.message ?? "the status response did not match the expected shape";
				toast("error", `Run ${v.runId}: ${v.violations.length} contract issue(s) — ${first}. Retry to re-check, or re-run the card.`, {
					label: "Retry",
					onClick: () => repoll$1(v.runId)
				});
			} else toast("error", `Run ${v.runId}: status channel error — ${v.message}. Retry to re-check.`, {
				label: "Retry",
				onClick: () => repoll$1(v.runId)
			});
		}
		var repollInFlight$1, useRunStatusContractStore$1;
		var init_runStatusContractStore$1 = __esmMin((() => {
			init_clientStore$1();
			init_contractToast$1();
			repollInFlight$1 = /* @__PURE__ */ new Set();
			useRunStatusContractStore$1 = createClientStore$1((set) => ({
				verdict: null,
				reportViolation: (runId, violations) => {
					console.error("[runStatusContract] status channel violation:", runId, violations);
					const verdict = {
						kind: "violation",
						runId,
						violations
					};
					set({ verdict });
					toastVerdict$1(verdict);
				},
				reportError: (runId, message) => {
					console.error("[runStatusContract] status channel error:", runId, message);
					const verdict = {
						kind: "error",
						runId,
						message
					};
					set({ verdict });
					toastVerdict$1(verdict);
				},
				clear: () => set({ verdict: null })
			}));
		}));
		// ../../web-kit/contracts/lib/extraKeys.js
		/** THE TYPED WRITE — declarations pass their literal through this
		*  so an unknown key or malformed value fails EVERY wall: tsc at
		*  the literal, this throw at runtime (spread arms), the boot
		*  validator on any served envelope, and the estate law suite on
		*  the wire. Never a silently dead write. */
		function bag(b) {
			const where = "extra bag";
			for (const key of Object.keys(b)) if (!EXTRA_KEY_SET.has(key)) throw new Error(where + " carries '" + key + "' — not in the contract's vocabulary (packages/web-kit/contracts/src/extraKeys.ts). A key outside the table has no reader spelling and would be a silent dead write. Add it to EXTRA_KEYS with its type and owners, or fix the spelling.");
			const str = (k) => {
				const v = b[k];
				if (v !== void 0 && typeof v !== "string") throw new Error(where + "." + k + " must be a string — got " + JSON.stringify(v));
			};
			const num = (k) => {
				const v = b[k];
				if (v !== void 0 && typeof v !== "number") throw new Error(where + "." + k + " must be a number — got " + JSON.stringify(v));
			};
			const bool = (k) => {
				const v = b[k];
				if (v !== void 0 && typeof v !== "boolean") throw new Error(where + "." + k + " must be a boolean — got " + JSON.stringify(v));
			};
			str("group");
			str("visible_when");
			str("tooltip");
			str("placeholder");
			str("optionsFrom");
			str("wtype");
			str("zone");
			str("media");
			bool("required");
			bool("hidden");
			bool("serveDefault");
			num("width");
			num("columns");
			num("max_stack");
			{
				const v = b["order"];
				if (v !== void 0 && v !== null && typeof v !== "number") throw new Error(where + ".order must be a number or null — got " + JSON.stringify(v));
			}
			{
				const v = b["families"];
				if (v !== void 0 && (!Array.isArray(v) || v.some((x) => typeof x !== "string"))) throw new Error(where + ".families must be a string[] — got " + JSON.stringify(v));
			}
			if (b.wtype !== void 0 && !WTYPE_SET.includes(b.wtype)) throw new Error(where + " carries wtype '" + b.wtype + "' — not in WTYPE_SET. The renderer has no arm for it (a foreign wtype silently renders as a plain text input). Add it to WTYPE_SET with its seat, or fix the spelling.");
			if (b.zone !== void 0 && !ZONE_SET.includes(b.zone)) throw new Error(where + " carries zone '" + b.zone + "' — not in ZONE_SET (" + ZONE_SET.join(", ") + ").");
			if (b.media !== void 0 && !MEDIA_SET.includes(b.media)) throw new Error(where + " carries media '" + b.media + "' — not in MEDIA_SET (" + MEDIA_SET.join(", ") + ").");
			if (b.options !== void 0) {
				const seen = /* @__PURE__ */ new Set();
				for (const row of b.options) {
					const value = typeof row === "string" ? row : row.value;
					const label = typeof row === "string" ? row : row.label;
					if (value === "") throw new Error(where + ".options carries an empty value");
					if (label === "") throw new Error(where + ".options row '" + value + "' carries an empty label");
					if (seen.has(value)) throw new Error(where + ".options carries duplicate value '" + value + "' — an ambiguous pick");
					seen.add(value);
				}
			}
			if (b.visible_when !== void 0 && b.visible_when !== "") for (const guard of b.visible_when.split("&")) {
				const g = guard.trim();
				const ne = g.indexOf("!=");
				const eq = ne >= 0 ? -1 : g.indexOf("=");
				if (ne < 0 && eq < 0) throw new Error(where + ".visible_when guard '" + g + "' carries no operator (= or !=)");
				const at = ne >= 0 ? ne : eq;
				const key = g.slice(0, at).trim();
				const rhs = g.slice(at + (ne >= 0 ? 2 : 1)).trim();
				if (key === "") throw new Error(where + ".visible_when guard '" + g + "' carries an empty key");
				if (rhs === "") throw new Error(where + ".visible_when guard '" + g + "' carries an empty value");
			}
			return b;
		}
		/** THE TYPED READ — one getter for every face. `extraOf(node)`
		*  narrows a serialized ref node's meta.extra to the bag type;
		*  faces read keys off the result, never off a bare record. */
		function extraOf(node) {
			const raw = node?.meta?.["extra"];
			if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
			const w = raw["wtype"];
			if (w !== void 0 && w !== "" && !WTYPE_SET.includes(w)) throw new Error("serialized extra carries wtype '" + String(w) + "' — not in WTYPE_SET. The renderer has no arm for it (add it with its seat, or fix the spelling).");
			return raw;
		}
		var EXTRA_KEYS, EXTRA_KEY_SET, WTYPE_SET, WTYPE_SEATS, MEDIA_SET, ZONE_SET, ROLE_SET;
		var init_extraKeys = __esmMin((() => {
			EXTRA_KEYS = [
				"order",
				"group",
				"zone",
				"wtype",
				"width",
				"columns",
				"visible_when",
				"required_when",
				"tooltip",
				"required",
				"hidden",
				"families",
				"max_stack",
				"media",
				"placeholder",
				"options",
				"optionsFrom",
				"serveDefault",
				"default"
			];
			EXTRA_KEY_SET = new Set(EXTRA_KEYS);
			WTYPE_SET = [
				"number",
				"select",
				"slider",
				"text",
				"textarea",
				"boolean",
				"image",
				"file",
				"mesh",
				"image_list",
				"mask",
				"loras",
				"ip_adapters",
				"controlnets"
			];
			WTYPE_SEATS = {
				number: "atom",
				select: "atom",
				slider: "atom",
				text: "atom",
				textarea: "atom",
				boolean: "atom",
				image: "atom",
				file: "atom",
				mesh: "atom",
				image_list: "rail",
				mask: "mod-face",
				loras: "mod-face",
				ip_adapters: "mod-face",
				controlnets: "mod-face"
			};
			MEDIA_SET = [
				"video",
				"audio",
				"mod"
			];
			ZONE_SET = [
				"inputs",
				"params",
				"mods"
			];
			ROLE_SET = ["path"];
		}));
		// ../../web-kit/contracts/lib/laneRelations.js
		/** THE BLANK LAW (the estate's own): undefined, null, empty or
		*  whitespace string, empty array, empty object = NOT stated. A
		*  number (0 included), a boolean, a non-empty array (mod bag) or
		*  object = stated. Pure, shared by every word. */
		function laneBlank(v) {
			if (v === void 0 || v === null) return true;
			if (typeof v === "string") return v.trim() === "";
			if (Array.isArray(v)) return v.every((entry) => laneBlank(entry));
			if (typeof v === "object") {
				const proto = Object.getPrototypeOf(v);
				if (proto !== null && proto !== Object.prototype) return false;
				return Object.values(v).every((entry) => laneBlank(entry));
			}
			return false;
		}
		/** Judge the four words over one stated state. PURE: no I/O, no
		*  card code — the same call the bench door refuses with and the
		*  form renders inline. Every row fires only on the STATED side of
		*  the law (blank fields never violate requires/together; either_or
		*  stays unarmed until a member is stated — authoring-in-progress
		*  is never a write refusal). */
		function judgeLaneRelations(relations, values) {
			const out = [];
			const stated = (name) => Object.prototype.hasOwnProperty.call(values, name) && !laneBlank(values[name]);
			for (const rel of relations) {
				if (rel === null || typeof rel !== "object") continue;
				for (const row of rel.requires ?? []) {
					if (row === null || typeof row !== "object" || typeof row.field !== "string") continue;
					if (!stated(row.field)) continue;
					const missing = (row.needs ?? []).filter((n) => !stated(n));
					if (missing.length === 0) continue;
					out.push({
						field: row.field,
						message: "field '" + row.field + "' requires " + quote(missing) + " on this lane" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — state " + quote(missing) + " too, or drop '" + row.field + "'")
					});
				}
				for (const row of rel.conflicts ?? []) {
					if (row === null || typeof row !== "object") continue;
					if (typeof row.a !== "string" || typeof row.b !== "string") continue;
					if (!stated(row.a) || !stated(row.b)) continue;
					out.push({
						field: row.a,
						message: "fields '" + row.a + "' + '" + row.b + "' conflict on this lane" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — drop one of them")
					});
				}
				for (const row of rel.together ?? []) {
					if (row === null || typeof row !== "object") continue;
					const members = Array.isArray(row.fields) ? row.fields : [];
					if (members.length === 0) continue;
					if (!members.some(stated)) continue;
					if (members.filter((m) => !stated(m)).length === 0) continue;
					out.push({
						field: members.find(stated),
						message: "fields " + quote(members) + " ride together on this lane (state all or none)" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — state " + quote(members) + " together, or drop " + quote(members))
					});
				}
				for (const row of rel.either_or ?? []) {
					if (row === null || typeof row !== "object") continue;
					const groups = Array.isArray(row.groups) ? row.groups.filter((g) => Array.isArray(g)) : [];
					if (groups.length === 0) continue;
					const everyMember = groups.flat();
					if (!everyMember.some(stated)) continue;
					if (groups.filter((g) => g.every(stated)).length > 0) continue;
					out.push({
						field: everyMember.find(stated),
						message: "this lane takes one of " + groups.map((g) => "(" + quote(g) + ")").join(" or ") + " — the stated combination completes none of them" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — state one complete source, or drop the stated half")
					});
				}
				for (const row of rel.at_most_one ?? []) {
					if (row === null || typeof row !== "object") continue;
					const fields = Array.isArray(row.fields) ? row.fields.filter((f) => typeof f === "string") : [];
					if (fields.length < 2) continue;
					const present = fields.filter(stated);
					if (present.length <= 1) continue;
					out.push({
						field: present[1],
						message: "this lane takes at most one of " + quote(fields) + " — the state carries " + present.length + " (" + quote(present) + ")" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — one slot, one value")
					});
				}
				for (const row of rel.required ?? []) {
					if (row === null || typeof row !== "object") continue;
					const fields = Array.isArray(row.fields) ? row.fields.filter((f) => typeof f === "string") : [];
					if (row.any_of === true) {
						if (fields.length === 0) continue;
						if (fields.some(stated)) continue;
						out.push({
							field: fields[0],
							message: "this lane requires one of " + quote(fields) + " — none is stated" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — state one of them")
						});
						continue;
					}
					const missing = fields.filter((f) => !stated(f));
					if (missing.length === 0) continue;
					out.push({
						field: missing[0],
						message: "this lane requires " + quote(fields) + " — " + quote(missing) + " is not stated" + (row.cure !== void 0 && row.cure !== "" ? " — " + row.cure : " — state it, or use a lane that does not need it")
					});
				}
			}
			const seen = /* @__PURE__ */ new Set();
			return out.filter((v) => {
				if (seen.has(v.message)) return false;
				seen.add(v.message);
				return true;
			});
		}
		/** The unstated-required sentence stem — the opening words of every
		*  violation this judge emits for a required word that is simply
		*  UNSTATED (the incomplete-draft class). Exported as the ONE
		*  spelling every seat tests: the write door's filter (drop the
		*  class at the add seat), the run seat's refusal code (the class
		*  rides card_compose_incomplete, never a run face), and the drafts
		*  domain's one-time heal of rows the old carry poisoned. A text
		*  CARRIES the class when the stem appears anywhere in it — the
		*  judge's own messages open with it, and persisted composites
		*  embed it after the door's prefix.
		* @param text the refusal sentence to classify
		* @returns true when the sentence is the unstated-required voice */
		function isUnstatedRequiredVoice(text) {
			return text.includes(UNSTATED_REQUIRED_STEM);
		}
		/** THE WRITE-SEAT SPELLING of the frictionless-authoring ruling
		*  (operator 2026-11-11: "The refusal is never one keystroke at a
		*  time … you are submitting a form, not hacking the mainframe"):
		*  the ONE function every write-side gate calls after the strict
		*  judge — it drops the authoring-incomplete class (the
		*  unstated-required word, a together half, an either_or half, and
		*  the DELIVERABLE-SIZE half).
		*  The registry's write doors AND the form's inline gate BOTH drop
		*  through THIS function — attempt 12 (2026-11-11) was exactly this
		*  drift: the door filtered, the form's own copy of the judgment
		*  didn't, and the operator's keystroke refused while every wall
		*  was green because the walls drove the door, not the form. One
		*  spelling; a second copy of this class test anywhere is the
		*  multiple-seat disease.
		*  THE SIZE HALF (2026-11-15, the operator's image-edit burn: width
		*  2024 typed, height still empty, and the bench refused the
		*  keystroke with "state both width and height" — so NEITHER axis
		*  ever landed and the run refused a card the studio showed filled):
		*  writing a form is sequential, so a stated size pair is only ever
		*  admissibly half-typed. The write seat admits the half; the run
		*  seat still refuses it (judgeDeliverableSize rides the strict
		*  judge there).
		* @param violations the strict judge's violations (any seat)
		* @returns the violations a write-side gate may voice */
		function dropAuthoringIncomplete(violations) {
			return violations.filter((v) => !isUnstatedRequiredVoice(v.message) && !isTogetherHalfVoice(v.message) && !isEitherOrHalfVoice(v.message) && !isDeliverableHalfVoice(v.message));
		}
		/** The together-half class test: the sentence names a together group
		*  whose members are not all stated yet.
		* @param text the refusal sentence to classify
		* @returns true when the sentence is the together-half voice */
		function isTogetherHalfVoice(text) {
			return text.includes(TOGETHER_HALF_STEM);
		}
		/** The either_or-half class test: the sentence names an alternative
		*  none of whose groups the stated fields complete yet.
		* @param text the refusal sentence to classify
		* @returns true when the sentence is the either_or-half voice */
		function isEitherOrHalfVoice(text) {
			return text.includes(EITHER_OR_HALF_STEM);
		}
		/** The deliverable-size half's sentence stem (judgeDeliverableSize's
		*  first law): match_input_resolution is OFF and exactly one axis is
		*  stated. THE WRITE SEAT ADMITS THIS CLASS (the frictionless-authoring
		*  ruling, extended 2026-11-15): the pair can only be typed one key at
		*  a time, so judging each keystroke as a malformed deliverable made
		*  the pair UNWRITABLE and the card unrunnable. The RUN seat keeps the
		*  strict judgment — a half pair never composes.
		* @param text the refusal sentence to classify
		* @returns true when the sentence is the deliverable-size half voice */
		function isDeliverableHalfVoice(text) {
			return text.includes(DELIVERABLE_HALF_STEM);
		}
		/** The heal's stricter twin: the text is the unstated-required class
		* AND NOTHING ELSE. A composite refusal (the judge joins multiple
		* violations with "; ") can carry the stem beside a stated-wrong
		* half — healing that row would erase a REAL failure. The drafts
		* domain's one-time heal runs on persisted rows and must fire only
		* on pure members of the class: every segment passes the stem test
		* or the row keeps its failed face.
		* @param text the persisted refusal sentence to classify
		* @returns true when every segment of the text is the
		*  unstated-required voice */
		function isPurelyUnstatedRequiredVoice(text) {
			if (!isUnstatedRequiredVoice(text)) return false;
			return text.split(/;\s*|\n/).filter((segment) => segment.trim() !== "").every((segment) => isUnstatedRequiredVoice(segment));
		}
		/** Judge the LANE SURFACE (the parameter-surface half of the same
		*  declaration): a STATED card-schema field outside the lane's
		*  declared surface fires nothing at compose — refuse it here, in
		*  the field's voice, a priori. `schemaFields` are the card's own
		*  field names (the walk the claim law already owns); fields the
		*  surface declares but the card does not carry are the claim
		*  law's refusal, never this one. A null surface (the family
		*  declares none) judges nothing — legacy families keep the card's
		*  union table until they declare. */
		function judgeLaneSurface(surface, schemaFields, values) {
			if (surface === null || surface === void 0) return [];
			const declared = new Set(surface);
			const out = [];
			for (const name of schemaFields) {
				if (declared.has(name)) continue;
				if (!Object.prototype.hasOwnProperty.call(values, name)) continue;
				if (laneBlank(values[name])) continue;
				out.push({
					field: name,
					message: "field '" + name + "' fires nothing on this lane (the variant's declared surface is " + (surface.length > 0 ? surface.join(", ") : "empty") + ") — drop it or switch lane"
				});
			}
			return out;
		}
		/** THE DELIVERABLE-SIZE JUDGMENT (the ground-truth cure,
		*  2026-11-12): the size law as a pure judgment — a stated pair
		*  SIZES THE RENDER (the lane derives the encoder's pixel budget
		*  from w·h and samples an exact w×h latent; the delivered frame
		*  is the rendered frame, no post-decode resize). The match toggle
		*  owns the door: ON (default, including an unstated toggle —
		*  absence never opts out of the source frame) + a stated axis
		*  refuses field-named with the flip in the voice; OFF with
		*  NEITHER axis passes (the flip-then-type flow — the card stays
		*  runnable while the numbers are empty); OFF with exactly ONE
		*  axis refuses (a half deliverable is malformed); OFF with BOTH
		*  demands integers ≥ 16 (the blank-image and int laws,
		*  input-prep's precedent).
		*
		*  ONE SPELLING, FOUR SEATS: the engine builds throw it (the kit's
		*  refuseDeliverableSize — the throwing twin over this judgment),
		*  the bench write/run door appends it (the deliverable carve), and
		*  the client form gate + compose mirror append it too. Presence is
		*  `undefined`-shaped — the builds' own read, moved verbatim (a
		*  null is stated here, exactly as the firing gate reads it; the
		*  lane judges' blank law does not apply inside the size door).
		*
		*  @param params the run params (match_input_resolution/width/height).
		*  @returns the violation (at most one — the first law in the order
		*  half, integer, floor, on-stated), empty when the state is lawful. */
		function judgeDeliverableSize(params) {
			const sizeMatched = params["match_input_resolution"] === false;
			const width = params["width"];
			const height = params["height"];
			const voice = (why) => ({
				field: "width",
				message: "'width' fires on the image-edit card (" + why + ") — the TS plane builds the stock plain-edit graph only; refusing instead of silently plain-editing"
			});
			if (sizeMatched) {
				if (width === void 0 !== (height === void 0)) return [voice("match_input_resolution is OFF — state both width and height (the render's canvas; the pair sizes the render itself — encoder budget + exact latent)")];
				if (width !== void 0 && !Number.isInteger(width) || height !== void 0 && !Number.isInteger(height)) return [voice("width/height must be integers — the resize takes whole pixels (the input-prep integer law)")];
				if (typeof width === "number" && width < 16 || typeof height === "number" && height < 16) return [voice("width/height must be at least 16px — smaller targets upscale to a blank (the input-prep blank-image law)")];
				return [];
			}
			if (width !== void 0 || height !== void 0) return [voice("match_input_resolution is ON — the render keeps the source's own frame; flip match_input_resolution to false to state width/height (the pair then sizes the render itself)")];
			return [];
		}
		/** THE LANE MIGRATION CARRY (operator 2026-10-12, the stuck-switch
		*  incident — live on :3088: a CustomVoice draft carrying `voice`,
		*  the variant switched to VoiceDesign, and the write REFUSED
		*  "field 'voice' fires nothing on this lane — drop it or switch
		*  lane" while the form HIDES the voice row on the new lane: the
		*  named cure is unclickable and the switch itself cannot land,
		*  wedging the studio between "the studio shows your edit; the
		*  bench does not").
		*
		*  THE LAW: a lane change is a MIGRATION, not a refusal. A stated
		*  member that the PRIOR lane's surface declared but the new lane's
		*  does not take is stale carry — it rides nothing at compose, so
		*  the write door DROPS it and lands the switch. The a priori
		*  refusal keeps its teeth exactly where they belong: a member
		*  stated on the CURRENT lane that no prior lane declared is
		*  authored state, refused in the field's voice as before. This is
		*  the same blank law judgeLaneSurface already runs — the stale set
		*  is precisely the refusal set ∩ the prior surface. The membership
		*  test rides the SURFACES (the DECL's own vocabulary), never the
		*  card schema walk: surfaces name members the card schema does not
		*  carry flat (voice_name is a mod rider — the schemaNames walk
		*  skipped it and the pair half-survived the first cut of this
		*  law).
		*
		*  @param prevSurface the prior (family × variant) lane's surface —
		*  the lane the state is leaving
		*  @param nextSurface the resolved lane's surface — the lane the
		*  write selects
		*  @param values the MERGED view the write door would judge
		*  @returns the stale member names to delete from the merged view
		*  (empty when the surfaces name no such members). */
		function laneStaleCarry(prevSurface, nextSurface, values) {
			if (prevSurface === null || prevSurface === void 0) return [];
			if (nextSurface === null || nextSurface === void 0) return [];
			const prev = new Set(prevSurface);
			const next = new Set(nextSurface);
			const out = [];
			for (const name of Object.keys(values)) {
				if (next.has(name)) continue;
				if (!prev.has(name)) continue;
				if (laneBlank(values[name])) continue;
				out.push(name);
			}
			return out;
		}
		/** The transitive together-closure of a stale set: a stale member
		*  takes its together-group with it, and a group-mate made stale by
		*  THAT pass takes its own group too — a FIXPOINT, never a single
		*  pass (overlapping groups in the wrong declaration order would
		*  strand a transitively-dropped sibling: [{together:[b,c]},
		*  {together:[a,b]}] with stale {a} closes to {a,b,c} in BOTH
		*  declaration orders; a single pass yields {a,b} when [b,c] is
		*  declared first). Siblings already blank are not carried state
		*  and stay put.
		*  @param rows the judged relations (family + resolved variant —
		*  the same rows the admission judges)
		*  @param stale the seed stale members (mutated in place to the
		*  closure; callers pass the seat's own set)
		*  @param values the merged view (a stated, non-blank sibling is
		*  carried state; a blank one is not)
		*  @returns the closed stale set (the same set instance). */
		function laneTogetherClosure(rows, stale, values) {
			let grew = true;
			while (grew) {
				grew = false;
				for (const rel of rows) for (const group of rel?.together ?? []) {
					if (!group.fields.some((m) => stale.has(m))) continue;
					for (const m of group.fields) {
						if (stale.has(m)) continue;
						if (laneBlank(values[m])) continue;
						stale.add(m);
						grew = true;
					}
				}
			}
			return stale;
		}
		/** The effective surface for one (family × variant) lane: the
		*  family base plus the variant's additions (the cascade law —
		*  later layers add, never subtract). Null family params = the
		*  family declares no surface (the legacy card-authored truth). */
		function laneSurfaceOf(familyParams, variantParams, cellParams) {
			if (familyParams === void 0 || familyParams === null) return null;
			if ((variantParams === void 0 || variantParams === null) && (cellParams === void 0 || cellParams === null)) return [...familyParams];
			return [.../* @__PURE__ */ new Set([
				...familyParams,
				...variantParams ?? [],
				...cellParams ?? []
			])];
		}
		/** The bounds class test: the sentence is the lane's per-field
		*  range refusal.
		*  @param text the refusal sentence to classify
		*  @returns true when the sentence is the bounds-range voice */
		function isLaneBoundsVoice(text) {
			return text.includes(LANE_BOUNDS_RANGE_STEM);
		}
		/** The canvas sentence stem — the pair judge's one spelling.
		*  @param text the refusal sentence to classify
		*  @returns true when the sentence is the canvas-pair voice */
		function isLaneCanvasVoice(text) {
			return text.includes(" is outside this lane's canvas (");
		}
		/** A ratio in the model's own `W:H` spelling (3 → '3:1', 1/3 →
		*  '1:3', 2.35 → '2.35:1') — a canvas refusal names the law in the
		*  units the model publishes, never a bare float. */
		function ratioWord(ratio) {
			const inv = 1 / ratio;
			if (ratio > 0 && Math.abs(inv - Math.round(inv)) < 1e-9) return "1:" + String(Math.round(inv));
			if (Math.abs(ratio - Math.round(ratio)) < 1e-9) return String(Math.round(ratio)) + ":1";
			return String(Math.round(ratio * 100) / 100) + ":1";
		}
		/** THE PAIR-LEVEL CANVAS JUDGMENT: the lane's declared canvas law
		*  over the STATED width/height pair. A half pair is authoring (the
		*  blank law's own tolerance), never a refusal; a blank or
		*  non-number side stands down (the card schema owns type
		*  refusals). Every failed clause rides the ONE sentence, and the
		*  named field is 'width' — the press strip's unstamp reverts it to
		*  the family default, which re-derives the pair.
		*  @param size the lane's canvas law (null/undefined = none).
		*  @param values the stated state (width/height read by name).
		*  @returns one violation, or none. */
		function judgeLaneSize(size, values) {
			if (size === null || size === void 0) return [];
			const w = values["width"];
			const h = values["height"];
			if (laneBlank(w) || laneBlank(h) || typeof w !== "number" || typeof h !== "number") return [];
			if (!Number.isFinite(w) || !Number.isFinite(h)) return [];
			const failed = [];
			if (size.multiple !== void 0 && (w % size.multiple !== 0 || h % size.multiple !== 0)) failed.push("both sides are multiples of " + size.multiple);
			const area = w * h;
			if (size.minArea !== void 0 && area < size.minArea) failed.push("area is at least " + size.minArea + " px");
			if (size.maxArea !== void 0 && area > size.maxArea) failed.push("area is at most " + size.maxArea + " px");
			const aspect = h === 0 ? Number.POSITIVE_INFINITY : w / h;
			if (size.minAspect !== void 0 && aspect < size.minAspect) failed.push("aspect is at least " + ratioWord(size.minAspect));
			if (size.maxAspect !== void 0 && aspect > size.maxAspect) failed.push("aspect is at most " + ratioWord(size.maxAspect));
			if (failed.length === 0) return [];
			return [{
				field: "width",
				message: "'width' × 'height': " + w + " × " + h + " is outside this lane's canvas (" + failed.join("; ") + ") — restate the pair inside the canvas, or leave it unstated for the family default (the model owns the floor and the ceiling — the declaration, not the form)"
			}];
		}
		/** THE ONE CANVAS DOOR: the per-field bounds plus the pair law, with
		*  the pair standing down while a per-side row already voices the
		*  crime (one crime, one row — a width below the lane's range must
		*  not ALSO be reported as an area miss).
		*  @param bounds the lane's per-field numeric domains.
		*  @param size the lane's canvas law (null/undefined = none).
		*  @param values the stated state.
		*  @returns every canvas violation the write/run seats voice. */
		function judgeLaneCanvas(bounds, size, values) {
			const out = judgeLaneBounds(bounds, values);
			if (out.some((v) => v.field === "width" || v.field === "height")) return out;
			return [...out, ...judgeLaneSize(size, values)];
		}
		function laneBoundsOf(familyBounds, variantBounds) {
			if (familyBounds === void 0 || familyBounds === null) return variantBounds === void 0 || variantBounds === null ? null : { ...variantBounds };
			if (variantBounds === void 0 || variantBounds === null) return { ...familyBounds };
			const merged = { ...familyBounds };
			for (const [name, row] of Object.entries(variantBounds)) merged[name] = {
				...familyBounds[name] ?? {},
				...row
			};
			return merged;
		}
		/** Judge the bounds over one stated state. PURE. Blank fields never
		*  violate (the blank law: unstated is the family default's
		*  business, not a refusal); non-numbers are the card schema's own
		*  refusal, never re-voiced here; a stated number outside its row
		*  refuses IN THE FIELD'S VOICE, cure included. */
		function judgeLaneBounds(bounds, values) {
			if (bounds === null) return [];
			const out = [];
			for (const [name, row] of Object.entries(bounds)) {
				if (!Object.prototype.hasOwnProperty.call(values, name)) continue;
				const v = values[name];
				if (laneBlank(v) || typeof v !== "number" || !Number.isFinite(v)) continue;
				const floor = row.min;
				const ceiling = row.max;
				if (!(floor !== void 0 && v < floor) && !(ceiling !== void 0 && v > ceiling)) continue;
				const span = floor !== void 0 && ceiling !== void 0 ? floor + "–" + ceiling : floor !== void 0 ? "at least " + floor : "at most " + ceiling;
				out.push({
					field: name,
					message: "'" + name + "': " + v + " is outside this lane's range (" + span + ") — restate it inside the span, or leave it unstated for the family default (the model owns the floor and the ceiling — the declaration, not the form)"
				});
			}
			return out;
		}
		/** The variant rail's unknown-variant refusal body — the one
		*  spelling, composed by the door (cardsVariant) and the client
		*  mirror (card-base composeValidate) alike; the FRAME rides the
		*  caller (`card_compose phase N:` at the door, the phase-less
		*  `card_compose:` on the client).
		*
		* @param stated the variant the caller stated, verbatim.
		* @param model the model id the variant pool belongs to.
		* @param known the offered variant ids, door order.
		* @returns the refusal body, frame-free. */
		function unknownVariantVoice(stated, model, known, familyLanes) {
			if (familyLanes !== void 0 && familyLanes.includes(stated)) return JSON.stringify(stated) + " is a WINDOW FAMILY, not a variant — model " + JSON.stringify(model) + " derives its window family from the doc's own shape (" + familyLanes.join(", ") + "; derived, never stated). Drop the variant and the doc derives its family, or state one of the model variants (known: " + known.join(", ") + ").";
			return "unknown variant " + JSON.stringify(stated) + " for model " + JSON.stringify(model) + " (known: " + known.join(", ") + ")";
		}
		/** The variant rail's unknown-quant refusal body — same contract as
		*  {@link unknownVariantVoice}: one spelling, frame at the caller.
		*  THE HONEST VOICE (the axis-unification cure, 2026-11-06 — the
		*  operator's anima burn: the served matrix carried zero Quant rows
		*  while the DECL declared two, and the old empty tail asserted the
		*  DECL's absence, which the caller's matrix cannot see). An empty
		*  `known` is a statement about the CALLER'S PROJECTION — the served
		*  matrix it was handed — so the tail names the projection and the
		*  sync break, never a DECL fact; the DECL's own cells, when the
		*  projection carries them, ride the known list.
		*
		* @param stated the quant the caller stated, verbatim.
		* @param model the model id the cells belong to.
		* @param variant the variant whose cells were searched.
		* @param known the variant's offered quants, door order; empty
		*  yields the projection-break tail.
		* @returns the refusal body, frame-free. */
		function unknownQuantVoice(stated, model, variant, known) {
			return "unknown quant " + JSON.stringify(stated) + " for model " + JSON.stringify(model) + " variant " + JSON.stringify(variant) + (known.length > 0 ? " (known: " + known.join(", ") + ")" : " (the served matrix declares no cells for this variant — DECL/projection sync break)");
		}
		/** THE ROUTE ENVELOPE GATE'S ONE JUDGE (the voice audit, 2026-10-11:
		*  six hand-mirrored spellings, two frames): a stated numeric
		*  steps/cfg outside the selected variant's closed envelope is the
		*  one refusal — the door (cardsVariant's envelopeRefusal) and the
		*  client mirror (card-base composeValidate clause 3) both ask this
		*  judge, never a divergent copy. The skips ride verbatim: a null
		*  envelope, an absent bound, a non-numeric or non-finite statement
		*  never refuse; a stated value inside the closed interval is
		*  caller agency. The married clause and the lane-read tail are the
		*  DOOR's own decorations — callers append what their seat knows.
		*
		* @param stated the caller's raw body — only numeric steps/cfg ride.
		* @param envelope the selected variant's declared envelope, null
		*  when the variant declares none; each bound is the closed
		*  [min, max] pair the DECL law writes.
		* @param variant the selected variant's id and route.
		* @returns the first offending knob with its composed voice, or
		*  null when every stated value sits inside. */
		function judgeSamplerEnvelope(stated, envelope, variant) {
			if (envelope === null) return null;
			for (const knob of ["steps", "cfg"]) {
				const bound = envelope[knob];
				if (bound === void 0) continue;
				const value = stated[knob];
				if (typeof value !== "number" || !Number.isFinite(value)) continue;
				const [lo, hi] = bound;
				if (value >= lo && value <= hi) continue;
				return {
					knob,
					stated: value,
					lo,
					hi,
					voice: "stated " + knob + " " + String(value) + " is OUTSIDE the route envelope for variant " + JSON.stringify(variant.id) + (variant.route !== void 0 && variant.route !== "" ? " (route " + variant.route + ")" : "") + " — the declared envelope is [" + String(lo) + ", " + String(hi) + "]"
				};
			}
			return null;
		}
		/** The envelope refusal's CURE — the sentence that tells the
		*  operator what to do about it. Both seats append it verbatim
		*  after the judge's voice (the door interleaves its marriage
		*  clause between); the cure is one spelling because it is the
		*  half the operator reads.
		*
		* @returns the cure sentence, unpunctuated at both ends. */
		function samplerEnvelopeCure() {
			return "The variant rail owns its sampler marriage: state values inside the envelope, or pick a different route.";
		}
		/** One family's declared lane surface + laws, verbatim. Absent
		*  members stay absent (the absent-equals-empty law: nothing is
		*  invented, and a family that declares nothing yields an empty
		*  base with no relations key). */
		function laneContractOf(decl) {
			const variants = {};
			for (const v of decl.variants ?? []) {
				const cells = {};
				for (const c of v.cells ?? []) if (c.params !== void 0) cells[c.quant] = { params: [...c.params] };
				if (v.params === void 0 && v.relations === void 0 && v.bounds === void 0 && v.sampler_envelope === void 0 && Object.keys(cells).length === 0) continue;
				variants[v.id] = {
					...v.params !== void 0 ? { params: [...v.params] } : {},
					...v.relations !== void 0 ? { relations: v.relations } : {},
					...v.bounds !== void 0 || v.sampler_envelope !== void 0 ? { bounds: envelopeBoundsOf(v.bounds, v.sampler_envelope) } : {},
					...v.sampler_envelope !== void 0 ? { sampler_envelope: v.sampler_envelope } : {},
					...Object.keys(cells).length > 0 ? { cells } : {}
				};
			}
			return {
				...decl.params !== void 0 ? { base: [...decl.params] } : {},
				...decl.relations !== void 0 ? { relations: decl.relations } : {},
				...decl.bounds !== void 0 ? { bounds: decl.bounds } : {},
				...decl.size !== void 0 ? { size: decl.size } : {},
				variants
			};
		}
		/** THE ROUTE ENVELOPE IS BOUNDS (2026-10-11, the operator's wall:
		* "the entire point of the schema rework was so this was impossible
		* by design"): a variant's sampler_envelope is the SAME closed
		* interval the bench's stamp gate refuses with (envelopeRefusal) —
		* project it into the variant's bounds rows so the form's inline
		* gate, the run gate, and the compose door judge ONE truth. The
		* envelope OWNS both endpoints for steps/cfg (the door is the
		* authority; a family bound that contradicts its own variant's
		* envelope is a DECL bug, and the door's voice wins). Before this,
		* a family that declared only envelopes (krea-2) served bounds
		* null — the form judged NOTHING while the door refused the write
		* 300ms after the press. */
		function envelopeBoundsOf(bounds, envelope) {
			const out = { ...bounds ?? {} };
			if (envelope === void 0) return out;
			if (Array.isArray(envelope.steps) && envelope.steps.length === 2) out.steps = {
				...out.steps ?? {},
				min: envelope.steps[0],
				max: envelope.steps[1]
			};
			if (Array.isArray(envelope.cfg) && envelope.cfg.length === 2) out.cfg = {
				...out.cfg ?? {},
				min: envelope.cfg[0],
				max: envelope.cfg[1]
			};
			return out;
		}
		/** THE CONTRACT MAP for a card's declared families: family id → its
		*  lane contract. Families that declare no params and no laws are
		*  omitted (legacy families judge nothing; serving an empty row
		*  would only cost the agent tokens). */
		function laneContractsFor(familyIds, declOf) {
			const out = {};
			for (const id of familyIds) {
				const decl = declOf(id);
				if (decl === void 0) continue;
				const contract = laneContractOf(decl);
				if ((contract.base ?? []).length === 0 && contract.relations === void 0 && contract.bounds === void 0 && Object.keys(contract.variants).length === 0) continue;
				out[id] = contract;
			}
			return out;
		}
		/** THE MARRIED-KNOB AGGREGATION (#36, the recipes rework — compose
		*  card.ts's own layering verbatim: "a call's own knobs > the lora
		*  entry's steps > this steps row"): when a served kind declares a
		*  knob marriage and a counting bag rides, the knob is the BAG's —
		*  stated on the row first, else the catalog row's default,
		*  Math.max across the bag ("8 on a 4-step distill is fine, 4 on an
		*  8-step is undercooked"). THE ONE SPELLING (axis-unification item
		*  6, D6 — the resolver-consolidation home, beside the voices): the
		*  face's resolver (card-base resolveValue) displays through this
		*  math instead of a private copy, so the display and the compose
		*  layering cannot drift. A bag id the catalog does not serve
		*  contributes nothing (the mod plane and the compose door refuse
		*  unknown ids loudly — the display never invents a refusal of its
		*  own). PURE, no I/O.
		*
		*  @param kind the served modifier kind (marries + catalog options).
		*  @param bag the doc's riding array for the kind's param_key —
		*  entries may be any shape; non-object rows contribute nothing.
		*  @returns the knob → married value map, only knobs with at least
		*  one finite count; absent keys are untouched by the caller. */
		function marriedKnobValues(kind, bag) {
			const out = {};
			if (kind.marries === void 0) return out;
			const catalog = new Map((kind.options ?? []).map((o) => [o.value, o]));
			for (const knob of Object.keys(kind.marries)) {
				const counts = [];
				for (const row of bag) {
					if (row === null || typeof row !== "object") continue;
					const stated = row[knob];
					if (typeof stated === "number" && Number.isFinite(stated)) {
						counts.push(stated);
						continue;
					}
					const id = row["id"];
					const fromCatalog = typeof id === "string" ? catalog.get(id)?.defaults?.[knob] : void 0;
					if (typeof fromCatalog === "number" && Number.isFinite(fromCatalog)) counts.push(fromCatalog);
				}
				if (counts.length > 0) out[knob] = Math.max(...counts);
			}
			return out;
		}
		/** THE DEFAULT POOL (the wire face): offered rows minus the Recipe
		*  group; an all-Recipe family falls back to every offered row (the
		*  recipe-only family still resolves — the door's own
		*  configured.length gate). Exported for the seat that must refuse
		*  an all-hidden family BEFORE its stated search (the door's early
		*  check, order-pinned by its suite) — the pool itself has one
		*  spelling here. */
		function offeredPool(variants) {
			const offered = visibleRows(variants);
			const configured = offered.filter((v) => v.group !== "Recipe");
			return configured.length > 0 ? configured : offered;
		}
		/** THE VARIANT COORDINATE, one law per scope. Stated coordinates
		*  search the matrix the caller handed (its ids are the honest known
		*  list on a miss); unstated coordinates resolve through the scope's
		*  default (declared: first row; offered: the address claim, then
		*  the pool's first row).
		*
		*  @param variants the caller's variant matrix — DECL rows, facts
		*  rows, or the flat-matrix fold.
		*  @param stated the body's `variant` value verbatim: a string —
		*  including the empty string — is stated (the false-admit cure's
		*  loud refusal); null/undefined (and non-strings) are unstated.
		*  @param address the compose address (the family/route key the run
		*  addresses); '' when the seat has none — no claim is made.
		*  @param scope the face the caller resolves for. */
		function resolveVariantRow(variants, stated, address, scope) {
			if (scope === "declared") {
				if (stated === null || stated === void 0) return {
					status: "resolved",
					variant: variants[0]
				};
				const want = typeof stated === "string" ? stated : "";
				const hit = variants.find((v) => v.id === want);
				if (hit === void 0) return {
					status: "missing",
					stated: want,
					known: knownIds(variants)
				};
				return {
					status: "resolved",
					variant: hit
				};
			}
			const want = statedOf(stated);
			if (want !== null) {
				const hit = variants.find((v) => v.id === want || v.route === want);
				if (hit === void 0) return {
					status: "missing",
					stated: want,
					known: knownIds(variants)
				};
				if (hit.hide_from_dropdown === true) return {
					status: "hidden",
					variant: hit
				};
				return {
					status: "resolved",
					variant: hit
				};
			}
			const pool = offeredPool(variants);
			if (pool.length === 0) return {
				status: "pool-empty",
				known: knownIds(variants)
			};
			if (address !== "") {
				const claimed = pool.find((v) => v.route === address || visibleCells(v.cells ?? []).some((c) => c.route !== "" && c.route === address));
				if (claimed !== void 0) return {
					status: "resolved",
					variant: claimed
				};
			}
			return {
				status: "resolved",
				variant: pool[0]
			};
		}
		/** THE QUANT COORDINATE, one law per scope, over the RESOLVED
		*  variant's cells. Stated coordinates match the quant VALUE (never
		*  the flat row id — the axisStampOf vocabulary); unstated ones
		*  claim the address's cell, else the first (visible) cell. A
		*  variant with no cells resolves `cell: null, quant: ''` — the
		*  honest empty, the caller's voice names the sync break when it
		*  must.
		*
		*  @param variant the resolved variant row (its cells are searched).
		*  @param stated the body's `quant` value verbatim: a string —
		*  including '' — is stated; null/undefined and non-strings are
		*  unstated.
		*  @param address the compose address; '' makes no claim.
		*  @param scope the face the caller resolves for. */
		function resolveCellRow(variant, stated, address, scope) {
			const cells = variant?.cells ?? [];
			const searched = scope === "declared" ? cells : visibleCells(cells);
			const want = statedOf(stated);
			if (want !== null) {
				const hit = searched.find((c) => c.quant === want);
				if (hit === void 0) return {
					status: "missing",
					stated: want,
					known: knownQuants(searched)
				};
				return {
					status: "resolved",
					cell: hit,
					quant: want
				};
			}
			const cell = (address !== "" ? searched.find((c) => c.route !== "" && c.route === address) : void 0) ?? searched[0] ?? null;
			return {
				status: "resolved",
				cell,
				quant: cell !== null && typeof cell.quant === "string" ? cell.quant : ""
			};
		}
		/** THE CELL-ARTIFACT COORDINATES (the kroma fetch cure, 2026-11-12):
		*  a missing-weight filename IS the DECL's own identity of the file —
		*  the anchor-at-the-door law names the cell artifact's source_url
		*  basename "the lane file's name". A family plan resolves ONE
		*  coordinate (the stated one, else the family default), so the
		*  acquire door's filename filter matched no plan item for any
		*  NON-default lane's weights and refused them item-not-found — the
		*  refusal's anchor spoke the URL while the door's hands were empty.
		*  This read derives the (variant, quant) whose own cell artifact
		*  carries the filename, so the caller re-plans at the file's own
		*  coordinate. First declared match wins (the matrix walk's law);
		*  the query/fragment strip is the C5 basename law.
		*
		*  @param variants the DECL's variant matrix (any ResolverVariantRow
		*  rows whose cells may carry an `artifact` with a `source_url`).
		*  @param filename the requested weight file's basename, verbatim.
		*  @returns the artifact's coordinates, or null when no declared
		*  cell artifact carries the filename (the caller keeps its
		*  item-not-found refusal — never a guessed coordinate). */
		function cellArtifactCoordinates(variants, filename) {
			const want = filename.trim();
			if (want === "") return null;
			for (const v of variants) for (const c of v.cells ?? []) {
				const artifact = c.artifact;
				const url = typeof artifact?.source_url === "string" ? artifact.source_url : "";
				if (url === "") continue;
				let base = url.slice(url.lastIndexOf("/") + 1);
				const cut = Math.max(base.indexOf("?"), base.indexOf("#"));
				if (cut >= 0) base = base.slice(0, cut);
				if (base !== want) continue;
				return {
					variant: typeof v.id === "string" ? v.id : "",
					quant: typeof c.quant === "string" ? c.quant : ""
				};
			}
			return null;
		}
		/** THE FLAT-MATRIX FOLD (the mirror's P2 face of the one resolver):
		*  the served spec flattens cells into `group: 'Quant'` rows with
		*  `owner` backrefs; the resolver reads the nested matrix. This fold
		*  re-nests the wire rows — Variant/Recipe rows stay (a stated Recipe
		*  id searches like at the door; the POOL still excludes it from
		*  defaults), each row's cells become the Quant rows it OWNS, keyed
		*  by the quant COORDINATE (never the namespaced row id — D2's stamp
		*  plane: the address is the row's, the value is the cell's). Orphan
		*  Quant rows (no owner match) drop — the judge could never reach
		*  them either. The original members ride the spread verbatim.
		*
		*  @param rows the served spec's variants array (or any flat matrix).
		*  @returns the nested matrix: every non-Quant row with its folded
		*  cells attached. */
		function variantMatrixFromFlatRows(rows) {
			return rows.filter((r) => r.group !== "Quant").map((r) => ({
				...r,
				cells: rows.filter((c) => c.group === "Quant" && c.owner === r.id).map((c) => ({
					...c,
					id: typeof c.id === "string" ? c.id : "",
					quant: typeof c.quant === "string" ? c.quant : "",
					route: typeof c.route === "string" ? c.route : "",
					...c.hide_from_dropdown === true ? { hide_from_dropdown: true } : {}
				}))
			}));
		}
		var RELATION_WORDS, quote, UNSTATED_REQUIRED_STEM, TOGETHER_HALF_STEM, EITHER_OR_HALF_STEM, DELIVERABLE_HALF_STEM, LANE_BOUNDS_RANGE_STEM, statedOf, visibleRows, visibleCells, knownIds, knownQuants;
		var init_laneRelations = __esmMin((() => {
			RELATION_WORDS = {
				requires: true,
				conflicts: true,
				together: true,
				either_or: true,
				at_most_one: true,
				required: true
			};
			quote = (fields) => fields.map((f) => "'" + f + "'").join(" + ");
			UNSTATED_REQUIRED_STEM = "this lane requires ";
			TOGETHER_HALF_STEM = " ride together on this lane (state all or none)";
			EITHER_OR_HALF_STEM = " — the stated combination completes none of them";
			DELIVERABLE_HALF_STEM = "state both width and height";
			LANE_BOUNDS_RANGE_STEM = " is outside this lane's range (";
			statedOf = (stated) => typeof stated === "string" ? stated : null;
			visibleRows = (variants) => variants.filter((v) => v.hide_from_dropdown !== true);
			visibleCells = (cells) => cells.filter((c) => c.hide_from_dropdown !== true);
			knownIds = (variants) => variants.map((v) => v.id);
			knownQuants = (cells) => cells.map((c) => typeof c.quant === "string" ? c.quant : "");
		}));
		// ../../web-kit/contracts/lib/familyLane.js
		/** A key is present for the family derivation when it states
		*  something: null/undefined/blank/empty-array are absence. The
		*  presence grammar every family judge shares — the derivation,
		*  the drop math, and the client mirror's refusal clause read the
		*  same seats the same way (a private spelling elsewhere is a
		*  split family waiting to burn).
		*  @param v the stated value
		*  @returns true when the value states something */
		function familyKeyPresent(v) {
			if (v === null || v === void 0) return false;
			if (typeof v === "string") return v.trim() !== "";
			if (Array.isArray(v)) return v.length > 0;
			return true;
		}
		/** Derive the doc's family lane, generic over the declared law data
		*  (the DECL's own law, pinned to the family's derivation module by
		*  the contract wall): lanes in declared order, first match wins —
		*  minCalls against the calls length, guideKeys at the doc level,
		*  callGuideKeys inside each calls row; a lane with no qualifiers is
		*  the fallthrough. No match = the last declared lane.
		*  @param law the family's declared lane law.
		*  @param doc the doc-shaped params (calls/keyframes/ref surface).
		*  @returns the derived lane id ('' only for an empty law — a shape
		*    the declaration judge refuses at boot). */
		function deriveFamilyLane(law, doc) {
			const calls = Array.isArray(doc["calls"]) ? doc["calls"] : [];
			for (const lane of law.lanes) {
				if (lane.minCalls === void 0 && lane.guideKeys === void 0 && lane.callGuideKeys === void 0) return lane.lane;
				if (lane.minCalls !== void 0 && calls.length >= lane.minCalls) return lane.lane;
				if (lane.guideKeys?.some((k) => familyKeyPresent(doc[k]))) return lane.lane;
				if (lane.callGuideKeys?.some((k) => calls.some((c) => familyKeyPresent(c?.[k])))) return lane.lane;
			}
			return law.lanes[law.lanes.length - 1]?.lane ?? "";
		}
		/** THE RESEAT DROP (the one seat's math — h3's reseatFamilyDead
		*  spine, generalized over the declaration): when the MERGED doc's
		*  derived lane refuses keys the law names dead, every dead key the
		*  doc states that the PRIOR row also stated is stale carry the
		*  family flip stranded — it drops before the judges and the store,
		*  so the row that lands is the row the next run composes. THE
		*  CARRY LINE (2026-11-11): a dead key the merged doc holds only
		*  because THIS write states it is authored, stands untouched, and
		*  the write door's family judge refuses it in the run door's own
		*  voice — the drop is never a launderer. A doc whose lane honors
		*  every stated key rides unchanged (dropped: []).
		*  @param law the family's declared lane law.
		*  @param doc the MERGED params view the write door would judge.
		*  @param prior the stored row's params BEFORE the merge.
		*  @returns the cleaned view (a NEW record when keys dropped; the
		*    input reference otherwise) + the dropped key names. */
		function reseatDeadKeys(law, doc, prior) {
			const lane = deriveFamilyLane(law, doc);
			const dead = law.deadKeys[lane];
			if (dead === void 0 || dead.length === 0) return {
				params: doc,
				dropped: []
			};
			const dropped = dead.filter((k) => Object.prototype.hasOwnProperty.call(doc, k) && Object.prototype.hasOwnProperty.call(prior, k)).sort();
			if (dropped.length === 0) return {
				params: doc,
				dropped: []
			};
			const reseated = { ...doc };
			for (const k of dropped) delete reseated[k];
			return {
				params: reseated,
				dropped
			};
		}
		var init_familyLane = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/FlowTypes.js
		var FLOW_ID_RE;
		var init_FlowTypes = __esmMin((() => {
			FLOW_ID_RE = /^[a-z_][a-z0-9_-]*$/;
		}));
		// ../../web-kit/contracts/lib/benchResult.js
		/** benchResult.ts — THE BENCH STAGE RESULT CONTRACT (the operator's
		* law, 2026-09-20: "this can all be validated by contract"). The
		* run observer patches this row onto the bench stage; every
		* consumer (the preview harvest, the drill, the studio adapters)
		* reads through this shape. The contract carries its own runtime
		* validator — `benchResultDefects` — and the WRITER asserts it
		* before patching, the READER normalizes through it, and the WALLS
		* pin it against real served bytes. A fixture can lie; a contract
		* pinned to the live shape cannot.
		*
		* THE ONE-FILE-ONE-KEY LAW: every url appears under EXACTLY ONE
		* artifacts key. A file under two keys renders twice — the doubled
		* rowset disease (the legacy 'video' stamp wrote the stage url —
		* which IS gallery[0] — under a second key, so every image-gen
		* result rendered the same picture as hero AND rest-thumb). The
		* primary `url` field may NAME a file that also lives in the map
		* (it is the primary POINTER, not a second key) — but the map's
		* VALUES are unique, always. */
		/** Validate a result row against the contract. Returns the defect
		* list — EMPTY means the row is lawful. Each defect names the law
		* and the offending keys, in the door's own voice. */
		function benchResultDefects(row) {
			if (typeof row !== "object" || row === null || Array.isArray(row)) return ["result: not an object"];
			const r = row;
			const defects = [];
			if (typeof r.run_id !== "string" || r.run_id === "") defects.push("run_id: missing or empty (every result names its run)");
			if (r.url !== void 0 && (typeof r.url !== "string" || r.url === "")) defects.push("url: present but not a non-empty string");
			if (r.artifacts !== void 0) {
				if (typeof r.artifacts !== "object" || r.artifacts === null || Array.isArray(r.artifacts)) defects.push("artifacts: not an object (the name→url map)");
				else {
					const seen = /* @__PURE__ */ new Map();
					for (const [k, v] of Object.entries(r.artifacts)) {
						if (typeof v !== "string" || v === "") {
							defects.push(`artifacts.${k}: not a non-empty string url`);
							continue;
						}
						const keys = seen.get(v) ?? [];
						keys.push(k);
						seen.set(v, keys);
					}
					for (const [url, keys] of seen) if (keys.length > 1) defects.push("one-file-one-key: " + url + " rides " + keys.length + " keys (" + keys.join(", ") + ") — a file under two keys renders twice");
				}
			}
			if (r.reports !== void 0) {
				if (typeof r.reports !== "object" || r.reports === null || Array.isArray(r.reports)) defects.push("reports: not an object (the name→verdict map)");
				else for (const [k, v] of Object.entries(r.reports)) {
					if (typeof v !== "object" || v === null || Array.isArray(v)) {
						defects.push(`reports.${k}: not an object (kind 'report' entry)`);
						continue;
					}
					const rep = v;
					if (rep["kind"] !== "report") defects.push(`reports.${k}: kind is not 'report' (the only entry kind)`);
					if (rep["status"] !== "pass" && rep["status"] !== "fail" && rep["status"] !== "warn") defects.push(`reports.${k}: status is not pass|fail|warn`);
					if (rep["title"] !== void 0 && (typeof rep["title"] !== "string" || rep["title"] === "")) defects.push(`reports.${k}.title: present but not a non-empty string`);
					if (rep["chips"] !== void 0) {
						if (!Array.isArray(rep["chips"])) defects.push(`reports.${k}.chips: not an array`);
						else rep["chips"].forEach((c, i) => {
							if (typeof c !== "string" || c === "") defects.push(`reports.${k}.chips[${String(i)}]: not a non-empty string`);
						});
					}
					if (rep["rows"] !== void 0) {
						if (typeof rep["rows"] !== "object" || rep["rows"] === null || Array.isArray(rep["rows"])) defects.push(`reports.${k}.rows: not an object (the key-value body)`);
						else for (const [rk, rv] of Object.entries(rep["rows"])) if (typeof rv !== "string" && typeof rv !== "number" && typeof rv !== "boolean") defects.push(`reports.${k}.rows.${rk}: not a string|number|boolean`);
					}
				}
			}
			if (r.assetUrls !== void 0) {
				if (!Array.isArray(r.assetUrls)) defects.push("assetUrls: not an array");
				else r.assetUrls.forEach((u, i) => {
					if (typeof u !== "string" || u === "") defects.push(`assetUrls[${String(i)}]: not a non-empty string url`);
				});
			}
			if (r.error !== void 0 && typeof r.error !== "string") defects.push("error: present but not a string");
			return defects;
		}
		/** THE DOWNLOAD FILENAME (the boundary audit's C5, promoted to the
		*  contract by A-M10): a source URL names a file by its PATHNAME's
		*  last segment, percent-decoded — never the query, never the
		*  fragment, never "". `split("/").pop()` kept both, so the manager
		*  downloaded under a clean name while the row inspected one with
		*  "f.safetensors?download=1" glued on, and the post-download check
		*  reported model-not-landed for a model that WAS on disk. A URL
		*  ending in "/" names no file: the result is "" and the caller's
		*  destination check refuses it by name. One derivation, contract-
		*  owned, so the wall can DRIVE it (a source-substring pin passed on
		*  dead code).
		*
		*  THE INPUT IS ABSOLUTE, ALWAYS: the sole caller hands it a cell
		*  artifact's `source_url`, which the DECL contract pins to
		*  `/^https?:\/\//` (models/families/contract.ts, CellArtifact), so
		*  `new URL()` never throws here and a relative spelling cannot
		*  reach this function (the re-audit, 2026-10-16). */
		function artifactFileName(sourceUrl) {
			const pathname = new URL(sourceUrl).pathname;
			if (pathname.endsWith("/")) return "";
			const last = pathname.split("/").filter((s) => s !== "").pop();
			try {
				return decodeURIComponent(last);
			} catch {
				return last;
			}
		}
		var init_benchResult = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/card.js
		var init_card = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/character.js
		var init_character = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/loraTypes.js
		var init_loraTypes = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/loraExtensions.js
		var LORA_EXTENSIONS, LORA_ACCEPT, LORA_EXTENSION_SUFFIX_RE;
		var init_loraExtensions = __esmMin((() => {
			LORA_EXTENSIONS = [
				".safetensors",
				".ckpt",
				".pt",
				".bin",
				".gguf"
			];
			LORA_ACCEPT = LORA_EXTENSIONS.join(",");
			LORA_EXTENSION_SUFFIX_RE = new RegExp("\\.(?:" + LORA_EXTENSIONS.map((e) => e.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$");
		}));
		// ../../web-kit/contracts/lib/mediaTypes.js
		var init_mediaTypes = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/modifierFaces.js
		var init_modifierFaces = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/modifierSubcards.js
		/** Stable drag id. Both entry kinds key by `id` (the lora entry's id IS
		* the adapter catalog id). `?? name` tolerates pre-2026-09-06 drafts so
		* old cards load; the next save rewrites them as id-keyed rows. */
		function subcardId(kind, entry) {
			return kind === "controlnet" ? entry.id ?? "" : `lora-${entry.id ?? entry.name ?? ""}`;
		}
		/** Normalize a wire lora row: id wins, the fossil `name` key migrates.
		* An empty id passes through — compose refuses it loudly; the tile still
		* renders so the operator can see and delete the broken entry. */
		function loraIdOf(entry) {
			return String(entry.id ?? entry.name ?? "").trim();
		}
		/** A fossil `{name, strength}` row (pre-2026-09-06 wire) becomes an
		* id-keyed row — ONE shape leaves every boundary (modal draft, bag
		* commit, run body). The fossil key is dropped, never re-emitted.
		* A row missing `strength` (never emitted by the pre-flip UI, but a
		* hand-edited draft may carry one) takes 1.0 — the same house default
		* the catalog row seeds at compose. A finite `steps` rides verbatim —
		* the step-claiming distinction (service.ts, 007 L2) honors a row
		* that declares it; every other value drops to the catalog default. */
		function normalizeLoraEntry(entry) {
			const steps = typeof entry.steps === "number" && Number.isFinite(entry.steps) ? entry.steps : void 0;
			return {
				id: loraIdOf(entry),
				strength: typeof entry.strength === "number" ? entry.strength : 1,
				...steps !== void 0 ? { steps } : {}
			};
		}
		/** Derive the subcard view from the param bag — a pure projection. */
		function subcardsFromParams(params) {
			const loras = params.loras ?? [];
			const cns = params.controlnets ?? [];
			return [...loras.map((l) => {
				const lid = loraIdOf(l);
				return {
					id: `lora-${lid}`,
					kind: "lora",
					label: loraLabel(lid),
					name: lid,
					enabled: true,
					strength: typeof l.strength === "number" ? l.strength : 1,
					strengthSet: typeof l.strength === "number"
				};
			}), ...cns.map((c) => ({
				id: subcardId("controlnet", c),
				kind: "controlnet",
				label: c.type,
				enabled: c.enabled,
				strength: c.strength,
				type: c.type,
				model: c.model,
				preprocessor: c.preprocessor,
				image_b64: c.image_b64,
				start_percent: c.start_percent,
				end_percent: c.end_percent
			}))];
		}
		/** Human label for a LoRA entry (file base name, extension stripped). */
		function loraLabel(name) {
			return name.split("/").pop().replace(LORA_EXTENSION_SUFFIX_RE, "");
		}
		/** Total subcard count on a card — the collapsed-tile "+N" hint. */
		function subcardCount(params) {
			const loras = params.loras ?? [];
			const cns = params.controlnets ?? [];
			return loras.length + cns.length;
		}
		/** Pure array move — the ONLY way order changes (dragEnd → this). */
		function moveItem(arr, from, to) {
			if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return arr;
			const next = [...arr];
			const [moved] = next.splice(from, 1);
			next.splice(to, 0, moved);
			return next;
		}
		/**
		* Resolve which declared kind a draggable subcard id belongs to. Walks each
		* LIST-kind's wire array (scalar kinds aren't draggable — no reorder
		* semantics on a single value). Returns the kind spec or null when the id
		* isn't a known subcard (e.g. a stale drag handle). Generic over arbitrary
		* kinds — the param_key comes from the spec, not a hardcoded kind→key map.
		*/
		function kindForId(params, id, kinds) {
			for (const kind of kinds) {
				if (kind.cardinality === "scalar") continue;
				if ((params[kind.param_key] ?? []).some((e) => subcardId(kind.kind, e) === id)) return kind;
			}
			return null;
		}
		/**
		* Apply a drag drop to the param bag. Cross-kind drops are no-ops (each kind
		* has its own wire array at ``params[kind.param_key]``; a LoRA cannot swap
		* places with a ControlNet, nor with a clip_skip). Returns the same params
		* object when nothing moved (stable identity → no re-render).
		*
		* The ``kinds`` list is the declared modifier vocabulary (from
		* modifiersFeatureOf) — the param_key lookup is data-driven, not a hardcoded
		* ``kind === "lora" ? "loras" : "controlnets"`` ternary. A novel kind's drag
		* works the day it's declared, with zero code change here.
		*/
		function applySubcardDrop(params, activeId, overId, kinds) {
			const spec = kindForId(params, activeId, kinds);
			if (!spec) return params;
			if (kindForId(params, overId, kinds)?.kind !== spec.kind) return params;
			const arr = params[spec.param_key];
			const next = moveItem(arr, arr.findIndex((e) => subcardId(spec.kind, e) === activeId), arr.findIndex((e) => subcardId(spec.kind, e) === overId));
			return next === arr ? params : {
				...params,
				[spec.param_key]: next
			};
		}
		function newCnId() {
			_cnIdCounter += 1;
			return `cn-${Date.now().toString(36)}-${_cnIdCounter}`;
		}
		/**
		* New ControlNet entry from a schema entry — honors the catalog's declared
		* defaults (model, preprocessor, default_strength) with ControlNetApplyAdvanced
		* defaults for the step range. Returns null when the stack is full (max_stack).
		* Takes the KIND SPEC (the one contract entry) — no parallel feature shape.
		*/
		function newControlnetEntry(entries, type, cnKind) {
			const maxStack = cnKind?.max_stack ?? 3;
			if (entries.length >= maxStack) return null;
			const schema = cnEntriesOf(cnKind).find((e) => e.type === type) ?? NO_CN_SCHEMA;
			const declaredDefault = (cnKind?.fields.find((f) => f.name === "strength"))?.default;
			const defaultStrength = typeof declaredDefault === "number" ? declaredDefault : .8;
			return {
				id: newCnId(),
				type,
				model: schema.model,
				preprocessor: schema.preprocessor,
				image_b64: "",
				strength: schema.default_strength ?? defaultStrength,
				start_percent: 0,
				end_percent: 1,
				enabled: true,
				source: "user"
			};
		}
		/** New LoRA entry from an adapter name — default strength 1.0 (the
		* LoRA stack's own default when the spec omits it). */
		function newLoraEntry(id, strength = 1) {
			return {
				id,
				strength
			};
		}
		/**
		* New generic entry for a NOVEL modifier kind (not lora / controlnet — those
		* keep their bespoke templates above). Renders from ``kind.fields``: the
		* selected option's ``defaults`` win over field-level ``default`` over the
		* raw type zero (0 / "" / false). Returns null when the list is full
		* (``max_stack``, cardinality=list only). Scalar kinds return a single dict
		* at ``params[kind.param_key]`` — no id, no stack check.
		*
		* This is the proof the user demanded: a YAML block declaring a new kind
		* (clip_skip, sampler_override, …) gets a working create-template with ZERO
		* code beyond the catalog edit + the one ``@register`` applier. The generic
		* grid row + generic modal editor render from the same ``kind.fields``.
		*/
		function newGenericEntry(kind, stackLength, optionValue) {
			if (kind.cardinality === "list") {
				if (stackLength >= (kind.max_stack ?? 5)) return null;
			}
			const option = kind.options?.find((o) => o.value === optionValue);
			const entry = {};
			for (const field of kind.fields) {
				const fromOption = option?.defaults?.[field.name];
				if (fromOption !== void 0) entry[field.name] = fromOption;
				else if (field.default !== void 0 && field.default !== null) entry[field.name] = field.default;
				else entry[field.name] = defaultForType(field.type);
			}
			if (kind.cardinality === "list") entry.id = newCnId();
			if (optionValue !== void 0 && !("value" in entry)) entry.value = optionValue;
			return entry;
		}
		/** The type-correct zero for a modifier field with no declared default.
		* The return union names the zeros every member yields; a 7th field
		* kind fails loud at compile through assertNever instead of returning
		* undefined through an `unknown` mask. */
		function defaultForType(type) {
			switch (type) {
				case "integer":
				case "float": return 0;
				case "boolean": return false;
				case "select": return "";
				case "image": return "";
				case "string": return "";
				default: return assertNever(type, "modifierSubcards.defaultForType");
			}
		}
		/** The lora kind's options as the legacy adapter list — the LoRA dropdown. */
		function loraAdaptersOf(kind) {
			if (!kind) return [];
			return (kind.options ?? []).map((o) => ({
				name: o.value,
				filename: o.model ?? o.value,
				label: o.label,
				category: o.metadata?.category ?? "LoRA",
				default_strength: o.defaults?.strength ?? 1,
				prompt_hint: o.metadata?.prompt_hint ?? null,
				installed: o.installed ?? true
			}));
		}
		/** The controlnet kind's options as the legacy schema-entry list — the CN dropdown. */
		function cnEntriesOf(kind) {
			if (!kind) return [];
			const strengthField = kind.fields.find((f) => f.name === "strength");
			return (kind.options ?? []).map((o) => ({
				type: o.value,
				label: o.label,
				tooltip: o.tooltip ?? void 0,
				model: o.model ?? void 0,
				default_strength: o.defaults?.strength ?? strengthField?.default ?? .8,
				preprocessor: o.metadata?.preprocessor ?? void 0,
				installed: o.installed ?? void 0
			}));
		}
		/** LoRA strength bounds — from the kind's strength field (one source). */
		function loraStrengthBoundsOf(kind) {
			const strengthField = kind?.fields.find((f) => f.name === "strength");
			return {
				min: strengthField?.min ?? -2,
				max: strengthField?.max ?? 5,
				step: strengthField?.step ?? .05
			};
		}
		function modifiersFeatureOf(formSpec) {
			const raw = formSpec?.features?.modifiers;
			return Array.isArray(raw) ? raw : [];
		}
		/** The family declares at least one modifier kind. The grid renders iff true. */
		function hasModifierCapability(formSpec) {
			return modifiersFeatureOf(formSpec).length > 0;
		}
		/** Find a kind's spec by its discriminator — convenience for the grid/modal. */
		function kindSpecOf(formSpec, kind) {
			return modifiersFeatureOf(formSpec).find((k) => k.kind === kind) ?? null;
		}
		var NO_CN_SCHEMA, _cnIdCounter;
		var init_modifierSubcards = __esmMin((() => {
			init_lib$2();
			init_loraExtensions();
			NO_CN_SCHEMA = {
				type: "",
				label: ""
			};
			_cnIdCounter = 0;
		}));
		// ../../web-kit/contracts/lib/objectUrlCache.js
		/** True iff `s` is a base64 data URL (large enough that streaming
		*  matters — the timeline package gates its blob handling on this).
		*  The object-URL cache this module once carried was deleted with the
		*  2026-10-21 dead-exports census: no production consumer converted
		*  through it — only the module's own spec. */
		function isDataUrl(s) {
			return typeof s === "string" && s.startsWith("data:") && s.length > 128;
		}
		var init_objectUrlCache = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/rootsManifest.js
		/** §23 THE CROSS-ROOTS MANIFEST (2026-09-23): every run-resolving
		*  door (status/view/ledger/list — and, since the operator's law
		*  of the same night ("the agent maker and the user share
		*  EVERYTHING, THAT IS THE WHOLE POINT"), the ENGINE'S chained-
		*  input resolver too) searches the manifest IN ORDER — own root
		*  first (the fast path; own writes win), then the extras in
		*  their declared order. Extras are a CONFIG field (the J12
		*  conversion, 2026-10-19: the retired MELITE_STATE_ROOTS env
		*  seam was the only colon-spelling reader — roots are named in
		*  the queue/estate/engine config, never read from the process
		*  env). Dedup keeps the first occurrence (own root always
		*  leads). Pure for the walls.
		*
		*  HOSTED IN CONTRACTS (the one package every plane sees): the
		*  estate queue reads it for its run doors, the ComfyUI engine
		*  reads it when staging a chained input — the maker lane's runs
		*  resolve on the user's lane and back. One law, one spelling. */
		function rootsManifest(ownRoot, extras = []) {
			return [.../* @__PURE__ */ new Set([ownRoot, ...extras.filter((r) => r !== "")])];
		}
		/** The miss voice names every searched tree (the NAME-THE-ROOT
		*  law, extended across the manifest — a two-roots box stays
		*  debuggable on a miss, never a bare unknown). */
		function searchedVoice(roots) {
			return "(searched " + roots.join(", ") + ")";
		}
		/**
		* THE CROSS-ROOT ORDER, ONCE (the MCP/media audit's H4).
		*
		* Two readers resolve a run id across the manifest's roots and each
		* built its own list: the media list (own root first) and the gallery
		* artifact route (its own flow tree, then the manifest roots). With
		* a run id present in two trees they could disagree about which
		* bytes answer — the list serving one file while the artifact route
		* serves another for the SAME run id.
		*
		* This is the order both readers take: the caller's own tree first
		* (its own writes win), then the manifest roots in their declared
		* order, de-duplicated. `ownTree` is the caller's own CONFIGURED
		* tree and is a string at every seat — the gallery answers
		* `config.flowDir ?? DEFAULT_FLOW_DIR` — so the parameter declares no
		* null (the re-audit, 2026-10-16).
		*/
		function crossRootOrder(ownTree, roots) {
			const out = [];
			for (const tree of [ownTree, ...roots]) {
				if (tree === "") continue;
				if (!out.includes(tree)) out.push(tree);
			}
			return out;
		}
		var init_rootsManifest = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/stagePreview.js
		var init_stagePreview = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/stageView.js
		function recordOf(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
		}
		function nonEmptyString(value) {
			return typeof value === "string" && value !== "" ? value : "";
		}
		function stringsOf(value) {
			return Array.isArray(value) ? value.filter((entry) => typeof entry === "string" && entry !== "") : [];
		}
		/** THE STATUS FOLD — the one owner of "what does this raw status word
		*  mean" (2026-10-13, the card-UI duplication audit: five seats folded
		*  the same words privately and disagreed — 'cached' rendered as `done`
		*  in one and a failure-looking `stopped` in another, and a stage the
		*  estate settles as 'completed' matched no branch at all in one of
		*  them). Every seat asks THIS. */
		function statusOf(value) {
			switch (value.toLowerCase()) {
				case "done":
				case "completed":
				case "succeeded":
				case "success": return "done";
				case "failed":
				case "error": return "error";
				case "stopped":
				case "interrupted":
				case "unknown": return "stopped";
				case "stopping": return "running";
				case "running":
				case "live": return "running";
				case "pending":
				case "queued":
				case "ready": return "queued";
				case "stale": return "stale";
				case "cached": return "cached";
				case "skipped": return "skipped";
				case "reused": return "reused";
				case "": return "pending";
				default: {
					const known = [...RUN_STATUS_WORDS].join(", ");
					throw new Error(`statusOf: unknown run-status word ${JSON.stringify(value)} — the vocabulary is RUN_STATUS_WORDS (${known}); add the word to the fold and the set together, never fold garbage to 'pending'`);
				}
			}
		}
		/** THE TERMINAL JUDGEMENT — the other half of the same question ("is
		*  this run finished?"), which five seats also spelled privately with
		*  DISAGREEMENT: one set treated `unknown` as terminal and `error` as
		*  live, the other the reverse, so a run in either word never stopped
		*  a poller on one plane. The estate's own vocabulary is the node
		*  truth (`RunStatus = queued|running|completed|failed|stopped|
		*  stopping`, estate-queue/src/runsTypes.ts); `error` and `unknown`
		*  additionally ride the wire (melite-run-wire documents `error` as
		*  the run record's own failure stamp; runStatusContract lists
		*  `unknown` as a schema value), so both belong on the terminal side
		*  here. */
		function isTerminalStatus(value) {
			return TERMINAL_RUN_STATUSES.has(value.toLowerCase());
		}
		function isLiveRunStatus(value) {
			return !isTerminalStatus(value) && LIVE_RUN_STATUSES.has(value.toLowerCase());
		}
		/** THE VIEW-SIDE READ (the shared seam, 2026-10-12): a projection
		*  answers "what should this row show", and a word outside the
		*  vocabulary has no answer to show — it is the no-information home,
		*  not a crash. `statusOf` above stays the strict classifier (it
		*  refuses, because a caller asking it for a classification deserves
		*  the truth); every view seat reads through THIS so the membership
		*  law lives once instead of per seat. Absence ('') folds the same
		*  way, which is why it needs no case of its own downstream. */
		function statusOrPendingOf(value) {
			return RUN_STATUS_WORDS.has(value.toLowerCase()) ? statusOf(value) : "pending";
		}
		function galleryOf(value) {
			if (!Array.isArray(value)) return void 0;
			const gallery = value.flatMap((entry) => {
				const row = recordOf(entry);
				const name = nonEmptyString(row["name"]);
				const url = nonEmptyString(row["url"]);
				return name !== "" && url !== "" ? [{
					name,
					url
				}] : [];
			});
			return gallery.length > 0 ? gallery : void 0;
		}
		function previewsOf(value) {
			if (!Array.isArray(value)) return void 0;
			const previews = value.flatMap((entry) => {
				const row = recordOf(entry);
				const label = nonEmptyString(row["label"]);
				const artifact = nonEmptyString(row["artifact"]);
				const url = row["url"] === null || typeof row["url"] === "string" ? row["url"] : null;
				return label !== "" && artifact !== "" ? [{
					label,
					url,
					artifact
				}] : [];
			});
			return previews.length > 0 ? previews : void 0;
		}
		function cardResultFromRecord(value) {
			const result = recordOf(value);
			const artifacts = {};
			for (const [name, url] of Object.entries(recordOf(result["artifacts"]))) {
				const clean = nonEmptyString(url);
				if (clean !== "") artifacts[name] = clean;
			}
			const assetUrls = stringsOf(result["assetUrls"]);
			const metadata = recordOf(result["metadata"]);
			const heroUrl = nonEmptyString(result["url"]);
			if (heroUrl === "" && Object.keys(artifacts).length === 0 && assetUrls.length === 0) return null;
			return {
				artifacts,
				assetUrls,
				metadata,
				...heroUrl === "" ? {} : { url: heroUrl },
				...typeof result["durationSec"] === "number" ? { durationSec: result["durationSec"] } : {},
				...galleryOf(result["gallery"]) === void 0 ? {} : { gallery: galleryOf(result["gallery"]) },
				...previewsOf(result["motionPreviews"]) === void 0 ? {} : { motionPreviews: previewsOf(result["motionPreviews"]) }
			};
		}
		function inputBindingsOf(value) {
			const bindings = [];
			for (const [slot, raw] of Object.entries(recordOf(value))) {
				const ref = recordOf(raw);
				const stage = nonEmptyString(ref["stage"]);
				if (stage !== "") {
					const output = nonEmptyString(ref["output"]);
					bindings.push({
						slot,
						source: output === "" ? { stage } : {
							stage,
							output
						}
					});
				} else if (typeof ref["initial"] === "string") bindings.push({
					slot,
					source: { initial: true }
				});
			}
			return bindings;
		}
		function projectStageView(owner, options = {}) {
			const row = owner.row;
			const resolved = recordOf(row["resolved"]);
			const rowParams = recordOf(row["params"]);
			const params = owner.effective?.params ?? rowParams;
			const card = nonEmptyString(row["card"]) || owner.cardName;
			const kind = options.kind ?? (card || "stage");
			const service = options.service ?? (nonEmptyString(row["service"]) || kind);
			const model = nonEmptyString(owner.effective?.model) || nonEmptyString(resolved["model"]) || nonEmptyString(row["model"]) || nonEmptyString(params["model"]) || service;
			const inputSlots = (owner.effective?.inputSlots ?? []).filter((slot) => typeof slot === "string" && slot !== "");
			const inputBindings = inputBindingsOf(row["inputs"]);
			const inputs = inputBindings.flatMap((binding) => "stage" in binding.source ? [binding.source.stage] : []);
			const inputOutputs = inputBindings.map((binding) => "stage" in binding.source ? binding.source.output ?? null : null);
			const priorStageIds = owner.priorStageIds ?? owner.upstream.map((stage) => stage.id);
			const inputIndices = inputs.map((id) => priorStageIds.indexOf(id));
			const result = cardResultFromRecord(row["result"]);
			const harvested = options.result === void 0 ? result : options.result(row, result);
			const resultRecord = recordOf(row["result"]);
			const metadata = recordOf(harvested?.metadata);
			const error = nonEmptyString(row["error"]) || nonEmptyString(resultRecord["error"]) || nonEmptyString(metadata["error"]);
			const runId = owner.runId || nonEmptyString(row["runId"]) || nonEmptyString(resultRecord["runId"]) || nonEmptyString(resultRecord["run_id"]) || nonEmptyString(metadata["runId"]) || null;
			const tags = Array.isArray(row["tags"]) ? row["tags"].filter((tag) => tag === "ai_generated") : void 0;
			return {
				id: owner.stageId,
				title: nonEmptyString(row["title"]) || card || owner.stageId,
				kind,
				service,
				model,
				...options.genre === void 0 ? {} : { genre: options.genre },
				...tags === void 0 ? {} : { tags },
				params,
				...inputSlots.length === 0 ? {} : { inputSlots },
				...inputBindings.length === 0 ? {} : { inputBindings },
				inputs,
				...inputOutputs.length === 0 ? {} : { inputOutputs },
				inputIndices,
				result: harvested,
				...Array.isArray(row["history"]) ? { history: row["history"] } : {},
				status: statusOrPendingOf(owner.runStatus),
				...error === "" ? {} : { error },
				runId,
				...typeof row["saveToAssets"] === "boolean" ? { saveToAssets: row["saveToAssets"] } : {}
			};
		}
		function projectUpstreamStages(owner, options = {}) {
			return owner.upstream.map((upstream) => ({
				id: upstream.id,
				title: upstream.title,
				kind: options.kind ?? "image",
				service: options.service ?? "",
				genre: options.genre ?? "image",
				params: {},
				inputs: [],
				inputIndices: [],
				result: {
					artifacts: upstream.title === "" ? {} : { [upstream.title]: upstream.url },
					assetUrls: upstream.url === "" ? [] : [upstream.url],
					metadata: {}
				},
				status: "done"
			}));
		}
		var TERMINAL_RUN_STATUSES, LIVE_RUN_STATUSES, RUN_STATUS_WORDS;
		var init_stageView = __esmMin((() => {
			TERMINAL_RUN_STATUSES = /* @__PURE__ */ new Set([
				"completed",
				"failed",
				"stopped",
				"error",
				"unknown",
				"interrupted",
				"succeeded",
				"success"
			]);
			LIVE_RUN_STATUSES = /* @__PURE__ */ new Set([
				"running",
				"live",
				"stopping",
				"queued",
				"pending"
			]);
			RUN_STATUS_WORDS = /* @__PURE__ */ new Set([
				"done",
				"completed",
				"succeeded",
				"success",
				"failed",
				"error",
				"stopped",
				"interrupted",
				"unknown",
				"stopping",
				"running",
				"live",
				"pending",
				"queued",
				"ready",
				"stale",
				"cached",
				"skipped",
				"reused"
			]);
		}));
		// ../../web-kit/contracts/lib/studio.js
		var init_studio = __esmMin((() => {}));
		// ../../web-kit/contracts/lib/timelineTypes.js
		/** Coerce an unknown persisted/imported status into the SegmentStatus
		* union. Anything outside it (e.g. pre-refactor persisted "error") is
		* normalized to 'empty' — an out-of-union status silently breaks the
		* failed-state UI (the NLE clip check tests status === 'failed'). */
		function normalizeSegmentStatus(raw) {
			return typeof raw === "string" && SEGMENT_STATUSES.includes(raw) ? raw : "empty";
		}
		var SEGMENT_STATUSES, FLF_MODES, TRACK_COLORS, DEFAULT_SEGMENT_PARAMS, DEFAULT_LIPSYNC_FIELDS, EDITOR_ONLY_SEGMENT_KEYS;
		var init_timelineTypes = __esmMin((() => {
			SEGMENT_STATUSES = [
				"empty",
				"pending",
				"generating",
				"ready",
				"failed"
			];
			FLF_MODES = [{
				id: "off",
				label: "First frame only (standard I2V)"
			}, {
				id: "on",
				label: "First + Last frame (FLF2V)"
			}];
			TRACK_COLORS = [
				"#4ade80",
				"#facc15",
				"#fb923c",
				"#60a5fa",
				"#f472b6",
				"#a78bfa",
				"#34d399",
				"#fbbf24",
				"#f87171",
				"#38bdf8"
			];
			DEFAULT_SEGMENT_PARAMS = {
				seed: 42,
				width: 640,
				height: 480,
				frames: 33,
				fps: 16,
				resizeMethod: "crop",
				samplingSteps: 10,
				guideScale: 5,
				model: "h3",
				profile: "fast",
				motionAmplitude: 1,
				flfMode: false,
				teacacheEnabled: false,
				teacacheThreshold: .01,
				progressiveEnabled: false,
				progressiveLevels: 2,
				progressiveDelta: .15,
				progressiveMode: "dct",
				relayEpsilon: .01,
				guideStrength: 1,
				guideCrf: 0,
				scaleBy: 1,
				upscaleMethod: "bicubic",
				useTiledEncode: false,
				tileSize: 256,
				tileOverlap: 64,
				imageAttentionStrength: 1,
				loras: [],
				motionVideoB64: null,
				motionStrength: .7,
				motionTrimStart: 0,
				motionTrimEnd: 0,
				motionOffset: 0,
				resampleMode: "nearest",
				retakePrompt: "",
				retakeStartFrame: 0,
				retakeEndFrame: -1
			};
			DEFAULT_LIPSYNC_FIELDS = {
				lipSyncedVideoUrl: null,
				lipSyncPreferOriginal: false
			};
			EDITOR_ONLY_SEGMENT_KEYS = /* @__PURE__ */ new Set([
				"frames",
				"fps",
				"resizeMethod",
				"motionVideoB64",
				"motionStrength",
				"motionTrimStart",
				"motionTrimEnd",
				"motionOffset",
				"resampleMode",
				"scaleBy",
				"upscaleMethod",
				"useTiledEncode",
				"tileSize",
				"tileOverlap",
				"imageAttentionStrength",
				"flfMode",
				"profile",
				"guideStrength",
				"guideCrf",
				"relayEpsilon",
				"teacacheEnabled",
				"teacacheThreshold",
				"progressiveEnabled",
				"progressiveLevels",
				"progressiveDelta",
				"progressiveMode",
				"retakePrompt",
				"retakeStartFrame",
				"retakeEndFrame",
				"loras",
				"model",
				"samplingSteps",
				"guideScale",
				"motionAmplitude"
			]);
		}));
		// ../../web-kit/contracts/lib/vocab.js
		/** Is the value a valid Authorship? Gate untrusted JSON (a past run's
		* metadata, a drag payload) before rendering. */
		function isAuthorship(v) {
			return typeof v === "string" && AUTHORSHIP_VALUES.includes(v);
		}
		var Authorship, AUTHORSHIP_VALUES;
		var init_vocab = __esmMin((() => {
			Authorship = {
				agent: "agent",
				user: "user",
				imported: "imported"
			};
			AUTHORSHIP_VALUES = Object.values(Authorship);
		}));
		// ../../web-kit/contracts/lib/benchStage.js
		/** The run-media prefix a path addresses, or null when it addresses
		*  none (the caller leaves such a value verbatim — this is a rewrite,
		*  never a filter). */
		function runMediaPrefixOf(value) {
			if (value === "/melite-media/runs" || value.startsWith("/melite-media/runs/")) return RUN_MEDIA_PREFIX;
			if (value === "/v1/assets/runs" || value.startsWith("/v1/assets/runs/")) return LEGACY_RUN_MEDIA_PREFIX;
			return null;
		}
		/** THE ONE SPELLING: a run-media path in any spelling becomes the
		*  live one. Everything else — a local file, an https URL, a $spell,
		*  a run-relative name — rides verbatim. */
		function canonicalRunMediaUrl(value) {
			const prefix = runMediaPrefixOf(value);
			if (prefix === null || prefix === "/melite-media/runs") return value;
			return RUN_MEDIA_PREFIX + value.slice(prefix.length);
		}
		/** THE HOST-PATH MIRROR (the agent-slot preview burn, 2026-11-12: the
		*  operator put an image into a card's image input slot and the square
		*  painted the browser's broken-image glyph): melite_view hands an
		*  agent BOTH lanes — `url` (the browser's /melite-media/runs/… URL)
		*  and `host` (the same artifact's path under the estate's output
		*  tree on the host). An agent that patches the HOST spelling into a
		*  slot holds a real, run-stageable value (resolveArtifactFile accepts
		*  absolute paths inside the output root) that no <img> can fetch —
		*  isImageUrl passes any root-relative path with an image tail, so the
		*  glyph burned. The run dir's OWN name (the run-id grammar) is the
		*  one coordinate both lanes share: a host path carrying a run-id
		*  segment names the same bytes the media route serves, so the display
		*  rewrites it to that URL. DISPLAY ONLY — the param keeps the host
		*  path verbatim (the currency law); a path that addresses no run
		*  media, an already-serving media URL (both spellings —
		*  canonicalRunMediaUrl owns those), and every scheme-ful or
		*  protocol-relative value ride untouched (null). */
		function runHostMediaUrl(value) {
			if (!value.startsWith("/") || value.startsWith("//")) return null;
			if (runMediaPrefixOf(value) !== null) return null;
			const segs = value.split("/");
			for (let i = 0; i < segs.length - 1; i++) {
				if (!RUN_ID_RE.test(segs[i])) continue;
				return RUN_MEDIA_PREFIX + "/" + segs.slice(i).map(encodeURIComponent).join("/");
			}
			return null;
		}
		/** Rewrite every legacy run-media path inside a value (deep,
		*  value-preserving, total). */
		function healRunMediaPaths(value) {
			if (typeof value === "string") return canonicalRunMediaUrl(value);
			if (Array.isArray(value)) return value.map((x) => healRunMediaPaths(x));
			if (value !== null && typeof value === "object") {
				const out = {};
				for (const [k, v] of Object.entries(value)) out[k] = healRunMediaPaths(v);
				return out;
			}
			return value;
		}
		/** Strip a list of keys off a row (in place — the arm owns the row). */
		function stripKeys(row, keys) {
			for (const k of keys) delete row[k];
		}
		/** The engine a BENCH stage row declares — DERIVED when it does
		*  not say, because the bench IS the card bench: every row in it
		*  composes a card on the card plane, and a row that names another
		*  engine says so out loud (the blender/mcp rows the bench carries
		*  for previews). The run door's stricter rule — an mcp/flow stage
		*  must NAME its engine — belongs to the flow document, which is a
		*  different shape with its own gate; a bench row is not that.
		*
		*  This is the derivation that used to be written out by hand in
		*  three writers (the bench normalizer, the add-card door, the run
		*  door), which is how a GUI row and an agent row became different
		*  documents. */
		function stageEngineOf(row) {
			const own = row["engine"];
			if (typeof own === "string" && own !== "") return own;
			return CARD_PLANE_ENGINE;
		}
		/** The one normalization every writer runs. Idempotent
		*  (normalize(normalize(x)) === normalize(x)) and total (never
		*  throws): a row in, a stage row out, with every derived field
		*  derived, every run-memory field stripped, every run-media path
		*  healed, and the era's self-naming model removed.
		*
		*  `index` is the row's position — the id fallback names it, so an
		*  unaddressable row becomes addressable rather than vanishing.
		*  Run memory is NOT stripped here: that is the birth/restore arms'
		*  law (BIRTH_STRIP_KEYS), and the contract names the keys rather
		*  than guessing which arm is running.
		*/
		function normalizeBenchStage(row, index) {
			const out = row !== null && typeof row === "object" && !Array.isArray(row) ? { ...row } : {};
			if (typeof out["id"] !== "string") out["id"] = typeof index === "number" ? "s_" + String(index) : index;
			out["engine"] = stageEngineOf(out);
			const ins = out["inputs"];
			out["inputs"] = ins !== null && typeof ins === "object" && !Array.isArray(ins) ? healRunMediaPaths({ ...ins }) : {};
			const params = out["params"];
			const healed = healRunMediaPaths(params !== null && typeof params === "object" && !Array.isArray(params) ? params : {});
			const rowCard = out["card"];
			stripSelfNamedModel(rowCard, healed);
			out["params"] = healed;
			const outputs = out["outputs"];
			out["outputs"] = outputs !== null && typeof outputs === "object" && !Array.isArray(outputs) ? { ...outputs } : typeof rowCard === "string" && rowCard !== "" ? {} : { default: "image" };
			return out;
		}
		/** Normalize a bench's whole stage list — the writers' array arm.
		*  Group rows (a row with `children`) ride as they are beyond the
		*  derived fields: they carry no engine or params of their own. */
		function normalizeBenchStages(stages) {
			if (!Array.isArray(stages)) return [];
			const out = [];
			for (const [i, row] of stages.entries()) {
				const normalized = normalizeBenchStage(row, i);
				const children = normalized["children"];
				if (Array.isArray(children)) {
					delete normalized["engine"];
					const healedParams = normalized["params"];
					if (Object.keys(healedParams).length === 0) delete normalized["params"];
				}
				out.push(normalized);
			}
			return out;
		}
		/**
		* THE LIVE-ROWS FILTER (GAPS-9, the archived-compile burn: an
		* archived stale draft's params blocked every future bench-wide
		* compile). F11 rests archived rows on the RUN faces — the COMPILE
		* faces rest them too. projectStages strips the archived FLAG (it
		* is not a wire key) but keeps the ROW, so a spent row's stale
		* params judged bench-wide. Compile callers filter here FIRST:
		* only LIVE rows judge. (Read/spell/floor/rewire keep the full
		* view — they report or touch addressed rows, never judge.)
		*
		* Moved to the contract (2026-10-31, F14's estate half): the
		* projection had ONE writer while only the agent tool composed —
		* the estate's add-stage gate composes the same view, so the
		* projection is the contract's now (the audit's Rule 1 law: a
		* second writer means the same bench reads as a different
		* document depending on which door projected it).
		*/
		function liveBenchRows(stages) {
			if (!Array.isArray(stages)) return stages;
			return stages.filter((s) => !(typeof s === "object" && s !== null && !Array.isArray(s) && s["archived"] === true));
		}
		/**
		* Project bench stage rows onto the flow_inline wire contract
		* (the doors forbid authorship/runStatus/result/title as extras —
		* they strip; `card` RIDES (STAGE_KEYS admit it) because the
		* kinds pass derives input kinds from the card's own flowKinds —
		* stripping it manufactured phantom "wired but untyped" refusals
		* on correctly-wired card stages; engine defaults comfyui).
		*/
		function projectStages(stages) {
			if (!Array.isArray(stages)) return [];
			const source = stages.filter((s) => typeof s === "object" && s !== null && !Array.isArray(s));
			return normalizeBenchStages(source).map((row, i) => {
				const from = source[i];
				row["id"] = String(from["id"] ?? "");
				if (typeof from["id"] === "string" && from["id"] !== "") row["id"] = from["id"];
				for (const key of Object.keys(row)) {
					if (key === "expected" || WIRE_STAGE_KEYS.includes(key)) continue;
					delete row[key];
				}
				if (typeof from["expected"] === "object" && from["expected"] !== null && !Array.isArray(from["expected"])) row["expected"] = from["expected"];
				else delete row["expected"];
				return row;
			});
		}
		/** Sanitize one candidate id onto a legal bench session key —
		* 'main' for anything the grammar refuses. THE ONE SPELLING of the
		* routing decision (the li-ay stroke, 2026-10-11): the decision
		* `SESSION_RE.test(id) ? id : 'main'` was spelled FOUR times — the
		* gallery client (bench-load.benchSessionOf), the cards tab
		* (cards-resource.benchSessionKey), and TWICE inline in the agent
		* tool — and the walls pinned each copy's grammar import while a
		* gutted routing body ('main' for everything) stayed green behind
		* the codec arms. The grammar moved to this floor for exactly this
		* reason; the DECISION over it moves beside it, and every seat
		* imports the same function. An address has one grammar and one
		* sanitize — not four. */
		function benchSessionOf(id) {
			return typeof id === "string" && SESSION_RE.test(id) ? id : "main";
		}
		/** Carry one candidate key onto the key the bench doors take — the
		*  delegated-seat spelling rides VERBATIM, everything else sanitizes
		*  (benchSessionOf). THE ONE SPELLING of the carry decision (the
		*  one-seat law's client half, 2026-10-31): the construct tool
		*  forwards a delegated lane's bench key as `delegate:<key>` (the
		*  benchKeyOfExec mint), and the estate door re-seats it (drafts
		*  seatOf) — but the ':' is outside SESSION_RE, so a seat that
		*  sanitized first silently routed a delegated card to 'main', the
		*  delegation split alive on the link channel (found by the
		*  construct-flow-link snapshot replay). The carry lives HERE, beside
		*  the sanitize it wraps: a seat that re-spelled `SESSION_RE.test`
		*  over the slice would be a second decision body over the same
		*  grammar — the exact drift the li-ay stroke killed. Narrow by
		*  construction: only `delegate:` + a grammar-legal inner key
		*  carries; junk (`delegate:`, `delegate:not@a/key`, the
		*  near-miss `delegated:…`) falls to the sanitize like every
		*  other non-key. */
		function carriedBenchKey(key) {
			if (typeof key === "string" && key.startsWith("delegate:")) {
				const inner = key.slice(9);
				if (SESSION_RE.test(inner)) return key;
			}
			return benchSessionOf(key);
		}
		/** THE PARSE-EDGE / TEST MINT: brand a draft id read off the wire or
		*  disk (route the typeof-guarded value through here at the door
		*  that pulled it), or mint a test literal. One line, no runtime
		*  validation — the brand is compile-time-only; the return cast is
		*  the construction door (the newRunId pattern).
		*  @param literal the plain draft id string at its parse edge
		*  @returns the same string, branded for the typed seats downstream */
		function draftIdOf(literal) {
			return literal;
		}
		/** The MINT — the inverse of benchSessionOf (2026-10-13, the card-UI
		*  duplication audit). The grammar moved to this floor and the DECISION
		*  beside it, but the mint stayed behind in six seats spelling
		*  `"bench-" + session` — one of which stripped the prefix and added
		*  it straight back. An address has one grammar, one sanitize, and now
		*  one mint. The composed bench id is BORN here, so the mint is one
		*  of the DraftId brand's two producers: the return cast is the
		*  construction door (the newRunId pattern).
		*  @param session the sanitized bench session key
		*  @returns the composed draft id, branded */
		function benchDraftIdOf(session) {
			return "bench-" + session;
		}
		/** The run-relative tail of an absolute artifact path, or undefined
		* when the path carries no run directory — e.g.
		* "/data/runs/output/run-4f2a1c-ab12/tts/line.flac" →
		* "run-4f2a1c-ab12/tts/line.flac". THE TAIL GRAMMAR IS RUN_ID_RE
		* (the li-ay stroke): the restore stamp's private tailOf accepted
		* ANY "run-…" segment ("run-ZZZ/x.png" previewed; run ids are minted
		* run-<hex>-<base62> and never look like that), so a path a run
		* directory could not own still minted a served artifact address.
		* One grammar for minting and one for taking the tail: the LAST
		* run-shaped segment wins (the estate nests nothing under a run
		* today; the last-wins order is the old behavior, kept). */
		function runTailOf(path) {
			const segments = path.split("/");
			let found;
			for (let i = 0; i < segments.length - 1; i++) {
				if (segments[i + 1] === "") continue;
				if (RUN_ID_RE.test(segments[i])) found = segments.slice(i).join("/");
			}
			return found;
		}
		/** THE SELF-NAMING STRIP, AS A DECISION (2026-10-11, the client-plane
		*  audit's F1). `normalizeBenchStage` applies this inline; the RESTORE
		*  arms in `packages/web/infer-gallery/src/client/bench-load.ts` used
		*  to re-implement it, and both copies drifted from the contract:
		*
		*  - one copy guarded `card !== ""` and the other did not, so a row
		*    with `card: ""` and `params: {model: ""}` kept its model under
		*    the contract and lost it under the client;
		*  - one copy compared the RAW `params.model` and the other the
		*    HEALED one;
		*  - the multi-stage arm did not call `normalizeBenchStage` at all,
		*    so it skipped the run-media path heal and the engine derivation
		*    the single-card arm got.
		*
		*  All three were invisible: making both copies strip unconditionally
		*  — the exact historical anny/h3-timeline defect — left
		*  bench-stage-contract, closure-gate and media-sidebar GREEN, because
		*  those walls pin the CONTRACT and the SET, and never drove the two
		*  client use-sites.
		*
		*  One spelling now: every site asks this, which takes the row's card
		*  and the params bag and strips in place. It is the contract's law,
		*  stated once, with the `card !== ""` guard included. */
		function stripSelfNamedModel(card, params) {
			if (typeof card !== "string" || card === "") return;
			if (typeof params !== "object" || params === null || Array.isArray(params)) return;
			const bag = params;
			if (bag["model"] !== card) return;
			if (SELF_NAMED_FAMILIES.has(card)) return;
			delete bag["model"];
		}
		var CARD_PLANE_ENGINE, RUN_MEDIA_PREFIX, LEGACY_RUN_MEDIA_PREFIX, BIRTH_STRIP_KEYS, RESTORE_STRIP_KEYS, LOAD_CARRY_KEYS, STAGE_PATCH_KEYS, WIRE_STAGE_KEYS, RESTORED_AUTHORSHIP_SPELLING, AUTHORSHIP_KEY, AUTHORSHIP_LEGACY_KEY, SESSION_RE, BENCH_DRAFT_RE, RUN_ID_RE, BENCH_DRAFT_PREFIX_RE, SELF_NAMED_FAMILIES;
		var init_benchStage = __esmMin((() => {
			CARD_PLANE_ENGINE = "comfyui";
			RUN_MEDIA_PREFIX = "/melite-media/runs";
			LEGACY_RUN_MEDIA_PREFIX = "/v1/assets/runs";
			BIRTH_STRIP_KEYS = [
				"history",
				"resultParams",
				"runStatus",
				"resolved"
			];
			RESTORE_STRIP_KEYS = [
				"result",
				"resultParams",
				"runStatus",
				"resolved",
				"history"
			];
			LOAD_CARRY_KEYS = [
				"result",
				"runStatus",
				"history",
				"resultParams"
			];
			STAGE_PATCH_KEYS = [
				"params",
				"result",
				"runStatus",
				"health",
				"inputs",
				"inputOutputs"
			];
			WIRE_STAGE_KEYS = [
				"card",
				"card_io",
				"description",
				"engine",
				"expected",
				"id",
				"inputs",
				"outputs",
				"params",
				"retries",
				"skip_when",
				"timeout_s"
			];
			RESTORED_AUTHORSHIP_SPELLING = "restored";
			AUTHORSHIP_KEY = "authorship";
			AUTHORSHIP_LEGACY_KEY = ["prove", "nance"].join("");
			SESSION_RE = /^[A-Za-z0-9_-]{1,64}$/;
			BENCH_DRAFT_RE = /^bench-([A-Za-z0-9_-]{1,64})$/;
			RUN_ID_RE = /^run-[0-9a-f]+-[A-Za-z0-9_-]+$/;
			BENCH_DRAFT_PREFIX_RE = /^bench-/;
			SELF_NAMED_FAMILIES = /* @__PURE__ */ new Set(["anny", "h3-timeline"]);
		}));
		// ../../web-kit/contracts/lib/index.js
		var lib_exports$1 = /* @__PURE__ */ __exportAll({
			AUTHORSHIP_KEY: () => AUTHORSHIP_KEY,
			AUTHORSHIP_LEGACY_KEY: () => AUTHORSHIP_LEGACY_KEY,
			AUTHORSHIP_VALUES: () => AUTHORSHIP_VALUES,
			Authorship: () => Authorship,
			BENCH_DRAFT_PREFIX_RE: () => BENCH_DRAFT_PREFIX_RE,
			BENCH_DRAFT_RE: () => BENCH_DRAFT_RE,
			BIRTH_STRIP_KEYS: () => BIRTH_STRIP_KEYS,
			CARD_PLANE_ENGINE: () => CARD_PLANE_ENGINE,
			DEFAULT_LIPSYNC_FIELDS: () => DEFAULT_LIPSYNC_FIELDS,
			DEFAULT_SEGMENT_PARAMS: () => DEFAULT_SEGMENT_PARAMS,
			EDITOR_ONLY_SEGMENT_KEYS: () => EDITOR_ONLY_SEGMENT_KEYS,
			EXTRA_KEYS: () => EXTRA_KEYS,
			EXTRA_KEY_SET: () => EXTRA_KEY_SET,
			FLF_MODES: () => FLF_MODES,
			FLOW_ID_RE: () => FLOW_ID_RE,
			LANE_BOUNDS_RANGE_STEM: () => LANE_BOUNDS_RANGE_STEM,
			LEGACY_RUN_MEDIA_PREFIX: () => LEGACY_RUN_MEDIA_PREFIX,
			LOAD_CARRY_KEYS: () => LOAD_CARRY_KEYS,
			LORA_ACCEPT: () => LORA_ACCEPT,
			LORA_EXTENSIONS: () => LORA_EXTENSIONS,
			LORA_EXTENSION_SUFFIX_RE: () => LORA_EXTENSION_SUFFIX_RE,
			MEDIA_SET: () => MEDIA_SET,
			NO_CN_SCHEMA: () => NO_CN_SCHEMA,
			RELATION_WORDS: () => RELATION_WORDS,
			RESTORED_AUTHORSHIP_SPELLING: () => RESTORED_AUTHORSHIP_SPELLING,
			RESTORE_STRIP_KEYS: () => RESTORE_STRIP_KEYS,
			ROLE_SET: () => ROLE_SET,
			RUN_ID_RE: () => RUN_ID_RE,
			RUN_MEDIA_PREFIX: () => RUN_MEDIA_PREFIX,
			RUN_STATUS_WORDS: () => RUN_STATUS_WORDS,
			SEGMENT_STATUSES: () => SEGMENT_STATUSES,
			SELF_NAMED_FAMILIES: () => SELF_NAMED_FAMILIES,
			SESSION_RE: () => SESSION_RE,
			STAGE_PATCH_KEYS: () => STAGE_PATCH_KEYS,
			TERMINAL_RUN_STATUSES: () => TERMINAL_RUN_STATUSES,
			TRACK_COLORS: () => TRACK_COLORS,
			WIRE_STAGE_KEYS: () => WIRE_STAGE_KEYS,
			WTYPE_SEATS: () => WTYPE_SEATS,
			WTYPE_SET: () => WTYPE_SET,
			ZONE_SET: () => ZONE_SET,
			applySubcardDrop: () => applySubcardDrop,
			artifactFileName: () => artifactFileName,
			bag: () => bag,
			benchDraftIdOf: () => benchDraftIdOf,
			benchResultDefects: () => benchResultDefects,
			benchSessionOf: () => benchSessionOf,
			canonicalRunMediaUrl: () => canonicalRunMediaUrl,
			cardResultFromRecord: () => cardResultFromRecord,
			carriedBenchKey: () => carriedBenchKey,
			cellArtifactCoordinates: () => cellArtifactCoordinates,
			cnEntriesOf: () => cnEntriesOf,
			crossRootOrder: () => crossRootOrder,
			deriveFamilyLane: () => deriveFamilyLane,
			draftIdOf: () => draftIdOf,
			dropAuthoringIncomplete: () => dropAuthoringIncomplete,
			extraOf: () => extraOf,
			familyKeyPresent: () => familyKeyPresent,
			hasModifierCapability: () => hasModifierCapability,
			healRunMediaPaths: () => healRunMediaPaths,
			isAuthorship: () => isAuthorship,
			isDataUrl: () => isDataUrl,
			isDeliverableHalfVoice: () => isDeliverableHalfVoice,
			isEitherOrHalfVoice: () => isEitherOrHalfVoice,
			isLaneBoundsVoice: () => isLaneBoundsVoice,
			isLaneCanvasVoice: () => isLaneCanvasVoice,
			isLiveRunStatus: () => isLiveRunStatus,
			isPurelyUnstatedRequiredVoice: () => isPurelyUnstatedRequiredVoice,
			isTerminalStatus: () => isTerminalStatus,
			isTogetherHalfVoice: () => isTogetherHalfVoice,
			isUnstatedRequiredVoice: () => isUnstatedRequiredVoice,
			judgeDeliverableSize: () => judgeDeliverableSize,
			judgeLaneBounds: () => judgeLaneBounds,
			judgeLaneCanvas: () => judgeLaneCanvas,
			judgeLaneRelations: () => judgeLaneRelations,
			judgeLaneSize: () => judgeLaneSize,
			judgeLaneSurface: () => judgeLaneSurface,
			judgeSamplerEnvelope: () => judgeSamplerEnvelope,
			kindForId: () => kindForId,
			kindSpecOf: () => kindSpecOf,
			laneBlank: () => laneBlank,
			laneBoundsOf: () => laneBoundsOf,
			laneContractOf: () => laneContractOf,
			laneContractsFor: () => laneContractsFor,
			laneStaleCarry: () => laneStaleCarry,
			laneSurfaceOf: () => laneSurfaceOf,
			laneTogetherClosure: () => laneTogetherClosure,
			liveBenchRows: () => liveBenchRows,
			loraAdaptersOf: () => loraAdaptersOf,
			loraIdOf: () => loraIdOf,
			loraLabel: () => loraLabel,
			loraStrengthBoundsOf: () => loraStrengthBoundsOf,
			marriedKnobValues: () => marriedKnobValues,
			modifiersFeatureOf: () => modifiersFeatureOf,
			moveItem: () => moveItem,
			newControlnetEntry: () => newControlnetEntry,
			newGenericEntry: () => newGenericEntry,
			newLoraEntry: () => newLoraEntry,
			normalizeBenchStage: () => normalizeBenchStage,
			normalizeBenchStages: () => normalizeBenchStages,
			normalizeLoraEntry: () => normalizeLoraEntry,
			normalizeSegmentStatus: () => normalizeSegmentStatus,
			offeredPool: () => offeredPool,
			projectStageView: () => projectStageView,
			projectStages: () => projectStages,
			projectUpstreamStages: () => projectUpstreamStages,
			reseatDeadKeys: () => reseatDeadKeys,
			resolveCellRow: () => resolveCellRow,
			resolveVariantRow: () => resolveVariantRow,
			rootsManifest: () => rootsManifest,
			runHostMediaUrl: () => runHostMediaUrl,
			runMediaPrefixOf: () => runMediaPrefixOf,
			runTailOf: () => runTailOf,
			samplerEnvelopeCure: () => samplerEnvelopeCure,
			searchedVoice: () => searchedVoice,
			stageEngineOf: () => stageEngineOf,
			statusOf: () => statusOf,
			statusOrPendingOf: () => statusOrPendingOf,
			stripKeys: () => stripKeys,
			stripSelfNamedModel: () => stripSelfNamedModel,
			subcardCount: () => subcardCount,
			subcardId: () => subcardId,
			subcardsFromParams: () => subcardsFromParams,
			unknownQuantVoice: () => unknownQuantVoice,
			unknownVariantVoice: () => unknownVariantVoice,
			variantMatrixFromFlatRows: () => variantMatrixFromFlatRows
		});
		var init_lib$1 = __esmMin((() => {
			init_extraKeys();
			init_laneRelations();
			init_familyLane();
			init_FlowTypes();
			init_benchResult();
			init_card();
			init_character();
			init_loraTypes();
			init_loraExtensions();
			init_mediaTypes();
			init_modifierFaces();
			init_modifierSubcards();
			init_objectUrlCache();
			init_rootsManifest();
			init_stagePreview();
			init_stageView();
			init_studio();
			init_timelineTypes();
			init_vocab();
			init_benchStage();
		}));
		// ../../web-kit/catalog/lib/sleep.js
		/**
		* sleep.ts — ONE delay for the package (the hand-roll audit's 7.9).
		*
		* Four clones across this package's own sources carried three
		* different contracts: an abortable sleep that rejects with an
		* `AbortError` (api.ts's retry backoff), a plain delay
		* (text-to-pose's poll), and two inline `new Promise(r =>
		* setTimeout(r, ms))` waits (FlowProtocol's poll ticks). They are one
		* function with an optional signal: a caller with no signal gets the
		* plain delay, a caller with one gets the abort that clears the timer.
		*
		* Why this is a local module and not the DSH timer seat: this package
		* is a browser client (no `Context`), and `ctx.timeout` is fiber-owned
		* by the Cordis plugin. The cross-package fold the row names is
		* unavailable to every one of these sites for that reason alone; what
		* IS available is one implementation per package, which is this.
		* @module @melite/catalog/sleep
		*/
		/**
		* Await `ms` milliseconds; an `AbortSignal` clears the timer and
		* rejects with a DOM `AbortError`, the spelling the retry path
		* already catches.
		* @param ms - delay in milliseconds.
		* @param signal - optional cancellation; an already-aborted signal rejects without waiting.
		* @returns resolves after the delay, rejects on abort.
		*/
		function sleep(ms, signal) {
			return new Promise((resolve, reject) => {
				if (signal?.aborted === true) {
					reject(new DOMException("Aborted", "AbortError"));
					return;
				}
				const timer = setTimeout(() => {
					signal?.removeEventListener("abort", onAbort);
					resolve();
				}, ms);
				const onAbort = () => {
					clearTimeout(timer);
					reject(new DOMException("Aborted", "AbortError"));
				};
				signal?.addEventListener("abort", onAbort, { once: true });
			});
		}
		var init_sleep = __esmMin((() => {}));
		// ../../web-kit/catalog/lib/clientStore.js
		/**
		* clientStore — THE client store seat: a bound, zustand-shaped store over the
		* DSH platform snapshot store (`@deepseek-ai/dsh-client-store`, the
		* zustand/immer engine the web shell shares through its frozen module table —
		* see packages/web/shared/web-platform.ts).
		*
		* The engine owns observation, synchronous publication, and Immer-backed
		* updates. This module owns the binding every browser store in the repository
		* shares: the module-level lifetime (the document survives remounts and is
		* shared across tenants), the `getState`/`setState`/`subscribe`/
		* `getInitialState`/`destroy` statics module-level callers use, and the
		* selector hook.
		*
		* `setState` shallow-merges a patch into the record and replaces the record
		* whole when `replace` is true. A patch that leaves the record unchanged keeps
		* the current snapshot and notifies nobody.
		*/
		function createClientStore(init) {
			const engine = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)(void 0);
			const stops = /* @__PURE__ */ new Set();
			let initialState;
			const getState = () => engine.getSnapshot();
			const setState = (partial, replace) => {
				const patch = typeof partial === "function" ? partial(getState()) : partial;
				if (replace === true) {
					engine.set(patch);
					return;
				}
				engine.update((draft) => {
					Object.assign(draft, patch);
				});
			};
			const subscribe = (listener) => {
				let previous = getState();
				const stop = engine.subscribe(() => {
					const next = getState();
					const before = previous;
					previous = next;
					listener(next, before);
				});
				stops.add(stop);
				return () => {
					stops.delete(stop);
					stop();
				};
			};
			const api = {
				setState,
				getState,
				getInitialState: () => initialState,
				subscribe,
				destroy: () => {
					for (const stop of stops) stop();
					stops.clear();
				}
			};
			const initial = typeof init === "function" ? init(setState, getState, api) : init;
			engine.set(initial);
			initialState = initial;
			function useStore(selector, equalityFn = Object.is) {
				const selectorRef = (0, react.useRef)(selector);
				selectorRef.current = selector;
				const equalityRef = (0, react.useRef)(equalityFn);
				equalityRef.current = equalityFn;
				const getSnapshot = (0, react.useMemo)(() => {
					let prev;
					let hasPrev = false;
					return () => {
						const sel = selectorRef.current;
						const next = sel ? sel(getState()) : getState();
						if (hasPrev && equalityRef.current(prev, next)) return prev;
						hasPrev = true;
						prev = next;
						return next;
					};
				}, []);
				return (0, react.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
			}
			/* v8 ignore stop */
			return Object.assign(useStore, api);
		}
		var init_clientStore = __esmMin((() => {}));
		// ../../web-kit/catalog/lib/api.js
		/** The named escape for non-table URLs. Every use is deliberate and
		* greppable. */
		function externalUrl(u) {
			return u;
		}
		function shouldRetryStatus(status, method) {
			return GATEWAY_CODES.has(status) || SAFE_METHODS.has(method) && status >= 500 && status < 600;
		}
		function getBackendState() {
			return backendStore.getState().state;
		}
		/** Subscribe to backend liveness changes. Returns an unsubscribe fn. */
		function onBackendState(cb) {
			return backendStore.subscribe((next) => {
				cb(next.state);
			});
		}
		function setState(next) {
			if (next === backendStore.getState().state) return;
			backendStore.setState({ state: next });
		}
		/** True if `input` targets our own backend (same-origin or root-relative). */
		function isBackendUrl(input) {
			if (input.startsWith("/")) return true;
			try {
				return new URL(input, window.location.origin).origin === window.location.origin;
			} catch {
				return false;
			}
		}
		function backoffMs(attempt) {
			const exp = Math.min(CAP_MS, BASE_MS * 2 ** attempt);
			return Math.round(exp * (.5 + Math.random() * .5));
		}
		/**
		* Drop-in replacement for `fetch()` with retry, backoff, GET dedup, and a
		* global liveness signal. Throws only on persistent network failure (after
		* MAX_RETRIES) or caller AbortError. Returns the Response for any HTTP
		* status (including 4xx/5xx) so existing `if (!res.ok)` checks keep working.
		*/
		async function apiFetch(input, init = {}) {
			const method = (init.method ?? "GET").toUpperCase();
			const backend = isBackendUrl(input);
			const dedupKey = method === "GET" && backend ? input : null;
			if (dedupKey && inflight.has(dedupKey)) return inflight.get(dedupKey).then((r) => {
				if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
				if (r && typeof r.clone === "function") return r.clone();
				return r;
			});
			const run = async () => {
				const deadline = Date.now() + TOTAL_BUDGET_MS;
				let lastErr = null;
				for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
					if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
					try {
						const ctrl = new AbortController();
						const callerSignal = init.signal;
						const bridge = () => ctrl.abort();
						callerSignal?.addEventListener("abort", bridge, { once: true });
						let res;
						try {
							res = await fetch(input, {
								...init,
								signal: ctrl.signal
							});
						} finally {
							callerSignal?.removeEventListener("abort", bridge);
						}
						if (shouldRetryStatus(res.status, method) && attempt < MAX_RETRIES && Date.now() < deadline) {
							if (backend) setState("degraded");
							await sleep(backoffMs(attempt), callerSignal);
							continue;
						}
						if (backend) {
							consecutiveFail = 0;
							setState("online");
						}
						return res;
					} catch (err) {
						if (err instanceof DOMException && err.name === "AbortError") throw err;
						lastErr = err;
						if (backend) {
							consecutiveFail++;
							setState(consecutiveFail >= OFFLINE_THRESHOLD ? "offline" : "degraded");
						}
						if (attempt < MAX_RETRIES && Date.now() < deadline) {
							const backSig = init.signal;
							await sleep(backoffMs(attempt), backSig);
						}
					}
				}
				throw lastErr instanceof Error ? lastErr : /* @__PURE__ */ new Error("network request failed");
			};
			const p = run();
			if (dedupKey) {
				inflight.set(dedupKey, p);
				p.then(() => {
					inflight.delete(dedupKey);
				}, () => {
					inflight.delete(dedupKey);
				});
			}
			return p;
		}
		/**
		* Convenience for JSON endpoints. Throws an Error on non-2xx (message
		* includes status + body excerpt) so callers can use try/catch directly.
		*/
		async function apiJson(input, init) {
			const res = await apiFetch(input, init);
			if (!res.ok) {
				let body = "";
				try {
					body = await res.text();
				} catch (readErr) {
					throw new Error(`${input}: ${res.status} ${res.statusText} (body read failed: ${readErr instanceof Error ? readErr.message : String(readErr)})`);
				}
				throw new Error(`${input}: ${res.status} ${res.statusText} ${body.slice(0, 200)}`);
			}
			return res.json();
		}
		var MAX_RETRIES, BASE_MS, CAP_MS, OFFLINE_THRESHOLD, TOTAL_BUDGET_MS, SAFE_METHODS, GATEWAY_CODES, backendStore, consecutiveFail, inflight;
		var init_api = __esmMin((() => {
			init_sleep();
			init_clientStore();
			MAX_RETRIES = 4;
			BASE_MS = 400;
			CAP_MS = 4e3;
			OFFLINE_THRESHOLD = 3;
			TOTAL_BUDGET_MS = 15e3;
			SAFE_METHODS = /* @__PURE__ */ new Set(["GET", "HEAD"]);
			GATEWAY_CODES = /* @__PURE__ */ new Set([
				502,
				503,
				504
			]);
			backendStore = createClientStore({ state: "online" });
			consecutiveFail = 0;
			inflight = /* @__PURE__ */ new Map();
		}));
		// ../../web-kit/catalog/lib/contractToast.js
		/**
		* Wire the toast pusher the contract stores report through.
		* @param toast - the row's addToast (browser), a test recorder, or
		*                null to unwire (face teardown / HMR reload).
		*/
		function setContractToastSink(toast) {
			sink = toast;
		}
		/**
		* Fire one contract toast through the wired sink.
		* @param type - toast severity.
		* @param message - the operator-facing text.
		* @param action - optional Retry-style button.
		* @throws when no sink is wired — an unwired verdict must surface,
		*          not vanish.
		*/
		function contractToast(type, message, action) {
			if (sink === null) throw new Error("contract toast sink unset — call setContractToastSink() from the owning client face before reporting");
			sink(type, message, action);
		}
		var sink;
		var init_contractToast = __esmMin((() => {
			sink = null;
		}));
		// ../../web-kit/catalog/lib/catalogContract.js
		function validateCatalogContract(catalog) {
			const violations = [];
			if (!isObj$1(catalog)) return {
				valid: false,
				violations: [{
					kind: "catalog",
					message: "Catalog is not an object — this is an error body, not a contract."
				}]
			};
			const families = catalog.families;
			if (!isObj$1(families)) violations.push({
				kind: "catalog",
				message: "Catalog has no `families` record — no family can be located."
			});
			const models = catalog.models;
			if (!isObj$1(models)) violations.push({
				kind: "catalog",
				message: "Catalog has no `models` record — no model can be located."
			});
			const capabilities = catalog.capabilities;
			if (capabilities !== void 0 && !isObj$1(capabilities)) violations.push({
				kind: "catalog",
				message: "`capabilities` is not a record keyed by id — capability routing is dead."
			});
			if (families === void 0 || models === void 0) return {
				valid: false,
				violations
			};
			if (isObj$1(families)) for (const [id, entry] of Object.entries(families)) {
				if (!isObj$1(entry)) {
					violations.push({
						kind: id,
						message: `Family ${id} is not an object.`
					});
					continue;
				}
				if (!isNonEmptyString(entry.label)) violations.push({
					kind: id,
					message: `Family ${id} declares no "label" — it would render as an empty picker entry.`
				});
				const modifiers = entry.modifiers;
				if (modifiers !== void 0 && modifiers !== null && !Array.isArray(modifiers)) violations.push({
					kind: id,
					message: `Family ${id} declares "modifiers" but it is not an array — modifier capability is unreadable.`
				});
				else if (Array.isArray(modifiers)) for (const raw of modifiers) {
					if (!isObj$1(raw) || typeof raw.kind !== "string") continue;
					if (raw.kind !== "controlnet" && raw.kind !== "lora") continue;
					const options = Array.isArray(raw.options) ? raw.options : [];
					if ((raw.cardinality ?? "list") === "list" && options.length === 0 && !raw.upload_dir) violations.push({
						kind: id,
						message: `Family ${id} modifier kind "${raw.kind}" carries ZERO options and no upload_dir — the dropdown would render empty (phantom capability).`
					});
				}
			}
			if (isObj$1(models)) for (const [id, entry] of Object.entries(models)) {
				if (!isObj$1(entry)) {
					violations.push({
						kind: id,
						message: `Model ${id} is not an object.`
					});
					continue;
				}
				const missing = [];
				if (!isNonEmptyString(entry.family)) missing.push("family");
				if (!isNonEmptyString(entry.form)) missing.push("form");
				if (!isNonEmptyString(entry.label)) missing.push("label");
				if (missing.length > 0) violations.push({
					kind: id,
					message: `Model ${id} is missing required key(s) ${missing.join(", ")} — it cannot route or render.`
				});
			}
			if (isObj$1(capabilities)) for (const [id, entry] of Object.entries(capabilities)) {
				if (!isObj$1(entry)) {
					violations.push({
						kind: id,
						message: `Capability ${id} is not an object.`
					});
					continue;
				}
				const missing = [];
				if (!isNonEmptyString(entry.label)) missing.push("label");
				const declaredFam = entry.default_family;
				if (declaredFam !== void 0 && !isNonEmptyString(declaredFam)) missing.push("default_family (present but not a string)");
				const resolved = entry.resolved;
				const hasRoute = isObj$1(resolved) && isNonEmptyString(resolved.family) && isNonEmptyString(resolved.model);
				if (!(Array.isArray(entry.families) && entry.families.length === 0) && !hasRoute && !isNonEmptyString(declaredFam)) missing.push("default_family or resolved route");
				if (!Array.isArray(entry.families)) missing.push("families");
				else if (entry.families.some((f) => !isNonEmptyString(f))) missing.push("families (non-string entries)");
				else if (entry.families.length === 0 && (isNonEmptyString(declaredFam) || hasRoute)) missing.push("families (routed but empty — the default points at no family)");
				if (missing.length > 0) violations.push({
					kind: id,
					message: `Capability ${id} is missing required key(s) ${missing.join(", ")} — it cannot route.`
				});
			}
			return {
				valid: violations.length === 0,
				violations
			};
		}
		var CatalogContractError, isObj$1, isNonEmptyString;
		var init_catalogContract = __esmMin((() => {
			CatalogContractError = class extends Error {
				violations;
				constructor(violations) {
					super(`Catalog contract violation (${violations.length}): ${violations[0]?.message ?? "unknown"}`);
					this.name = "CatalogContractError";
					this.violations = violations;
				}
			};
			isObj$1 = (v) => v != null && typeof v === "object" && !Array.isArray(v);
			isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;
		}));
		// ../../web-kit/catalog/lib/modelCatalog.js
		var modelCatalog_exports = /* @__PURE__ */ __exportAll({
			activeVariantForRoute: () => activeVariantForRoute,
			axisCellExists: () => axisCellExists,
			canvasDefaultModel: () => canvasDefaultModel,
			composeVariantRoute: () => composeVariantRoute,
			controlnetTypesOf: () => controlnetTypesOf,
			dropdownModels: () => dropdownModels,
			ensureCatalog: () => ensureCatalog,
			familiesForForm: () => familiesForForm,
			familyAccepts: () => familyAccepts,
			familyCardSummary: () => familyCardSummary,
			familyConditioning: () => familyConditioning,
			familyGenre: () => familyGenre,
			familyHasVariantAxis: () => familyHasVariantAxis,
			familyLabel: () => familyLabel,
			familyOf: () => familyOf,
			familyOptionalOutputs: () => familyOptionalOutputs,
			familyPrimaryRoute: () => familyPrimaryRoute,
			familyTransformMatrix: () => familyTransformMatrix,
			formOf: () => formOf,
			getCachedCatalog: () => getCachedCatalog,
			hiddenFromDropdown: () => hiddenFromDropdown,
			isCatalogLoaded: () => isCatalogLoaded,
			loadCatalog: () => loadCatalog,
			modelDescription: () => modelDescription,
			modelLabel: () => modelLabel,
			narrowGenre: () => narrowGenre,
			onCatalogReady: () => onCatalogReady,
			presetsForRoute: () => presetsForRoute,
			primeCatalog: () => primeCatalog,
			routeCoordinates: () => routeCoordinates,
			studioOf: () => studioOf,
			variantLabel: () => variantLabel,
			variantSiblings: () => variantSiblings,
			variantsForRoute: () => variantsForRoute
		});
		/** Narrow the wire's plain string genre (string | null — the backend
		* Literal does not survive the wire as a type) onto the view union.
		* Out-of-vocabulary values return undefined (callers fall back) — never a
		* silent cast: an unknown genre must NOT masquerade as a known one. */
		function narrowGenre(g) {
			return CARD_GENRES.find((genre) => genre === g);
		}
		/** CN type keys a family declares — derived from its ``modifiers:`` block
		* (kind=controlnet options; the ONLY source of truth, Phase A finalé).
		* ServicePicker advertises CN support per tile from this — the "weird
		* reason" most models show no CN subcards: only families that declare a
		* controlnet kind have CN support (DiT models without compatible CN
		* trainings correctly declare nothing). */
		function controlnetTypesOf(family) {
			return ((family?.modifiers ?? []).find((m) => m.kind === "controlnet")?.options ?? []).map((o) => ({
				type: o.value,
				label: o.label
			}));
		}
		/** Subscribe to catalog readiness. Called when the catalog transitions from
		* null → populated. Returns an unsubscribe fn. R-S10 (2026-10-22): the
		* guard honors the doc — background TTL refreshes (setState with a new
		* catalog) re-fire nothing; only the null → populated transition fires. */
		function onCatalogReady(fn) {
			return catalogStore.subscribe((next, prev) => {
				if (!prev.catalog && next.catalog) fn();
			});
		}
		/** True after the catalog has been successfully loaded at least once. */
		function isCatalogLoaded() {
			return catalogStore.getState().loaded;
		}
		/** Fetch the model catalog. THROWS on non-2xx (no silent empty `{}`).
		* The caller MUST surface the error. Returning a fake empty catalog here
		* is what hid every "model dropdown is empty" bug — the user saw nothing
		* and the console warning was invisible. Loud failure is honest. */
		/** The ONE ingest gate (2026-08-11): validate BEFORE caching.
		* A catalog that violates the contract is a BACKEND bug — reported to the
		* contract store, NEVER cached, and the caller gets a
		* CatalogContractError (ensureCatalog will not auto-retry it). */
		function _ingest(data) {
			const { valid, violations } = validateCatalogContract(data);
			if (!valid) throw new CatalogContractError(violations);
			useCatalogContractStore.getState().reportOk();
			const catalog = data;
			_cacheTime = Date.now();
			catalogStore.setState({
				catalog,
				loaded: true
			});
			return catalog;
		}
		async function loadCatalog(opts) {
			const cached = catalogStore.getState().catalog;
			if (cached && !opts?.force) {
				if (Date.now() - _cacheTime > _CACHE_TTL_MS && !_inflight$4) _inflight$4 = (async () => {
					try {
						_ingest(await apiJson("/v1/model-catalog"));
					} catch (e) {
						if (e instanceof CatalogContractError) useCatalogContractStore.getState().reportViolation(e.violations);
						else useCatalogContractStore.getState().reportError(e instanceof Error ? e.message : String(e));
					}
					return catalogStore.getState().catalog;
				})().finally(() => {
					_inflight$4 = null;
				});
				return cached;
			}
			if (_inflight$4) return _inflight$4;
			_inflight$4 = (async () => {
				try {
					return _ingest(await apiJson("/v1/model-catalog"));
				} catch (e) {
					if (e instanceof CatalogContractError) useCatalogContractStore.getState().reportViolation(e.violations);
					else useCatalogContractStore.getState().reportError(e instanceof Error ? e.message : String(e));
					throw e;
				}
			})().finally(() => {
				_inflight$4 = null;
			});
			return _inflight$4;
		}
		/** Fire-and-forget background load with auto-retry. If the first attempt
		* fails (gateway reloading, network blip), schedules a retry after 3s.
		* Keeps trying until the catalog loads, then notifies subscribers.
		* Safe to call multiple times — collapses into a single inflight request. */
		function ensureCatalog() {
			if (catalogStore.getState().loaded) return;
			if (_inflight$4) return;
			loadCatalog().then(() => {
				if (_bgRetryTimer) {
					clearTimeout(_bgRetryTimer);
					_bgRetryTimer = null;
				}
			}).catch((e) => {
				if (e instanceof CatalogContractError) {
					console.error("[modelCatalog] catalog contract violation — not auto-retrying:", e.message);
					return;
				}
				console.warn("[modelCatalog] load failed, will retry in 3s:", e);
				if (_bgRetryTimer) clearTimeout(_bgRetryTimer);
				_bgRetryTimer = setTimeout(() => {
					_bgRetryTimer = null;
					ensureCatalog();
				}, 3e3);
			});
		}
		function getCachedCatalog() {
			return catalogStore.getState().catalog;
		}
		/** Seed the cache with pre-fetched data (test utility — production code uses
		* loadCatalog/ensureCatalog which fetch from the endpoint). Lets tests inject
		* a fake catalog without going to the network. */
		function primeCatalog(data) {
			catalogStore.setState({
				catalog: data,
				loaded: true
			});
		}
		/**
		* For route keys that are NOT top-level catalog entries (e.g. a quant-tier
		* sibling that only appears as a variant route on its parent), find the
		* parent model that owns the route via its ``variants:`` block.
		*/
		function parentModelForRoute(routeKey, cat) {
			for (const [key, spec] of Object.entries(cat.models)) if ((spec.variants ?? []).some((v) => v.route === routeKey)) return key;
		}
		function familyOf(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!cat?.models) return void 0;
			const own = cat.models[routeKey]?.family;
			if (own) return own;
			const parent = parentModelForRoute(routeKey, cat);
			return parent ? cat.models[parent].family : void 0;
		}
		function studioOf(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.studio ?? void 0;
		}
		/**
		* The catalog-declared FORM for a route key (the model's ``form`` — the
		* same id _FORM_CONFIGS keys by on the backend). Resolves variants to
		* their parent model like familyOf. The tag routes the model's
		* editor surface (the FORM LAW: a model without a form cannot route
		* or render). The 2026-09-18 retirement: the retired per-form alias
		* tables are gone — forms no longer reshape slot keys.
		*/
		function formOf(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!cat?.models) return void 0;
			const own = cat.models[routeKey]?.form;
			if (own) return own;
			const parent = parentModelForRoute(routeKey, cat);
			return parent ? cat.models[parent].form : void 0;
		}
		function familyLabel(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return routeKey;
			return cat.families?.[fam]?.label ?? routeKey;
		}
		/**
		* The family-declared media genre for a route key. Resolves model routes
		* AND raw family ids (``detect``) — the catalog passthrough
		* emits ``genre:`` verbatim. Non-catalog services (trellis, kimodo, yaml
		* brick families) return undefined → callers fall back to their generic
		* badge. The schema-driven replacement for engine-name substring
		* classifiers.
		*/
		function familyGenre(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			return narrowGenre((fam ? cat.families?.[fam]?.genre : void 0) ?? cat.families?.[routeKey]?.genre);
		}
		/**
		* The source-media types a family declares it ingests (FamilyEntry.accepts,
		* a closed literal on the backend). Returns the declared list, or
		* [] when the family declares none / is unknown.
		*
		* THE READER TODAY, STATED HONESTLY (the accepts-consumer audit,
		* 2026-10-10): this gate is SERVED (catalogEmission puts the DECL's
		* accepts on the /v1/model-catalog families block) and READ here,
		* but the promised last-mile consumer — a canvas drop handler
		* spawning an input card only for accepted media types — does not
		* exist in this checkout (the drop surface targets card slots via
		* the shared ASSET_DRAG_MIME contract, never spawns). The DECL's
		* truth is not a lie; the old comment's consumer was. The wiring
		* is owed work on the ROADMAP (canvas drop-spawn), and this
		* reader is the gate it will call — never a free-coded
		* isImageFile prefix check. (authored 2026-08-09; corrected
		* 2026-10-10)
		*/
		function familyAccepts(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			return cat.families?.[fam ?? routeKey]?.accepts ?? [];
		}
		/**
		* The media-type→param applicability matrix for a family's gated source
		* params: {paramName → [media types it applies to]}. Returns {} when the
		* family declares no transforms / is unknown. The InputCardEditor gates
		* field renders on this (no trim control for an image — no time axis) and
		* applySource strips params whose declared types no longer include the new
		* source's type — both driven ENTIRELY by this declaration, no hardcoded
		* image/video/audio branches. ONE source (input_prep.yaml transforms:),
		* TWO consumers (this editor + backend _validate_params_for_media), zero
		* drift. (2026-08-09)
		*/
		function familyTransformMatrix(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			const transforms = cat.families?.[fam ?? routeKey]?.transforms;
			if (!transforms) return {};
			const out = {};
			for (const t of transforms) out[t.name] = t.applies_to;
			return out;
		}
		/**
		* The family's declared video conditioning slots ([first_frame,
		* last_frame] for ltx) —
		* schema-driven input-wiring labels (no engine-name classifiers).
		*/
		/**
		* The compact card's declared size line (FamilyEntry.card_summary, a
		* validated block on the backend). Returns {width_param, height_param}
		* for generation families (rendered "WxH") OR {size_param, size_suffix} for
		* the Enhance / upscale families (rendered as a single value), or null when
		* the family declares no size line / is unknown. The CardTile reads whichever
		* is declared — no free-coded per-family dimension logic in the view.
		* (2026-08-09; size_param added 2026-08-10.)
		*/
		function familyCardSummary(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			return cat.families?.[fam ?? routeKey]?.card_summary ?? null;
		}
		function familyConditioning(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.video?.conditioning ?? void 0;
		}
		/**
		* The family's declared optional outputs (Option A — the optional-outputs
		* vocabulary). Empty/undefined when the family declares none (legacy
		* single-output compat). Consumers render one editor per entry, keyed by
		* ``genre`` — the input card no longer declares any (mask removed
		* 2026-08-14), so this is the vocabulary for OTHER families that do.
		*/
		function familyOptionalOutputs(familyId, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return cat.families?.[familyId]?.optional_outputs ?? [];
		}
		/**
		* The catalog-declared Canvas default model route — the model whose entry
		* carries ``canvas_default: true`` (krea-2). Replaces the hardcoded
		* CANVAS_DEFAULT_MODEL; returns undefined before the catalog loads (the
		* caller keeps its own pre-catalog bootstrap value).
		*/
		function canvasDefaultModel(cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return Object.entries(cat.models).find(([, m]) => m.canvas_default)?.[0];
		}
		/** Display name for a model within its family variant picker (Turbo / Base / Raw / …). */
		function variantLabel(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models?.[routeKey];
			return m?.variant_label ?? m?.label ?? routeKey;
		}
		/**
		* One entry per model family that has dropdown-visible members in the given
		* form. The primaryRoute is the catalog-declared `default_model` if present
		* (and visible), else the member whose key equals the family ID, else the
		* first visible member. Used to drive the family-level dropdown and the
		* empty-model seed. The default is FULLY catalog-declared — the frontend
		* never picks a default itself.
		*/
		function familiesForForm(formTag, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const visible = dropdownModels(formTag, cat);
			const seen = /* @__PURE__ */ new Set();
			const result = [];
			for (const key of visible) {
				const fam = cat.models[key]?.family ?? key;
				if (seen.has(fam)) continue;
				seen.add(fam);
				const members = visible.filter((k) => (cat.models[k]?.family ?? k) === fam);
				const declared = cat.families[fam]?.default_model;
				const primary = (declared && members.includes(declared) ? declared : void 0) ?? members.find((k) => k === fam) ?? members[0];
				result.push({
					familyId: fam,
					primaryRoute: primary,
					label: cat.families[fam]?.label ?? fam
				});
			}
			return result;
		}
		/**
		* Given a route key (including quant-tier variants like z-image-sd-q8),
		* return the family's primary route key — the one to use as the dropdown
		* value so the dropdown always shows the family even when a sub-variant is
		* selected.
		*/
		function familyPrimaryRoute(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return routeKey;
			const declared = cat.families[fam]?.default_model;
			if (declared && cat.models[declared]?.family === fam) return declared;
			const members = Object.entries(cat.models).filter(([, s]) => s.family === fam).map(([k]) => k);
			return members.find((k) => k === fam) ?? members[0];
		}
		function modelLabel(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models[routeKey];
			if (!m) return routeKey;
			return m.label ?? cat.families[m.family]?.label ?? routeKey;
		}
		/** Description for a model route, or undefined. Callers provide their own
		* fallback string — this returns `undefined` so `??` works. Reads the
		* `description:` declared on the model's family in the catalog YAML. */
		function modelDescription(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return void 0;
			return cat.families?.[fam]?.description ?? void 0;
		}
		function dropdownModels(formTag, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const out = [];
			for (const [key, spec] of Object.entries(cat.models)) {
				if (spec.hide_from_dropdown) continue;
				if (formTag) {
					if (spec.form !== formTag) continue;
				} else if (spec.edit_only) continue;
				out.push(key);
			}
			return out.sort();
		}
		function variantSiblings(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			if (!fam) return routeKey ? [routeKey] : [];
			return Object.entries(cat.models).filter(([, s]) => s.family === fam).map(([k]) => k);
		}
		/**
		* Models hidden from the dropdown because they're reachable only via a
		* variant toggle (e.g. z-image-q5 — picked by clicking the Q5 button).
		*/
		function hiddenFromDropdown(cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			return new Set(Object.entries(cat.models).filter(([, m]) => m.hide_from_dropdown).map(([k]) => k));
		}
		/**
		* The ``variants:`` list for a model — resolves through the parent if the
		* route key is a quant-tier sibling (e.g. z-image-q5 inherits z-image's
		* variants). Returns ``[]`` for models without variants.
		*/
		function variantsForRoute(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const own = cat.models[routeKey]?.variants;
			if (own) return own;
			const parent = parentModelForRoute(routeKey, cat);
			return parent ? cat.models[parent].variants : [];
		}
		/**
		* The route's served recipe presets — the LOAD-TIME per-route merge
		* (2026-08-18, compose model): every route's ``presets`` dict is the
		* head base layer (presets/ on the model head) ⊕ the owning variant's
		* layer (variants/<vid>/presets/), both only_routes-filtered AT LOAD
		* (variant wins on id collision). Own-only read: the backend attaches
		* the merged dict to EVERY route, so a fallback chain (tree-head scan,
		* the retired family-block carve-out) would be a second precedence —
		* the exact two-sources drift the composer's contract forbids. The
		* card and the run door read the SAME per-route dict, so the
		* h3-timeline incident dies by construction. only_routes gating is
		* not re-derived here — the wire never carries a gated-out preset.
		*/
		function presetsForRoute(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const own = cat.models[routeKey]?.presets;
			return own && typeof own === "object" && Object.keys(own).length > 0 ? own : void 0;
		}
		/**
		* Find the variant whose route matches ``routeKey`` — used to highlight the
		* active toggle when the form is hydrated from saved state.
		*/
		function activeVariantForRoute(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const ownList = variantsForRoute(routeKey, cat);
			const own = ownList.find((v) => v.route === routeKey && (v.group ?? "Quant") === "Quant") ?? ownList.find((v) => v.route === routeKey);
			if (own) return own;
			for (const spec of Object.values(cat.models)) {
				const list = spec.variants ?? [];
				const hit = list.find((v) => v.route === routeKey && (v.group ?? "Quant") === "Quant") ?? list.find((v) => v.route === routeKey);
				if (hit) return hit;
			}
		}
		/**
		* The matrix coordinates of a route within its family's variant grid —
		* the values that distinguish it from its siblings. Read from the model
		* spec's ``variant`` (Turbo / Raw / Distilled / Base …) and ``quant``
		* (fp8 / q8 / q5 …) fields, resolving the FP8 default's quant through
		* its variant entries (the default route omits ``quant:`` since it IS
		* the fp8 tier).
		*
		* This is the ONE model for how variant axes compose (2026-08-08): every
		* axis is a labeled toggle row declared in ``variant_groups``, and the
		* routes are the cells of the grid. Krea 2 = Variant (Turbo/Raw) × Quant
		* (FP8/Q8/Q5) → 6 routes. The composer below switches one axis while
		* preserving the others.
		*/
		function routeCoordinates(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const m = cat.models[routeKey];
			return {
				variant: m?.variant ?? void 0,
				quant: m?.quant ?? activeVariantForRoute(routeKey, cat)?.quant ?? void 0
			};
		}
		/**
		* Resolve the route that combines the clicked variant's axis with the
		* current route's OTHER axes. Scans the family's routes (including the
		* ``hide_from_dropdown`` quant siblings) for the coordinate match, so
		* clicking "Raw" while on Turbo+Q8 lands on Raw+Q8 — never Raw+FP8.
		*
		* Group → axis mapping: a ``Quant`` group switches the quant tier (base
		* variant preserved); a ``Variant`` group switches the base variant (quant
		* preserved). The vocabulary is closed to Variant/Quant (the
		* canonical variant-group law, 2026-08-09 — "Speed" was a duplicate name for
		* the Variant axis). Patch-only entries (Lightning/Standard LoRA style)
		* with no ``route:`` never reach here — the caller handles those as draft
		* overlays.
		*
		* Falls back to the clicked entry's own ``route`` when no matrix sibling
		* matches (single-axis families, or a quant tier with no sibling for the
		* target variant). This is the ONE composition path — there is no longer
		* a separate sibling-picker (2026-08-08).
		*/
		/** The wanted matrix coordinates after one axis switch — the ONE
		* derivation shared by the composer and the existence check (a second
		* copy of this arithmetic would be the exact two-sources drift the
		* composer's contract forbids). A ``Quant`` click keeps the current
		* variant and takes the clicked quant; a ``Variant`` click keeps the
		* current quant and takes the clicked variant. */
		function axisWants(currentRoute, clicked, cat) {
			const cur = routeCoordinates(currentRoute, cat);
			const tgt = routeCoordinates(clicked.route, cat);
			const switchesQuant = clicked.group === "Quant";
			return {
				variant: switchesQuant ? cur.variant : tgt.variant ?? cur.variant,
				quant: switchesQuant ? clicked.quant ?? tgt.quant : cur.quant
			};
		}
		/** The ONE matrix-cell lookup: the route in ``fam`` whose coordinates are
		* exactly (variant, quant), or undefined when no such cell exists. */
		function matrixCell(fam, variant, quant, cat) {
			for (const [key, spec] of Object.entries(cat.models)) {
				if ((spec.family ?? key) !== fam) continue;
				const rc = routeCoordinates(key, cat);
				if (rc.variant === variant && rc.quant === quant) return key;
			}
		}
		function composeVariantRoute(currentRoute, clicked, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(currentRoute, cat);
			const clickedRoute = clicked.route;
			if (!fam || !clickedRoute) return clickedRoute ?? currentRoute;
			const wants = axisWants(currentRoute, clicked, cat);
			return matrixCell(fam, wants.variant, wants.quant, cat) ?? clickedRoute;
		}
		/**
		* Only-existing-combinations (2026-08-16 — "ONLY show models combinations
		* that exist"): does clicking `clicked` from `currentRoute` land on a
		* REAL catalog cell?
		*
		* Derives the SAME wanted coordinates as the composer (axisWants — one
		* derivation) and asks the matrix directly whether that cell exists
		* (matrixCell). This is NOT derivable from composeVariantRoute's return:
		* the composer falls back to ``clicked.route`` when the cell is missing,
		* so a phantom combo and a real one return the same string — the silent
		* sibling-axis switch the fallback causes is exactly the phantom
		* combination this check keeps OUT of the axis dropdowns.
		*
		* Patch-only variants (no ``route``) always compose — they layer onto
		* whatever cell is active, so they always exist. An unresolvable family
		* (catalog not loaded yet) also passes: without the matrix we cannot
		* positively know a cell is missing, and the served variants list is
		* itself catalog-derived — hiding is only correct on positive evidence.
		*/
		function axisCellExists(currentRoute, clicked, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			if (!clicked.route) return true;
			const fam = familyOf(currentRoute, cat);
			if (!fam) return true;
			const wants = axisWants(currentRoute, clicked, cat);
			return matrixCell(fam, wants.variant, wants.quant, cat) !== void 0;
		}
		/**
		* True when the family owns its version axis via a declared ``Variant``
		* group (Krea 2 Turbo/Raw, …). The legacy sibling-picker defers to the
		* matrix system in that case so the two never render duplicate rows
		* (2026-08-08 — one system, not two).
		*/
		function familyHasVariantAxis(routeKey, cat = catalogStore.getState().catalog ?? {
			families: {},
			models: {},
			capabilities: null,
			engine_order: null,
			quant_order: null
		}) {
			const fam = familyOf(routeKey, cat);
			const groups = fam ? cat.families?.[fam]?.variant_groups : void 0;
			return !!groups && "Variant" in groups;
		}
		var CARD_GENRES, catalogStore, _cacheTime, _CACHE_TTL_MS, _inflight$4, _bgRetryTimer;
		var init_modelCatalog = __esmMin((() => {
			init_api();
			init_catalogContract();
			init_catalogContractStore();
			init_clientStore();
			CARD_GENRES = [
				"image",
				"video",
				"audio",
				"3d",
				"motion",
				"other",
				"text"
			];
			catalogStore = createClientStore({
				catalog: null,
				loaded: false
			});
			_cacheTime = 0;
			_CACHE_TTL_MS = 3e4;
			_inflight$4 = null;
			_bgRetryTimer = null;
			ensureCatalog();
		}));
		// ../../web-kit/catalog/lib/catalogContractStore.js
		/** Wall-clock stamp for error surfaces — a once-only toast may outlive the
		*  outage that produced it, so the operator should also see WHEN it fired.
		*  24h local time, seconds resolution. */
		function _stamp() {
			return (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour12: false });
		}
		/** Sink-safe toast for the STORE report paths (audit R-S4, 2026-10-22):
		*  `contractToast` stays loud for direct callers — an unwired sink must
		*  surface — but the outcome paths themselves must never throw through
		*  their result. At cold boot the module-warm ensureCatalog can race the
		*  entry face that wires the sink; an unwired reportOk used to throw
		*  BEFORE catalogStore.setState — a healthy load rejected and every
		*  retry re-failed. The toast is lost + logged here; the record stands.
		*/
		function _reportToast(type, message, action) {
			try {
				contractToast(type, message, action);
			} catch (err) {
				console.error("[catalogContract] toast not delivered (sink unwired):", message, err);
			}
		}
		/** Retry = force re-fetch the catalog (bypasses the TTL cache), which
		*  re-validates + re-reports. Lazy import: modelCatalog imports THIS store
		*  (for CatalogContractError reporting) — a static import would be circular. */
		function retryCatalog() {
			Promise.resolve().then(() => (init_modelCatalog(), modelCatalog_exports)).then(({ loadCatalog }) => loadCatalog({ force: true })).catch((err) => {
				console.error("[catalogContract] retryCatalog failed:", err);
			});
		}
		var IDLE, _lastToastedOutage, useCatalogContractStore;
		var init_catalogContractStore = __esmMin((() => {
			init_clientStore();
			init_contractToast();
			IDLE = {
				state: "idle",
				violations: [],
				error: null
			};
			_lastToastedOutage = null;
			useCatalogContractStore = createClientStore((set, get) => ({
				record: IDLE,
				reportOk: () => {
					const wasOutage = get().record.state === "error";
					_lastToastedOutage = null;
					set({ record: {
						state: "loaded",
						violations: [],
						error: null
					} });
					if (wasOutage) _reportToast("info", `Catalog back online (at ${_stamp()}).`);
				},
				reportViolation: (violations) => {
					console.error(`[catalogContract] catalog contract violation (at ${_stamp()}):`, violations);
					set({ record: {
						state: "violation",
						violations,
						error: null
					} });
					const first = violations[0];
					_reportToast("error", `Catalog contract violation — ${first ? first.kind && first.kind !== "catalog" ? `${first.kind}: ${first.message}` : first.message : "the catalog response did not match the expected shape"} (at ${_stamp()}). Some models may be missing. Retry re-fetches the catalog.`, {
						label: "Retry",
						onClick: retryCatalog
					});
				},
				reportError: (message) => {
					const clean = message.trim();
					console.error(`[catalogContract] catalog fetch failed (at ${_stamp()}):`, clean);
					set({ record: {
						state: "error",
						violations: [],
						error: clean
					} });
					if (clean === _lastToastedOutage) return;
					_lastToastedOutage = clean;
					_reportToast("error", `Catalog unavailable — ${clean} (at ${_stamp()}). Retry re-fetches the catalog.`, {
						label: "Retry",
						onClick: retryCatalog
					});
				},
				clear: () => {
					_lastToastedOutage = null;
					set({ record: IDLE });
				}
			}));
		}));
		// ../../web-kit/catalog/lib/runStatusContract.js
		/** Validate a status payload against the ONE status-channel contract.
		* Accepts a parsed body of ANY response (200 or non-ok) — the caller
		* decides what a violation means on its branch. */
		function validateRunStatusContract(payload) {
			const violations = [];
			if (!isObj(payload)) return {
				valid: false,
				violations: [{
					field: "body",
					kind: "shape",
					message: "Status payload is not an object — this is an error body, not a contract."
				}]
			};
			if (typeof payload.run_id !== "string" || !payload.run_id) violations.push({
				field: "run_id",
				kind: "missing",
				message: "Status payload has no run_id — it cannot identify the run."
			});
			if (typeof payload.status !== "string" || !RUN_STATUSES.has(payload.status)) violations.push({
				field: "status",
				kind: "invalid",
				message: `Run-level status ${JSON.stringify(payload.status)} is not in the backend vocabulary (${[...RUN_STATUSES].join(", ")}).`
			});
			if (!Array.isArray(payload.stages)) violations.push({
				field: "stages",
				kind: "missing",
				message: "Status payload has no stages array — stage progress cannot be located."
			});
			else payload.stages.forEach((stage, i) => {
				if (!isObj(stage)) {
					violations.push({
						field: `stages.${i}`,
						kind: "shape",
						message: `Stage ${i} is not an object.`
					});
					return;
				}
				const core = [
					["id", stage.id],
					["name", stage.name],
					["index", stage.index],
					["status", stage.status]
				];
				for (const [field, value] of core) if (field === "index" ? typeof value !== "number" : typeof value !== "string") violations.push({
					field: `stages.${i}.${field}`,
					kind: "missing",
					message: `Stage ${i} has no ${field} — the stage cannot be rendered.`
				});
			});
			return {
				valid: violations.length === 0,
				violations
			};
		}
		/** True when a non-ok body carries the backend's contract-violation
		* signature (flow_status 500s: {error, run_id, violations: [...]}). */
		function hasViolationsSignature(body) {
			return isObj(body) && Array.isArray(body.violations);
		}
		var _RUN_STATUS_VALUES, RUN_STATUSES, RunStatusContractError, isObj;
		var init_runStatusContract = __esmMin((() => {
			_RUN_STATUS_VALUES = [
				"pending",
				"running",
				"completed",
				"failed",
				"stopped",
				"interrupted",
				"unknown",
				"queued"
			];
			RUN_STATUSES = new Set(_RUN_STATUS_VALUES);
			RunStatusContractError = class extends Error {
				violations;
				constructor(runId, violations) {
					super(`Run status contract violation for ${runId} (${violations.length}): ${violations[0]?.message ?? "unknown"}`);
					this.name = "RunStatusContractError";
					this.violations = violations;
				}
			};
			isObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);
		}));
		// ../../web-kit/catalog/lib/runStatusContractStore.js
		/** Re-poll the run — the toast's Retry action. Recovered → clear; still
		*  bad → re-report (a fresh toast). Lazy import: FlowProtocol pulls the
		*  whole protocol layer; the store only needs it on click. */
		function repoll(runId) {
			if (repollInFlight.has(runId)) return;
			repollInFlight.add(runId);
			Promise.resolve().then(() => (init_FlowProtocol$1(), FlowProtocol_exports$1)).then(({ pollFlowRun }) => pollFlowRun(runId, void 0, {
				maxWaitMs: 3e4,
				intervalMs: 2e3
			})).then(() => useRunStatusContractStore.getState().clear()).catch((err) => {
				console.error("[runStatusContract] repoll failed:", runId, err);
			}).finally(() => {
				repollInFlight.delete(runId);
			});
		}
		function toastVerdict(v) {
			const toast = contractToast;
			if (v.kind === "violation") {
				const first = v.violations[0]?.message ?? "the status response did not match the expected shape";
				toast("error", `Run ${v.runId}: ${v.violations.length} contract issue(s) — ${first}. Retry to re-check, or re-run the card.`, {
					label: "Retry",
					onClick: () => repoll(v.runId)
				});
			} else toast("error", `Run ${v.runId}: status channel error — ${v.message}. Retry to re-check.`, {
				label: "Retry",
				onClick: () => repoll(v.runId)
			});
		}
		var repollInFlight, useRunStatusContractStore;
		var init_runStatusContractStore = __esmMin((() => {
			init_clientStore();
			init_contractToast();
			repollInFlight = /* @__PURE__ */ new Set();
			useRunStatusContractStore = createClientStore((set) => ({
				verdict: null,
				reportViolation: (runId, violations) => {
					console.error("[runStatusContract] status channel violation:", runId, violations);
					const verdict = {
						kind: "violation",
						runId,
						violations
					};
					set({ verdict });
					toastVerdict(verdict);
				},
				reportError: (runId, message) => {
					console.error("[runStatusContract] status channel error:", runId, message);
					const verdict = {
						kind: "error",
						runId,
						message
					};
					set({ verdict });
					toastVerdict(verdict);
				},
				clear: () => set({ verdict: null })
			}));
		}));
		// ../../web-kit/catalog/lib/familyParamContract.js
		var familyParamContract_exports$1 = /* @__PURE__ */ __exportAll({
			assertParamsMatchFamilySchema: () => assertParamsMatchFamilySchema$1,
			coerceParamsToSchema: () => coerceParamsToSchema$1,
			getFamilySchema: () => getFamilySchema$1,
			isFamilySchemaCachePopulated: () => isFamilySchemaCachePopulated$1,
			loadFamilySchemas: () => loadFamilySchemas$1,
			validateModifierEntries: () => validateModifierEntries$1,
			validateParamsAgainstSchema: () => validateParamsAgainstSchema$1
		});
		/** Ingest gate (audit R-S7, 2026-10-22): a 200 body is a schema index
		*  only when every value carries a `properties` record — an error
		*  envelope or a proxy's JSON non-index must never reach _cache. This
		*  mirrors modelCatalog._ingest (validate before caching), which this
		*  loader mirrors in every other respect. */
		function isValidSchemaIndex$1(data) {
			if (typeof data !== "object" || data === null) return false;
			for (const v of Object.values(data)) if (typeof v !== "object" || v === null || typeof v.properties !== "object" || v.properties === null) return false;
			return true;
		}
		/**
		* Load ALL family param schemas in ONE fetch. Mirrors loadCatalog: module-
		* level cache, inflight dedup, idempotent. Call at boot (alongside
		* loadCatalog) so the validator never blocks on a fetch.
		*
		* Returns the cached index on subsequent calls (no refetch). Use
		* { force: true } to bypass the cache.
		*/
		async function loadFamilySchemas$1(opts) {
			if (_cache$1 && !opts?.force) return _cache$1;
			if (_inflight$3) return _inflight$3;
			_inflight$3 = (async () => {
				try {
					const data = await apiJson("/v1/flows/families/param-schemas");
					if (!isValidSchemaIndex$1(data)) throw new Error(`families/param-schemas returned a malformed body (audit R-S7) — not cached, deferring to the backend gate`);
					_cache$1 = data;
					return data;
				} finally {
					_inflight$3 = null;
				}
			})();
			return _inflight$3;
		}
		/** Sync lookup — returns the cached schema for a family, or null if the
		* cache isn't loaded yet or the family is unknown. Pure, no fetch. */
		function getFamilySchema$1(familyId) {
			if (!_cache$1) return null;
			return _cache$1[familyId] ?? null;
		}
		/** Is the schema cache POPULATED (a successful bulk fetch with ≥1
		* family)? Distinguishes "transmission worked and the family is absent"
		* (a phantom family — throw) from the cache-cold/failed branch (defer). */
		function isFamilySchemaCachePopulated$1() {
			return !!_cache$1 && Object.keys(_cache$1).length > 0;
		}
		function jsonTypeOf$1(val) {
			/* v8 ignore next -- defensive: both callers (coerceParamsToSchema,
			* validateParamsAgainstSchema) route val === null through the defaulted
			* null path BEFORE calling, so null never reaches here (2026-09-12) */
			if (val === null) return "null";
			if (Array.isArray(val)) return "array";
			const t = typeof val;
			if (t === "string") return "string";
			if (t === "boolean") return "boolean";
			if (t === "number") return Number.isInteger(val) ? "integer" : "number";
			return "object";
		}
		/**
		* Coerce a params dict to a family's schema types — the TYPED RUN BODY.
		* Canonical coercions ONLY (2026-09-05 compile-time incident: form state,
		* stale drafts and legacy editors carry strings for numbers/booleans and
		* "" for empty arrays — the class admits the canonical forms, so the
		* boundary normalizes them instead of refusing what the backend takes):
		*   - integer/number: numbers kept (integer rejects fractions); a trimmed
		*     canonical numeric string becomes Number; "" means UNSET (falls into
		*     the null path: default-or-omit — "" is NEVER 0); anything else is
		*     a violation (never NaN into the wire).
		*   - boolean: booleans kept; "true"/"false" become bool; else violation.
		*   - array: arrays kept; "" becomes [] (the unowned picker's empty
		*     serialization — the class coerces the same); a non-empty string is
		*     a violation (ambiguous — never a split-guess).
		*   - string/object: kept on exact type; anything else is a violation
		*     (never String()-collapse, never JSON.parse-guess).
		*   - null / UNSET-"": OMITTED when the field declares a default —
		*     absent rides the backend default (the class's own semantics:
		*     explicit null refuses on numerics, so the boundary must never
		*     POST a null the click gate waved through — 2026-09-06
		*     frontend-impossible incident). A null/UNSET with NO default is
		*     kept so the validator refuses it loudly. Untyped fields (the
		*     loras/mask tile bags) pass null through untouched — the class's
		*     own None-coercion owns them, and it runs on explicit values.
		*   - fields with NO declared type (the loras/mask tile bags {}): passed
		*     through untouched — the compose door owns them.
		* Returns the typed copy + violations against the TYPED values (empty =
		* the body is exactly what the class admits — the POST must send THIS
		* body, never the raw draft).
		*/
		function coerceParamsToSchema$1(schema, params, opts = {}) {
			const out = [];
			const prefix = opts.pathPrefix ? `${opts.pathPrefix}.` : "";
			const typed = {};
			const props = schema.properties ?? {};
			for (const [key, val] of Object.entries(params)) {
				const field = props[key];
				if (!field || !field.type) {
					typed[key] = val;
					continue;
				}
				const expected = field.type;
				if (val === null) {
					if ("default" in field) continue;
					typed[key] = val;
					continue;
				}
				const actual = jsonTypeOf$1(val);
				if (actual === expected) {
					typed[key] = val;
					continue;
				}
				if (expected === "number" && actual === "integer") {
					typed[key] = val;
					continue;
				}
				const coerced = coerceScalar$1(key, expected, val);
				if ("value" in coerced) {
					typed[key] = coerced.value;
					continue;
				}
				if (coerced.unset) {
					if (field && "default" in field) continue;
					typed[key] = null;
					continue;
				}
				out.push({
					path: `${prefix}${key}`,
					message: `'${key}': expected ${expected}, got ${actual}`
				});
				typed[key] = val;
			}
			return {
				params: typed,
				violations: out
			};
		}
		/** Canonical scalar coercion. ok = coerced value; unset = "" for a
		* non-string field (the value is UNSET — the caller routes it into the
		* null path); neither = refuse loudly. */
		function coerceScalar$1(_key, expected, val) {
			if (typeof val === "string") {
				const t = val.trim();
				if (t === "") {
					if (expected === "array") return {
						ok: true,
						value: []
					};
					return {
						ok: false,
						unset: true
					};
				}
				if (expected === "integer" || expected === "number") {
					const n = Number(t);
					if (!Number.isFinite(n)) return {
						ok: false,
						unset: false
					};
					if (expected === "integer" && !Number.isInteger(n)) return {
						ok: false,
						unset: false
					};
					return {
						ok: true,
						value: n
					};
				}
				if (expected === "boolean") {
					if (t === "true") return {
						ok: true,
						value: true
					};
					if (t === "false") return {
						ok: true,
						value: false
					};
					return {
						ok: false,
						unset: false
					};
				}
				return {
					ok: false,
					unset: false
				};
			}
			return {
				ok: false,
				unset: false
			};
		}
		/**
		* Validate a params dict against a family's param schema. Pure + synchronous.
		* Returns violations (empty = clean). A null for a field WITH a default is
		* treated as "use the default" (no violation) — coerce strips such nulls
		* to absent before this runs, and absent rides the backend default; the
		* tolerance here is defense-in-depth for direct callers (the boundary
		* must NEVER POST a null the class would refuse — explicit null 400s
		* on every numeric row, so coerce omits, it never forwards). A null for
		* a field WITHOUT a default IS a violation.
		*
		* WHAT IT CATCHES (the motion_constraints bug class):
		*   - TYPE mismatches: a str param sent an object/number/array.
		*   - EXTRA fields: unknown param names (additionalProperties: false).
		*   - null for NON-defaulted fields.
		*
		* WHAT IT LEAVES TO THE BACKEND (no false positives):
		*   - REQUIRED-field presence — the frontend doesn't know which keys are
		*     injected from flow.shared via the consumes axis (comfy_url, model).
		*     The backend's card phase-1 compose knows the consumes set, so it
		*     knows. The frontend defers required-checking to the hard wire gate.
		*/
		function validateParamsAgainstSchema$1(schema, params, opts = {}) {
			const out = [];
			const prefix = opts.pathPrefix ? `${opts.pathPrefix}.` : "";
			const props = schema.properties ?? {};
			if (Object.keys(props).length === 0) return out;
			for (const [key, val] of Object.entries(params)) {
				const field = props[key];
				if (!field) {
					if (schema.additionalProperties === false && !WIRE_RELAXED_KEYS$1.has(key)) out.push({
						path: `${prefix}${key}`,
						message: `unknown parameter '${key}' — not in the family signature`
					});
					continue;
				}
				if (val === null) {
					if (!("default" in field)) out.push({
						path: `${prefix}${key}`,
						message: `'${key}' is null but has no default — provide a value`
					});
					continue;
				}
				const expected = field.type;
				if (!expected) continue;
				const actual = jsonTypeOf$1(val);
				if (actual === expected) continue;
				if (expected === "number" && actual === "integer") continue;
				out.push({
					path: `${prefix}${key}`,
					message: `'${key}': expected ${expected}, got ${actual}`
				});
			}
			return out;
		}
		/**
		* Validate a stage's modifier entries against the family's declared kinds.
		* validateModifierEntries (this file) is the owner: per declared kind with a
		* param_key, params[param_key] must honor the cardinality (list kinds take
		* a list of entry dicts bounded by max_stack; scalar kinds take ONE value),
		* and each entry's keys/required/type/bounds/select-membership must match
		* the declared fields. Empty = clean; never throws. No kinds → no-op.
		*/
		function validateModifierEntries$1(kinds, params) {
			const out = [];
			if (!kinds) return out;
			for (const kind of kinds) {
				const key = kind.param_key;
				const value = params[key];
				if (value === void 0 || value === null) continue;
				const fields = kind.fields ?? [];
				if ((kind.cardinality ?? "list") === "scalar") {
					if (typeof value === "object") {
						out.push({
							path: key,
							message: `expected a single scalar value for '${kind.kind}' (cardinality='scalar'), got ${Array.isArray(value) ? "array" : "object"}`
						});
						continue;
					}
					if (fields.length > 0 && fields[0].name) checkModEntry$1(out, { [fields[0].name]: value }, fields, kind, key, kind.kind === "controlnet");
					continue;
				}
				if (!Array.isArray(value)) {
					out.push({
						path: key,
						message: `expected a list of entries for '${kind.kind}' (cardinality='list'), got ${typeof value}`
					});
					continue;
				}
				if (typeof kind.max_stack === "number" && value.length > kind.max_stack) out.push({
					path: key,
					message: `stack of ${value.length} exceeds the declared max_stack (${kind.max_stack}) for '${kind.kind}'`
				});
				const cnKind = kind.kind === "controlnet";
				for (let i = 0; i < value.length; i++) {
					const entry = value[i];
					const entryPath = `${key}[${i}]`;
					if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
						out.push({
							path: entryPath,
							message: `expected a dict entry, got ${Array.isArray(entry) ? "array" : typeof entry}`
						});
						continue;
					}
					checkModEntry$1(out, entry, fields, kind, entryPath, cnKind);
				}
			}
			return out;
		}
		function checkModEntry$1(out, entry, fields, kind, path, cnKind) {
			const declared = /* @__PURE__ */ new Map();
			for (const f of fields) if (f.name) declared.set(f.name, f);
			const allowed = /* @__PURE__ */ new Set([...declared.keys(), ...EDITOR_MOD_ENTRY_KEYS$1]);
			for (const entryKey of Object.keys(entry)) if (!allowed.has(entryKey)) out.push({
				path: `${path}.${entryKey}`,
				message: `unknown field '${entryKey}'. Declared fields: ${[...declared.keys()].sort().join(", ")}.`
			});
			const kindOptions = (kind.options ?? []).map((o) => o?.value).filter((v) => typeof v === "string");
			const hasUploadDir = Boolean(kind.upload_dir);
			for (const f of fields) {
				const name = f.name;
				const val = entry[name];
				if (!(name in entry && val !== null && val !== void 0)) {
					if (f.default === void 0 && f.type !== "image" && name !== "artifact") out.push({
						path: `${path}.${name}`,
						message: `missing required field '${name}'.`
					});
					continue;
				}
				if (f.type === "integer" || f.type === "float") {
					if (typeof val !== "number") {
						out.push({
							path: `${path}.${name}`,
							message: `expected a number, got ${typeof val}.`
						});
						continue;
					}
					if (f.type === "integer" && !Number.isInteger(val)) {
						out.push({
							path: `${path}.${name}`,
							message: `expected an integer, got ${typeof val}.`
						});
						continue;
					}
					if (typeof f.min === "number" && val < f.min) out.push({
						path: `${path}.${name}`,
						message: `value ${val} below the declared minimum ${f.min}.`
					});
					if (typeof f.max === "number" && val > f.max) out.push({
						path: `${path}.${name}`,
						message: `value ${val} above the declared maximum ${f.max}.`
					});
				} else if (f.type === "boolean") {
					if (typeof val !== "boolean") out.push({
						path: `${path}.${name}`,
						message: `expected a boolean, got ${typeof val}.`
					});
				} else if (f.type === "string") {
					if (typeof val !== "string") out.push({
						path: `${path}.${name}`,
						message: `expected a string, got ${typeof val}.`
					});
					else if (name === "id" && kindOptions.length > 0 && !hasUploadDir && !cnKind) {
						if (!kindOptions.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown adapter '${val}'. Declared: ${[...kindOptions].sort().join(", ")}.`
						});
					}
				} else if (f.type === "select") {
					if (typeof val !== "string") {
						out.push({
							path: `${path}.${name}`,
							message: `expected a string, got ${typeof val}.`
						});
						continue;
					}
					if (f.options && f.options.length > 0) {
						if (!f.options.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown option '${val}'. Allowed: ${[...f.options].sort().join(", ")}.`
						});
					} else if (kindOptions.length > 0 && !hasUploadDir && !cnKind) {
						if (!kindOptions.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown option '${val}'. Declared: ${[...kindOptions].sort().join(", ")}.`
						});
					}
				}
			}
		}
		/**
		* Pre-submit gate: resolve model → family → schema (from the ONE cache),
		* validate params, throw on any violation. Called before EVERY GPU-starting
		* fetch so the crash comes before the button press, not after a round-trip.
		*
		* Ensures the schema cache is loaded (loadFamilySchemas) on the first call,
		* then validates synchronously.
		*
		* NO SILENT DEFERS (2026-08-16): the old gate no-op'd when the model was
		* missing from the catalog or the family had no schema — silently
		* shipping UNKNOWN params to the backend and calling that "the backend's
		* backstop". That is the silent-drop class this contract exists to kill:
		*   - catalog LOADED + model missing → THROW. The picker is showing a
		*     model that DOES NOT EXIST (the original operator complaint) — the
		*     catalog is the source of truth and the model is not in it.
		*   - family resolved + no schema → THROW. The schema transmission is
		*     broken (bulk fetch dropped it); deferring would validate against
		*     NOTHING. (The workflow:* exemption died with the workflow lane —
		*     §12.2; a workflow is a plugin card with a REAL signature now.)
		* The ONE honest defer left: the catalog cache is still cold at boot
		* (nothing fetched yet — cannot resolve anything, backend gate decides).
		*/
		async function assertParamsMatchFamilySchema$1(model, params) {
			let family;
			let modifiers;
			let cat;
			try {
				const { getCachedCatalog } = await Promise.resolve().then(() => (init_lib(), lib_exports));
				cat = getCachedCatalog();
				family = cat?.models?.[model]?.family;
				modifiers = cat?.families?.[family ?? ""]?.modifiers;
			} catch {
				return params;
			}
			if (!cat) return params;
			if (!family) {
				if (cat.cards?.[model] !== void 0) return params;
				throw new Error(`Parameter validation failed — model '${model}' is not in the catalog. The picker showed a model that DOES NOT EXIST; the catalog is the source of truth and this key is not in it. (The backend wire gate would 400 the same request.)`);
			}
			try {
				await loadFamilySchemas$1();
			} catch {
				return params;
			}
			const schema = getFamilySchema$1(family);
			if (!schema) {
				if (isFamilySchemaCachePopulated$1()) throw new Error(`Parameter validation failed — family '${family}' (model '${model}') has no param schema in the populated cache — the backend does not know this family. Refusing to validate against nothing.`);
				return params;
			}
			const coerced = coerceParamsToSchema$1(schema, params);
			const violations = [...coerced.violations];
			violations.push(...validateParamsAgainstSchema$1(schema, coerced.params));
			violations.push(...validateModifierEntries$1(modifiers, params));
			if (violations.length > 0) {
				const lines = violations.map((v) => `  - ${v.path}: ${v.message}`).join("\n");
				throw new Error(`Parameter validation failed — the params do not match the '${family}' family signature. Fix before running:\n${lines}\n\n(The backend's wire gate would reject this same request with 400.)`);
			}
			return coerced.params;
		}
		var _cache$1, _inflight$3, WIRE_RELAXED_KEYS$1, EDITOR_MOD_ENTRY_KEYS$1;
		var init_familyParamContract$1 = __esmMin((() => {
			init_api();
			_cache$1 = null;
			_inflight$3 = null;
			WIRE_RELAXED_KEYS$1 = /* @__PURE__ */ new Set([
				"sampling_steps",
				"guide_scale",
				"num_frames",
				"end_image",
				"image1",
				"image2",
				"image3",
				"input_image",
				"first_frame",
				"last_frame",
				"input_glb",
				"prev_motion_artifact",
				"source_glb",
				"outfit_glb",
				"hair_glb",
				"motion_npz",
				"loras",
				"controlnets",
				"modifiers",
				"service",
				"source",
				"preset",
				"reference_audio",
				"reference_text",
				"rigged_path",
				"npz_path",
				"export_glb",
				"export_fbx",
				"export_usd",
				"export_obj",
				"detect_mode",
				"model_name",
				"t5_name",
				"vae_name"
			]);
			EDITOR_MOD_ENTRY_KEYS$1 = /* @__PURE__ */ new Set([
				"id",
				"value",
				"model",
				"preprocessor",
				"enabled",
				"source"
			]);
		}));
		// ../../web-kit/catalog/lib/cardBirth.js
		var cardBirth_exports$1 = /* @__PURE__ */ __exportAll({
			composeCard: () => composeCard$1,
			ensureDraftId: () => ensureDraftId$1
		});
		/** Mint the card doc for a start body. The doc carries the body
		*  verbatim (intent/stages/model/params become the card extras —
		*  see the drafts door, packages/estate/drafts, POST /v1/flows/drafts),
		*  so what the card shows is what the run consumed. Throws LOUDLY
		*  on any refusal — a refused compose never proceeds to a start
		*  (no silent cardless runs).
		*  @param body the raw start body (rides the compose POST verbatim)
		*  @param signal the caller's abort signal
		*  @returns the composed draft id, branded at this birth */
		async function composeCard$1(body, signal) {
			const res = await fetch("/v1/flows/drafts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
				signal
			});
			const text = await res.text();
			if (!res.ok) throw new Error(`card compose refused: HTTP ${res.status}${text ? `: ${text.slice(0, 400)}` : ""}`);
			let data;
			try {
				data = JSON.parse(text);
			} catch {
				throw new Error("card compose returned a non-JSON body");
			}
			const draftId = data.draftId;
			if (typeof draftId !== "string" || !draftId) throw new Error("card compose returned no draftId — refusing to start cardless");
			return draftIdOf(draftId);
		}
		/** The card-birth half of every run start: return the body's
		*  declared draft_id when present, else compose the card and return
		*  the minted id. Stamp the result onto the start envelope BEFORE
		*  the start fetch:
		*
		*    startBody.draft_id = await ensureDraftId(startBody, signal)
		*
		*  @param body the raw start body (its declared draft_id wins)
		*  @param signal the caller's abort signal
		*  @returns the declared-or-composed draft id, branded at this door */
		async function ensureDraftId$1(body, signal) {
			const declared = body.draft_id;
			if (typeof declared === "string" && declared !== "") return draftIdOf(declared);
			return composeCard$1(body, signal);
		}
		var init_cardBirth$1 = __esmMin((() => {
			init_benchStage();
		}));
		// ../../web-kit/catalog/lib/FlowProtocol.js
		var FlowProtocol_exports$1 = /* @__PURE__ */ __exportAll({
			assertNoParamDrops: () => assertNoParamDrops$1,
			collectNamedArtifacts: () => collectNamedArtifacts$1,
			collectStageUrls: () => collectStageUrls$1,
			describeErrorBody: () => describeErrorBody$1,
			pollFlowRun: () => pollFlowRun$1,
			runCompiledGeneration: () => runCompiledGeneration$1,
			sanitizeRevivedResult: () => sanitizeRevivedResult$1,
			setRequiredEmptyResolver: () => setRequiredEmptyResolver$1
		});
		/**
		* Extract the backend's error message from a non-2xx body for surfacing.
		*
		* Our backend always answers errors as `{"error": "..."}` — the string
		* carries REAL newlines once parsed (the wire JSON escapes them), which is
		* exactly what a multi-line flow doc parse error / validation report
		* looks like in the drilldown modal. When the body isn't JSON, or has no
		* string `error` field (proxy error page, unexpected shape), the raw text
		* is returned unchanged.
		*
		* 2026-08-10: the error path used to `slice(0, 200)` the body, which cut
		* "Validation failed: N violation(s)" reports mid-sentence — the full
		* error is now surfaced unmodified (user: "full errors in the modals").
		*/
		function describeErrorBody$1(text) {
			try {
				const parsed = JSON.parse(text);
				if (typeof parsed?.error === "string") return parsed.error;
			} catch {}
			return text;
		}
		/** Collect every artifact URL from a run status (stage.url + gallery).
		*  The FLAT list — preserves the legacy wire-by-position behavior (the
		*  primary output is always [0]). Use collectNamedArtifacts when the wire
		*  needs to address a specific named output (mask, detection, …). */
		function collectStageUrls$1(stages) {
			const urls = [];
			if (Array.isArray(stages)) for (const s of stages) {
				if (s.url) urls.push(s.url);
				if (Array.isArray(s.gallery)) {
					for (const g of s.gallery) if (g && typeof g.url === "string") urls.push(g.url);
				}
			}
			return urls;
		}
		/** Revived/stashed docs are untrusted (written by any client or session):
		*  artifacts + assetUrls must be STRING-only, or every consumer crashes
		*  (u.endsWith on undefined — motion card 2026-08-10). Filter instead of
		*  casting verbatim; callers still hard-error on structural doc junk.
		*  Missing numeric fields default so downstream guards (assetUrls.length)
		*  behave — never a null result while the result object is present. */
		function sanitizeRevivedResult$1(raw) {
			if (!raw || typeof raw !== "object") return null;
			const r = raw;
			const assetUrls = Array.isArray(r.assetUrls) ? r.assetUrls.filter((u) => typeof u === "string" && !!u) : [];
			const artifacts = {};
			if (r.artifacts && typeof r.artifacts === "object" && !Array.isArray(r.artifacts)) {
				for (const [k, v] of Object.entries(r.artifacts)) if (typeof v === "string" && v) artifacts[k] = v;
			}
			return {
				assetUrls,
				artifacts,
				metadata: r.metadata && typeof r.metadata === "object" ? r.metadata : {},
				completedAt: typeof r.completedAt === "number" ? r.completedAt : Date.now(),
				durationSec: typeof r.durationSec === "number" ? r.durationSec : 0
			};
		}
		/** Collect named artifacts from a run status → {name: URL}. The NAMED map
		*  — lets a downstream slot wire a SPECIFIC output (mask → input_mask)
		*  rather than only the primary (assetUrls[0]). Falls back to {} when the
		*  backend didn't send named_urls (legacy runs / single-output bricks). */
		function collectNamedArtifacts$1(stages) {
			const out = {};
			if (Array.isArray(stages)) {
				for (const s of stages) if (s.named_urls && typeof s.named_urls === "object") {
					for (const [name, url] of Object.entries(s.named_urls)) if (typeof url === "string" && url) out[name] = url;
				}
			}
			return out;
		}
		/**
		* Poll a flow run until terminal. Throws on error/timeout/abort.
		*
		* Terminal statuses: "completed"/"done" → success; "error"/"failed" →
		* throws with the run-level error message.
		*
		* `onTick(status)` fires after every successful poll — used by the store
		* to hydrate live KSampler step progress onto the running card BEFORE the
		* run goes terminal (so the per-card progress bar animates during the
		* run, 2026-08-08). Not fired on the terminal tick (the final status is
		* the return value).
		*/
		async function pollFlowRun$1(runId, signal, opts) {
			const maxWaitMs = opts?.maxWaitMs ?? 36e5;
			const intervalMs = opts?.intervalMs ?? 2e3;
			const started = performance.now();
			while (performance.now() - started < maxWaitMs) {
				if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
				const resp = await apiFetch(`/v1/flows/status/${runId}`, { signal });
				if (!resp.ok) {
					if (resp.status === 404) throw new Error(`Flow run ${runId} is gone — the server restarted mid-run. Re-run this card.`);
					let errorBody = null;
					try {
						errorBody = await resp.json();
					} catch {
						errorBody = null;
					}
					if (hasViolationsSignature(errorBody)) {
						const violations = errorBody.violations;
						useRunStatusContractStore.getState().reportViolation(runId, violations);
						throw new RunStatusContractError(runId, violations);
					}
					await sleep(intervalMs, signal);
					continue;
				}
				const data = await resp.json();
				const { valid, violations } = validateRunStatusContract(data);
				if (!valid) {
					useRunStatusContractStore.getState().reportViolation(runId, violations);
					throw new RunStatusContractError(runId, violations);
				}
				if (data.status === "completed") return data;
				if (data.status === "failed") {
					const detail = data.error;
					throw new Error(`Flow run ${runId} failed${detail ? `: ${detail}` : ""}`);
				}
				try {
					opts?.onTick?.(data);
				} catch (err) {
					console.error("[flow-protocol] onTick callback failed (poll continues):", err);
				}
				await sleep(intervalMs, signal);
			}
			throw new Error(`Flow run ${runId} timed out after ${Math.round(maxWaitMs / 6e4)} min`);
		}
		/** Register (or clear) the required-empty resolver. */
		function setRequiredEmptyResolver$1(fn) {
			_requiredEmptyResolver$1 = fn;
		}
		/**
		* HARD VALIDATION: no silent parameter drops in the generate request body.
		*
		* JSON.stringify silently drops `undefined` values — `{a: 1, b: undefined}`
		* serializes to `{"a":1}` with ZERO error. This is the TypeScript version
		* of the Python `**kwargs` absorb pattern: a field that was set in the form
		* state, survived into the body object, but vanishes on the wire with no
		* error, no warning. The backend receives defaults and the user sees
		* degraded output they can't diagnose.
		*
		* This function is called before EVERY GPU-starting fetch (generate,
		* startChain — the run doors) —
		* it is the universal gate. It catches:
		*   - `undefined` values (silently dropped by JSON.stringify)
		*   - `NaN` / `Infinity` (serialized as `null` — a value mutation)
		*   - `function` / `symbol` / `bigint` values (dropped or thrown by JSON)
		*   - empty string for known-critical fields (prompt, model)
		*
		* SILENT PARAMETER DROPS ARE COMPLETELY UNACCEPTABLE ANYWHERE EVER.
		*
		* @param body the request body about to be JSON.stringify'd and POST'd
		* @throws Error listing every field that would be silently dropped or mutated
		*/
		function assertNoParamDrops$1(body) {
			const dropped = [];
			const mutated = [];
			for (const [key, val] of Object.entries(body)) if (val === void 0) dropped.push(key);
			else if (typeof val === "number" && !Number.isFinite(val)) mutated.push(`${key} (NaN/Infinity → JSON serializes as null)`);
			else if (typeof val === "function" || typeof val === "symbol") dropped.push(`${key} (${typeof val} value — JSON.stringify drops it)`);
			else if (typeof val === "bigint") mutated.push(`${key} (bigint → JSON.stringify throws)`);
			if (typeof body.model === "string" && _requiredEmptyResolver$1) {
				const fields = _requiredEmptyResolver$1(body.model, body);
				for (const field of fields ?? []) {
					const v = body[field];
					if (typeof v === "string" && v.trim() === "") throw new Error(`'${field}' is empty for '${body.model}' — the model's form declares it required (the engine has no conditioning signal without it). Type it before running. (Backend semantic validator would 400 this same run.)`);
				}
			}
			if (dropped.length > 0 || mutated.length > 0) {
				const parts = [dropped.length > 0 ? `DROPPED: [${dropped.join(", ")}]` : "", mutated.length > 0 ? `MUTATED: [${mutated.join(", ")}]` : ""].filter(Boolean);
				throw new Error(`SILENT PARAMETER DROP DETECTED in generate request body — ${parts.join("; ")}. JSON.stringify would silently lose or mutate these values on the wire. SILENT PARAMETER DROPS ARE UNACCEPTABLE. Fix the caller to omit or set these fields explicitly.`);
			}
		}
		/** Append the door's 400 violation envelope ({violations: [{field,
		* message}]}) as one line per violation — a bare headline would silently
		* DROP the dotted paths (the whole point of a refusal is seeing WHICH
		* param failed). ONE construction, both run doors (compile + start). */
		function violationLines$1(text) {
			try {
				const parsed = JSON.parse(text);
				if (Array.isArray(parsed.violations)) {
					const lines = parsed.violations.map((v) => `${String(v.field ?? "?")}: ${String(v.message ?? "")}`).filter((line) => !line.endsWith(": "));
					if (lines.length > 0) return `\n${lines.join("\n")}`;
				}
			} catch {}
			return "";
		}
		async function runCompiledGeneration$1(body, signal, opts) {
			if (Array.isArray(body.loras)) {
				const { normalizeLoraEntry } = await Promise.resolve().then(() => (init_lib$1(), lib_exports$1));
				body = {
					...body,
					loras: body.loras.map((e) => e && typeof e === "object" ? normalizeLoraEntry(e) : e)
				};
			}
			assertNoParamDrops$1(body);
			let typedBody = body;
			if (typeof body.model === "string") {
				const { assertParamsMatchFamilySchema } = await Promise.resolve().then(() => (init_familyParamContract$1(), familyParamContract_exports$1));
				const paramOnly = {};
				for (const [k, v] of Object.entries(body)) {
					if (k === "model") continue;
					paramOnly[k] = v;
				}
				typedBody = {
					...await assertParamsMatchFamilySchema(body.model, paramOnly),
					model: body.model
				};
				const { ensureDraftId } = await Promise.resolve().then(() => (init_cardBirth$1(), cardBirth_exports$1));
				typedBody.draft_id = await ensureDraftId(typedBody, signal);
				const compileRes = await fetch("/v1/flows/validate", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(typedBody),
					signal
				});
				if (!compileRes.ok) {
					const text = await compileRes.text();
					throw new Error(`card failed to compile: HTTP ${compileRes.status}${text ? `: ${describeErrorBody$1(text)}` : ""}${violationLines$1(text)}`);
				}
			}
			if (typeof typedBody.draft_id !== "string" || typedBody.draft_id === "") {
				const { ensureDraftId } = await Promise.resolve().then(() => (init_cardBirth$1(), cardBirth_exports$1));
				typedBody.draft_id = await ensureDraftId(typedBody, signal);
			}
			const res = await fetch("/v1/flows/start", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(typedBody),
				signal
			});
			const text = await res.text();
			if (res.ok) {
				let data;
				try {
					data = JSON.parse(text);
				} catch {
					throw new Error(`generate failed: /v1/flows/start returned non-JSON body: ${text.slice(0, NON_JSON_BODY_CAP$1)}`);
				}
				const runId = data.run_id;
				if (typeof runId !== "string") throw new Error(`generate failed: /v1/flows/start returned no run_id: ${describeErrorBody$1(text)}`);
				try {
					opts?.onStart?.(runId);
				} catch (err) {
					console.error("[flow-protocol] onStart callback failed (run continues):", err);
				}
				const status = await pollFlowRun$1(runId, signal, {
					intervalMs: opts?.intervalMs,
					onTick: opts?.onTick
				});
				return {
					kind: "started",
					runId,
					status,
					urls: collectStageUrls$1(status.stages)
				};
			}
			throw new Error(`generate failed: HTTP ${res.status}${text ? `: ${describeErrorBody$1(text)}` : ""}${violationLines$1(text)}`);
		}
		var NON_JSON_BODY_CAP$1, _requiredEmptyResolver$1;
		var init_FlowProtocol$1 = __esmMin((() => {
			init_api();
			init_runStatusContract();
			init_runStatusContractStore();
			init_sleep();
			NON_JSON_BODY_CAP$1 = 2e3;
			_requiredEmptyResolver$1 = null;
		}));
		// ../../web-kit/catalog/lib/tagMap.js
		/** Is the value a valid TagColor? Gates untrusted JSON (localStorage,
		*  a future server payload) before it enters the store. */
		function isTagColor$1(v) {
			return typeof v === "string" && TAG_COLOR_VALUES$1.includes(v);
		}
		function slugify$1(name) {
			return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tag";
		}
		/** Generate a unique tag id from a name, appending -2, -3, … on collision. */
		function uniqueId$1(name, existing) {
			const base = slugify$1(name);
			if (!existing.has(base)) return base;
			let n = 2;
			while (existing.has(`${base}-${n}`)) n++;
			return `${base}-${n}`;
		}
		/** Cycle through the palette so consecutive new tags get distinct colors. */
		function nextColor$1(count) {
			return TAG_COLOR_VALUES$1[count % TAG_COLOR_VALUES$1.length];
		}
		/**
		* Boundary ratchet — gate untrusted JSON (localStorage OR a server payload)
		* before it enters the store. Drops any tag whose color isn't in the closed
		* enum, then rebuilds the forward index dropping orphan entries. This is the
		* store's own TagDocument validator; the server enforces the same rules
		* on PUT, but we don't trust the wire even from our own server
		* — defense in depth.
		*/
		function validateDocument$1(parsed) {
			const empty = {
				tags: {},
				map: {}
			};
			if (!parsed) return empty;
			const tags = {};
			for (const [id, def] of Object.entries(parsed.tags ?? {})) if (def && typeof def.name === "string" && isTagColor$1(def.color)) tags[id] = {
				id,
				name: def.name,
				color: def.color
			};
			const knownIds = new Set(Object.keys(tags));
			const map = {};
			for (const [key, ids] of Object.entries(parsed.map ?? {})) if (Array.isArray(ids)) {
				const clean = ids.filter((id) => typeof id === "string" && knownIds.has(id));
				if (clean.length > 0) map[key] = clean;
			}
			return {
				tags,
				map
			};
		}
		function loadPersisted$1() {
			if (typeof localStorage === "undefined") return {
				tags: {},
				map: {}
			};
			try {
				const raw = localStorage.getItem(STORAGE_KEY$1);
				if (!raw) return {
					tags: {},
					map: {}
				};
				return validateDocument$1(JSON.parse(raw));
			} catch {
				return {
					tags: {},
					map: {}
				};
			}
		}
		/**
		* Write-through to localStorage (synchronous cache) + schedule a debounced
		* server PUT. Called from every mutation action. The localStorage write is
		* unconditional (offline fallback stays fresh); the server PUT is gated by
		* `serverSyncEnabled`. Failures are swallowed (the local state is still
		* valid; the next successful mutation retries).
		*/
		function scheduleSync$1(data) {
			try {
				localStorage.setItem(STORAGE_KEY$1, JSON.stringify({
					tags: data.tags,
					map: data.map
				}));
			} catch {}
			retryTagSyncAfterFault$1();
			if (!serverSyncEnabled$1 || typeof fetch === "undefined") return;
			if (syncTimer$1) clearTimeout(syncTimer$1);
			syncTimer$1 = setTimeout(() => {
				syncTimer$1 = null;
				apiFetch("/v1/tags", {
					method: "PUT",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						tags: data.tags,
						map: data.map
					})
				}).catch((e) => {
					console.warn("[tagMap] server sync failed:", e);
				});
			}, SYNC_DEBOUNCE_MS$1);
		}
		async function initTagSync$1() {
			if (serverSyncEnabled$1) return;
			if (typeof fetch === "undefined") return;
			try {
				const res = await apiFetch("/v1/tags");
				if (!res.ok) {
					console.warn(`[tagMap] initTagSync got ${res.status} (not offline) — pushes deferred, will retry on next mutation`);
					_retrySyncOnNextMutation$1 = true;
					return;
				}
				const doc = validateDocument$1(await res.json());
				useTagMap$1.setState({
					tags: doc.tags,
					map: doc.map
				});
				serverSyncEnabled$1 = true;
			} catch {}
		}
		/** R-S9: called from the mutation path — retries the server sync exactly
		*  once after a transient boot fault, so the session's pushes resume
		*  without waiting for a reload. Server-canonical wholesale replace is
		*  NOT taken here (local edits may be newer); the debounced PUT after
		*  the next mutation reconciles the server copy. */
		async function retryTagSyncAfterFault$1() {
			if (serverSyncEnabled$1 || !_retrySyncOnNextMutation$1) return;
			_retrySyncOnNextMutation$1 = false;
			try {
				const res = await apiFetch("/v1/tags");
				if (!res.ok) {
					console.warn(`[tagMap] retryTagSync still ${res.status} — pushes stay off this session`);
					return;
				}
				serverSyncEnabled$1 = true;
				const { tags, map } = useTagMap$1.getState();
				scheduleSync$1({
					tags,
					map
				});
			} catch {}
		}
		/** Read tagsOf without a React subscription. The useListFilter accessor uses
		*  this so the filter flow doesn't need to re-subscribe on every item. */
		function tagsOf$1(key) {
			return useTagMap$1.getState().map[key] ?? [];
		}
		var TagColor$1, TAG_COLOR_VALUES$1, TAG_COLOR_META$1, STORAGE_KEY$1, SYNC_DEBOUNCE_MS$1, serverSyncEnabled$1, syncTimer$1, _retrySyncOnNextMutation$1, initial$1, tagMapActions$1, useTagMap$1;
		var init_tagMap$1 = __esmMin((() => {
			init_clientStore();
			init_api();
			TagColor$1 = {
				brand: "brand",
				sky: "sky",
				violet: "violet",
				rose: "rose",
				emerald: "emerald",
				amber: "amber",
				cyan: "cyan"
			};
			TAG_COLOR_VALUES$1 = Object.values(TagColor$1);
			TAG_COLOR_META$1 = {
				brand: {
					dot: "bg-brand",
					pill: "border-brand/30 bg-brand/10 text-brand"
				},
				sky: {
					dot: "bg-sky-500",
					pill: "border-sky-500/30 bg-sky-500/10 text-sky-400"
				},
				violet: {
					dot: "bg-violet-500",
					pill: "border-violet-500/30 bg-violet-500/10 text-violet-400"
				},
				rose: {
					dot: "bg-rose-500",
					pill: "border-rose-500/30 bg-rose-500/10 text-rose-400"
				},
				emerald: {
					dot: "bg-emerald-500",
					pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
				},
				amber: {
					dot: "bg-amber-500",
					pill: "border-amber-500/30 bg-amber-500/10 text-amber-400"
				},
				cyan: {
					dot: "bg-cyan-500",
					pill: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
				}
			};
			STORAGE_KEY$1 = "melite:tag-map:v1";
			SYNC_DEBOUNCE_MS$1 = 500;
			serverSyncEnabled$1 = false;
			syncTimer$1 = null;
			_retrySyncOnNextMutation$1 = false;
			initial$1 = loadPersisted$1();
			tagMapActions$1 = (set, get) => ({
				createTag: (name, color) => {
					const trimmed = name.trim();
					if (!trimmed) return "";
					const id = uniqueId$1(trimmed, new Set(Object.keys(get().tags)));
					const c = color ?? nextColor$1(Object.keys(get().tags).length);
					set((s) => {
						const tags = {
							...s.tags,
							[id]: {
								id,
								name: trimmed,
								color: c
							}
						};
						scheduleSync$1({
							tags,
							map: s.map
						});
						return { tags };
					});
					return id;
				},
				renameTag: (id, name) => {
					const trimmed = name.trim();
					if (!trimmed) return;
					set((s) => {
						const def = s.tags[id];
						if (!def) return s;
						const tags = {
							...s.tags,
							[id]: {
								...def,
								name: trimmed
							}
						};
						scheduleSync$1({
							tags,
							map: s.map
						});
						return { tags };
					});
				},
				recolorTag: (id, color) => {
					if (!isTagColor$1(color)) return;
					set((s) => {
						const def = s.tags[id];
						if (!def) return s;
						const tags = {
							...s.tags,
							[id]: {
								...def,
								color
							}
						};
						scheduleSync$1({
							tags,
							map: s.map
						});
						return { tags };
					});
				},
				deleteTag: (id) => {
					set((s) => {
						if (!s.tags[id]) return s;
						const tags = { ...s.tags };
						delete tags[id];
						const map = {};
						for (const [key, ids] of Object.entries(s.map)) {
							const filtered = ids.filter((t) => t !== id);
							if (filtered.length > 0) map[key] = filtered;
						}
						scheduleSync$1({
							tags,
							map
						});
						return {
							tags,
							map
						};
					});
				},
				setItemTags: (key, tagIds) => {
					const known = new Set(Object.keys(get().tags));
					const clean = [...new Set(tagIds)].filter((id) => known.has(id));
					set((s) => {
						const map = { ...s.map };
						if (clean.length > 0) map[key] = clean;
						else delete map[key];
						scheduleSync$1({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				addTagToItem: (key, tagId) => {
					if (!get().tags[tagId]) return;
					set((s) => {
						const current = s.map[key] ?? [];
						if (current.includes(tagId)) return s;
						const map = {
							...s.map,
							[key]: [...current, tagId]
						};
						scheduleSync$1({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				removeTagFromItem: (key, tagId) => {
					set((s) => {
						const current = s.map[key];
						if (!current || !current.includes(tagId)) return s;
						const next = current.filter((t) => t !== tagId);
						const map = { ...s.map };
						if (next.length > 0) map[key] = next;
						else delete map[key];
						scheduleSync$1({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				tagsOf: (key) => get().map[key] ?? [],
				hasTag: (key, tagId) => (get().map[key] ?? []).includes(tagId)
			});
			useTagMap$1 = createClientStore((set, get) => ({
				...tagMapActions$1(set, get),
				tags: initial$1.tags,
				map: initial$1.map
			}));
		}));
		// ../../web-kit/catalog/lib/serviceForms.js
		async function loadForms$1(opts) {
			if (Object.keys(formsStore$1.getState().cache).length > 0 && !opts?.force) return formsStore$1.getState().cache;
			if (_inflight$2) return _inflight$2;
			_inflight$2 = (async () => {
				try {
					const res = await apiFetch("/v1/forms");
					if (!res.ok) {
						console.warn("[serviceForms] /v1/forms failed:", res.status);
						return formsStore$1.getState().cache;
					}
					const forms = (await res.json())?.forms;
					if (typeof forms !== "object" || forms === null || Array.isArray(forms)) {
						console.warn("[serviceForms] /v1/forms 200 with malformed body — keeping cache");
						return formsStore$1.getState().cache;
					}
					formsStore$1.setState({ cache: forms });
					return formsStore$1.getState().cache;
				} catch (e) {
					console.warn("[serviceForms] fetch error:", e);
					return formsStore$1.getState().cache;
				} finally {
					_inflight$2 = null;
				}
			})();
			return _inflight$2;
		}
		function getCachedForms$1() {
			return formsStore$1.getState().cache;
		}
		function subscribeForms$1(fn) {
			return formsStore$1.subscribe(() => {
				fn();
			});
		}
		/**
		* Reverse-lookup: given a sidebar_key (the value the rest of the app calls
		* `selectedService`), return the form-tag it belongs to. This is THE
		* primitive that drives every render decision in GenerateFormBody.
		*/
		function formForSidebarKey$1(sidebarKey, forms = formsStore$1.getState().cache) {
			for (const [formTag, entry] of Object.entries(forms)) if (entry.sidebar_key === sidebarKey) return formTag;
		}
		/**
		* Check whether the given sidebar_key belongs to the given form-tag.
		* Internal — the convenience predicates below are the public API.
		*/
		function isForm$1(sidebarKey, formTag, forms = formsStore$1.getState().cache) {
			return forms[formTag]?.sidebar_key === sidebarKey;
		}
		/** True if the sidebar_key belongs to ANY of the given form-tags. */
		function isInAnyForm$1(sidebarKey, formTags, forms = formsStore$1.getState().cache) {
			return formTags.some((t) => isForm$1(sidebarKey, t, forms));
		}
		/**
		* True if the sidebar_key belongs to any audio-genre form-tag.
		* (form_tts, form_voice, form_voice_studio, form_music, form_sound)
		*/
		function isAudioForm$1(sidebarKey, forms = formsStore$1.getState().cache) {
			return isInAnyForm$1(sidebarKey, [
				"form_tts",
				"form_voice",
				"form_voice_studio",
				"form_music",
				"form_sound"
			], forms);
		}
		/**
		* The ordered sidebar rows from a forms payload (§16 C-RAIL: /v1/forms is
		* rail-derived and carries `order`). Grouped by genre, sorted by
		* (order ?? Infinity, label) within the group — the entry's plugin-
		* declared order is the law; entries without one (legacy payloads) sort
		* last, label-alphabetical. Pure: the sidebar + tests share ONE item
		* builder, no drift between render and pin.
		*/
		function formSidebarItems$1(forms) {
			const out = {};
			for (const d of Object.values(forms)) {
				const genre = d.genre;
				const key = d.sidebar_key;
				if (!genre || !key) continue;
				const order = typeof d.order === "number" ? d.order : Infinity;
				(out[genre] ??= []).push({
					name: key,
					label: d.label || key,
					genre,
					order
				});
			}
			for (const items of Object.values(out)) items.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
			return out;
		}
		var formsStore$1, _inflight$2, isTtsForm$1, isVoiceForm$1, isVoiceStudioForm$1, isMusicForm$1, isGenerateForm$1, isEditForm$1;
		var init_serviceForms$1 = __esmMin((() => {
			init_api();
			init_clientStore();
			formsStore$1 = createClientStore({ cache: {} });
			_inflight$2 = null;
			isTtsForm$1 = (k) => isForm$1(k, "form_tts");
			isVoiceForm$1 = (k) => isForm$1(k, "form_voice");
			isVoiceStudioForm$1 = (k) => isForm$1(k, "form_voice_studio");
			isMusicForm$1 = (k) => isForm$1(k, "form_music");
			isGenerateForm$1 = (k) => isForm$1(k, "form_generate");
			isEditForm$1 = (k) => isForm$1(k, "form_edit");
		}));
		// ../../web-kit/catalog/lib/waveform-peaks.js
		/** Compute min/max peaks for a single channel of PCM data.
		*  Exported for unit testing. */
		function computeMinMaxPeaks$1(data, numBuckets) {
			if (numBuckets <= 0 || data.length === 0) return [];
			const out = new Array(numBuckets);
			const blockSize = data.length / numBuckets;
			for (let i = 0; i < numBuckets; i++) {
				const start = Math.floor(i * blockSize);
				const end = Math.min(data.length, Math.floor((i + 1) * blockSize));
				let min = 0;
				let max = 0;
				for (let j = start; j < end; j++) {
					const v = data[j];
					if (v < min) min = v;
					if (v > max) max = v;
				}
				out[i] = {
					min,
					max
				};
			}
			return out;
		}
		/** Build all three LODs from raw PCM data. */
		function computeWaveformLODs$1(data) {
			return {
				low: computeMinMaxPeaks$1(data, LOD_BUCKETS$1.low),
				med: computeMinMaxPeaks$1(data, LOD_BUCKETS$1.med),
				high: computeMinMaxPeaks$1(data, LOD_BUCKETS$1.high)
			};
		}
		/** Pick the LOD whose bucket count best matches the available pixels.
		*  When pixelsAvailable is small, low; when huge, high. The threshold
		*  is the midpoint (geometric mean) between adjacent LODs. */
		function selectLOD$1(pixelsAvailable) {
			if (pixelsAvailable <= 0) return "low";
			if (pixelsAvailable < Math.sqrt(LOD_BUCKETS$1.low * LOD_BUCKETS$1.med)) return "low";
			if (pixelsAvailable < Math.sqrt(LOD_BUCKETS$1.med * LOD_BUCKETS$1.high)) return "med";
			return "high";
		}
		/** Resample a min/max peak array to a target output width by picking
		*  contiguous source buckets per output pixel (or aggregating when
		*  upscaling is needed). Returns a new array of length `targetWidth`. */
		function resampleForWidth$1(peaks, targetWidth) {
			if (targetWidth <= 0) return [];
			if (peaks.length === 0) return Array.from({ length: targetWidth }, () => ({
				min: 0,
				max: 0
			}));
			const out = new Array(targetWidth);
			if (peaks.length >= targetWidth) {
				const ratio = peaks.length / targetWidth;
				for (let i = 0; i < targetWidth; i++) {
					const start = Math.floor(i * ratio);
					const end = Math.min(peaks.length, Math.floor((i + 1) * ratio));
					let min = 0;
					let max = 0;
					for (let j = start; j < end; j++) {
						if (peaks[j].min < min) min = peaks[j].min;
						if (peaks[j].max > max) max = peaks[j].max;
					}
					out[i] = {
						min,
						max
					};
				}
			} else for (let i = 0; i < targetWidth; i++) {
				const src = peaks[Math.min(peaks.length - 1, Math.floor(i * peaks.length / targetWidth))];
				out[i] = {
					min: src.min,
					max: src.max
				};
			}
			return out;
		}
		/** Convenience: pick the right LOD + resample to exactly `width` pixels. */
		function getPeaksForWidth$1(cache, width) {
			return resampleForWidth$1(cache[selectLOD$1(width)], width);
		}
		/** The audio-cue draw path (E3.14 READ side, seated 2026-10-26): the
		*  bars a cue surface paints at a given pixel width — the module's
		*  documented consumer, riding the store's own cue shape.
		*
		*  The LOD cache is the truth whenever it exists: the legacy
		*  200-bucket max-amplitude array is NEVER read behind a cache — it
		*  carries no min (the waveform's asymmetry is lost) and no zoom
		*  detail to select. A cache-less legacy cue (persisted before
		*  E3.14) lifts its array into symmetric min/max bars at the asked
		*  width — honest about its resolution. A cue with neither has no
		*  truth to draw; the caller paints the placeholder. */
		function cuePeaksForWidth$1(cue, width) {
			if (cue.waveformPeaksLOD) return getPeaksForWidth$1(cue.waveformPeaksLOD, width);
			const legacy = cue.waveformPeaks;
			if (legacy && legacy.length > 0) return resampleForWidth$1(legacy.map((p) => ({
				min: -p,
				max: p
			})), width);
			return [];
		}
		/** Decode an audio URL into legacy + LOD waveform peaks.
		*
		*  Returns null on any failure (fetch error, decode error, etc.).
		*  The caller should treat null as "use the sine-wave placeholder". */
		async function decodeAudioPeaks$1(url) {
			let ctx = null;
			try {
				ctx = new AudioContext();
				const buf = await (await fetch(url)).arrayBuffer();
				const audio = await ctx.decodeAudioData(buf);
				const raw = audio.getChannelData(0);
				const samplesPerPeak = Math.max(1, Math.floor(raw.length / 80));
				const legacyPeaks = [];
				for (let i = 0; i < 80; i++) {
					let max = 0;
					for (let j = 0; j < samplesPerPeak; j++) {
						const val = Math.abs(raw[i * samplesPerPeak + j] || 0);
						if (val > max) max = val;
					}
					legacyPeaks.push(max);
				}
				const lod = computeWaveformLODs$1(raw);
				return {
					duration: audio.duration,
					legacyPeaks,
					lod
				};
			} catch (e) {
				console.error("[waveform-peaks] decodeAudioPeaks failed — falling back to the placeholder:", e);
				return null;
			} finally {
				if (ctx) Promise.resolve(ctx.close()).catch((e) => {
					console.error("[waveform-peaks] AudioContext close failed:", e);
				});
			}
		}
		var LOD_BUCKETS$1, LOD_ORDER$1;
		var init_waveform_peaks$1 = __esmMin((() => {
			LOD_BUCKETS$1 = {
				low: 100,
				med: 500,
				high: 2e3
			};
			LOD_ORDER$1 = [
				"low",
				"med",
				"high"
			];
		}));
		// ../../web-kit/catalog/lib/enhance.js
		/**
		* The card's model picker source (2026-09-06): the LIVE route list
		* off the proof route — never a restated copy. Null when this
		* editor is NOT under a DSH host (no picker renders).
		*/
		async function fetchEnhanceRoutes$1(signal) {
			let res;
			try {
				res = await apiFetch(externalUrl("/melite-tools/catalog"), {
					method: "GET",
					signal
				});
			} catch (e) {
				console.error("[enhance] fetchEnhanceRoutes fetch failed (picker hidden):", e);
				return null;
			}
			if (!res.ok) {
				console.error(`[enhance] fetchEnhanceRoutes non-ok ${res.status} (picker hidden)`);
				return null;
			}
			try {
				const data = await res.json();
				if (!Array.isArray(data.llmRoutes)) {
					console.error("[enhance] fetchEnhanceRoutes body carried no llmRoutes array (picker hidden)");
					return null;
				}
				const routes = data.llmRoutes.filter((r) => typeof r === "string" && r.length > 0);
				return routes.length > 0 ? routes : null;
			} catch (e) {
				console.error("[enhance] fetchEnhanceRoutes body parse failed (picker hidden):", e);
				return null;
			}
		}
		/** Normalize a display/model name for matching: lowercase, keep
		* alphanumerics and dots ("GLM 4.7" / "glm-4.7" → "glm4.7"). */
		function normName$1(s) {
			return s.toLowerCase().replace(/[^a-z0-9.]/g, "");
		}
		/** Is this editor embedded under the DSH GUI (same-origin parent)?
		* Standalone → false (no picker exists; the host default serves). */
		function isEmbedded$1() {
			try {
				return window.parent !== window;
			} catch {
				return false;
			}
		}
		/**
		* Parse the picker trigger's aria-label (the LIVE-PROBED contract,
		* 2026-09-06: `Select model, current <NAME>, reasoning effort <E>`).
		* Returns the model display name, or null when the label doesn't
		* carry a current selection.
		*/
		function parsePickerAria$1(label) {
			const m = /select model,\s*current\s+(.+?)(?:,\s*reasoning|$)/i.exec(label);
			if (!m) return null;
			const name = m[1].trim();
			return name.length > 0 ? name : null;
		}
		/**
		* Read the GUI picker's CURRENT selection from the parent page
		* (2026-09-06, operator order: the button auto-follows the model I
		* have selected). The card iframe is same-origin with the DSH GUI.
		* Anchor (live-probed on the deployed build): the trigger button's
		* aria-label "Select model, current <NAME>, reasoning effort …" —
		* an accessible contract, not a CSS-module hash (the `*modelName*`
		* class probe found ZERO elements on the real page). Fallback: the
		* trigger's `*triggerLabel*` span text. Standalone/cross-origin →
		* null (host default serves).
		*/
		function readPickerModel$1() {
			try {
				const parent = window.parent;
				if (!parent || parent === window) return null;
				const doc = parent.document;
				if (!doc) return null;
				for (const btn of Array.from(doc.querySelectorAll("button[aria-label]"))) {
					const name = parsePickerAria$1(btn.getAttribute("aria-label") ?? "");
					if (name) return name;
				}
				const labels = Array.from(doc.querySelectorAll("[class*=\"triggerLabel\"]")).filter((el) => (el.textContent ?? "").trim().length > 0 && el.getClientRects().length > 0);
				const last = labels[labels.length - 1];
				return last ? last.textContent.trim() : null;
			} catch {
				return null;
			}
		}
		/**
		* Map the picker's display name onto one LIVE route
		* ("provider/model"). Exact normalized model equality first, then a
		* unique prefix ("Muse Spark" → muse-spark-1.3-contributor).
		* Ambiguous or unmatched → null (never a guess).
		*/
		function resolvePickerRoute$1(routes, pick) {
			const want = normName$1(pick);
			if (want.length === 0) return null;
			const models = routes.map((r) => {
				const i = r.indexOf("/");
				return {
					route: r,
					model: normName$1(i >= 0 ? r.slice(i + 1) : r)
				};
			});
			const exact = models.filter((m) => m.model === want);
			if (exact.length === 1) return exact[0].route;
			if (exact.length > 1) return null;
			const prefix = models.filter((m) => m.model.startsWith(want));
			if (prefix.length === 1) return prefix[0].route;
			return null;
		}
		/**
		* THE DeepSeek-harness door (2026-08-22): POST /melite-tools/enhance on the DSH
		* host — same origin from the chat embed — completes the enhancement with the
		* harness's OWN model (ctx.llm). NO keystore key involved, so inside the GUI
		* the Enhance button can never answer "no model". Returns null when this
		* editor is NOT running under the DSH host (standalone dev :5173 — the
		* route isn't there; Vite SPA-fallbacks answer HTML), letting the caller use
		* the keystore flow.
		*/
		async function enhanceViaHarness$1(systemPrompt, prompt, llm, signal) {
			let res;
			try {
				res = await apiFetch(externalUrl("/melite-tools/enhance"), {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					signal,
					body: JSON.stringify({
						system_prompt: systemPrompt,
						prompt,
						...llm !== void 0 && llm.length > 0 ? { llm } : {}
					})
				});
			} catch (e) {
				console.error("[enhance] enhance fetch failed (folding to the no-door verdict):", e);
				return null;
			}
			const text = await res.text();
			let data;
			try {
				data = JSON.parse(text);
			} catch {
				console.error(`[enhance] enhance answered non-JSON (status ${res.status}, body ${text.slice(0, 120)})`);
				if (!res.ok && isEmbedded$1()) {
					const err = /* @__PURE__ */ new Error(`Enhancement unavailable right now (the app host answered ${res.status} with a non-JSON body — likely transient; retry)`);
					err.name = "EnhanceTransientError";
					throw err;
				}
				return null;
			}
			if (typeof data.error === "string" && data.error.length > 0) throw new Error(`Enhancement failed (${res.status}): ${data.error.slice(0, 200)}`);
			if (!res.ok) {
				console.error(`[enhance] enhance answered JSON but not-ok ${res.status} with no error field`);
				if (isEmbedded$1()) {
					const err = /* @__PURE__ */ new Error(`Enhancement unavailable right now (the app host answered ${res.status}; likely transient — retry)`);
					err.name = "EnhanceTransientError";
					throw err;
				}
				return null;
			}
			const positive = String(data.positive ?? "").trim();
			const negative = String(data.negative ?? "").trim();
			if (!positive) {
				console.error(`[enhance] enhance answered ok but carried no positive prompt (via ${typeof data.via === "string" ? data.via : "?"})`);
				return null;
			}
			return {
				positive,
				negative,
				via: typeof data.via === "string" && data.via.length > 0 ? data.via : "?"
			};
		}
		async function enhancePrompt$1(systemPrompt, prompt, llm, signal) {
			const harnessed = await enhanceViaHarness$1(systemPrompt, prompt, llm, signal);
			if (harnessed !== null) return harnessed;
			throw new Error("Prompt enhance runs inside the DeepSeek app (/melite-tools/enhance not answered here)");
		}
		/**
		* AGENT ENHANCE (2026-08-22) — the ✦ Agent Enhance button's wire.
		* POST /melite-tools/enhance {model, prompt} on the DSH host: the agent
		* system's orchestration core sweeps EVERY declared enhance field of the
		* model (each with its own recipe) over the harness model in one press and
		* returns results keyed by field name. NO keystore key involved. Requires
		* the DSH app — standalone editors get an honest error.
		*/
		async function agentEnhance$1(model, prompt, temperature, llm, signal) {
			const res = await apiFetch(externalUrl("/melite-tools/enhance"), {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal,
				body: JSON.stringify({
					model,
					prompt,
					...temperature !== void 0 ? { temperature } : {},
					...llm !== void 0 && llm.length > 0 ? { llm } : {}
				})
			});
			if (!res.ok) {
				const body = await res.text();
				let msg = body.slice(0, 200);
				try {
					const parsed = JSON.parse(body);
					if (typeof parsed.error === "string") msg = parsed.error;
				} catch {
					msg = "Agent Enhance runs inside the DeepSeek app — use Enhance here.";
				}
				throw new Error(`Agent Enhance failed (${res.status}): ${msg}`);
			}
			const data = await res.json();
			const results = {};
			for (const [field, v] of Object.entries(data.results ?? {})) results[field] = {
				positive: String(v?.positive ?? "").trim(),
				negative: String(v?.negative ?? "").trim(),
				via: typeof v?.via === "string" && v.via.length > 0 ? v.via : "?"
			};
			return results;
		}
		var init_enhance$1 = __esmMin((() => {
			init_api();
		}));
		// ../../web-kit/catalog/lib/cardLlm.js
		/** Read the preferred card LLM route ("provider/model"), if set. */
		function getCardLlm$1() {
			try {
				const v = window.localStorage.getItem(CARD_LLM_KEY$1);
				return typeof v === "string" && v.length > 0 ? v : null;
			} catch {
				return null;
			}
		}
		/** Set (or clear, with null) the preferred card LLM route. */
		function setCardLlm$1(route) {
			try {
				if (route === null || route.length === 0) window.localStorage.removeItem(CARD_LLM_KEY$1);
				else window.localStorage.setItem(CARD_LLM_KEY$1, route);
			} catch {}
		}
		/**
		* The `llm` argument shape the enhance wire takes: undefined when
		* unset (Auto — the server resolves its preference chain).
		*/
		function cardLlmArg$1() {
			return getCardLlm$1() ?? void 0;
		}
		var CARD_LLM_KEY$1;
		var init_cardLlm$1 = __esmMin((() => {
			CARD_LLM_KEY$1 = "melite:card-llm:v1";
		}));
		// ../../web-kit/catalog/lib/familyAuthorship.js
		/** Fold runs into per-family authorship. Only runs that CARRY an
		*  artifact count (the fold's done family: done, cached, reused —
		*  the estate settles success as "completed", which the old raw
		*  `!== "done"` compare never matched, so every real run's
		*  join read "never"). Running / interrupted / stopped runs
		*  haven't produced anything yet. Runs with no families field
		*  (sidecars predating the join) or a family-less brick contribute
		*  nothing (backward compatible by construction). */
		function familyAuthorship$1(runs) {
			const out = {};
			for (const run of runs) {
				const folded = statusOrPendingOf(run.status ?? "");
				if (folded !== "done" && folded !== "cached" && folded !== "reused") continue;
				const fams = run.families ?? [];
				if (fams.length === 0) continue;
				const at = typeof run.created_at === "number" ? run.created_at * 1e3 : 0;
				const seen = /* @__PURE__ */ new Set();
				for (const f of fams) {
					if (!f || seen.has(f)) continue;
					seen.add(f);
					const cur = out[f];
					if (cur) {
						cur.count += 1;
						if (at > cur.lastRunAt) cur.lastRunAt = at;
					} else out[f] = {
						count: 1,
						lastRunAt: at
					};
				}
			}
			return out;
		}
		/** Compact relative time for the tile title — "just now", "5m ago",
		*  "3h ago", "2d ago", then a short date. Pure; no i18n in scope. */
		function formatLastRun$1(at) {
			if (!at) return "never";
			const diff = Date.now() - at;
			if (diff < 6e4) return "just now";
			if (diff < 36e5) return `${Math.floor(diff / 6e4)}m ago`;
			if (diff < 864e5) return `${Math.floor(diff / 36e5)}h ago`;
			if (diff < 6048e5) return `${Math.floor(diff / 864e5)}d ago`;
			return new Date(at).toLocaleDateString();
		}
		var init_familyAuthorship$1 = __esmMin((() => {
			init_stageView();
		}));
		// ../../web-kit/catalog/lib/index.js
		var lib_exports = /* @__PURE__ */ __exportAll({
			CARD_LLM_KEY: () => CARD_LLM_KEY$1,
			CatalogContractError: () => CatalogContractError,
			LOD_BUCKETS: () => LOD_BUCKETS$1,
			LOD_ORDER: () => LOD_ORDER$1,
			RUN_STATUSES: () => RUN_STATUSES,
			RunStatusContractError: () => RunStatusContractError,
			TAG_COLOR_META: () => TAG_COLOR_META$1,
			TAG_COLOR_VALUES: () => TAG_COLOR_VALUES$1,
			TagColor: () => TagColor$1,
			activeVariantForRoute: () => activeVariantForRoute,
			agentEnhance: () => agentEnhance$1,
			apiFetch: () => apiFetch,
			apiJson: () => apiJson,
			assertNoParamDrops: () => assertNoParamDrops$1,
			assertParamsMatchFamilySchema: () => assertParamsMatchFamilySchema$1,
			axisCellExists: () => axisCellExists,
			canvasDefaultModel: () => canvasDefaultModel,
			cardLlmArg: () => cardLlmArg$1,
			coerceParamsToSchema: () => coerceParamsToSchema$1,
			collectNamedArtifacts: () => collectNamedArtifacts$1,
			collectStageUrls: () => collectStageUrls$1,
			composeCard: () => composeCard$1,
			composeVariantRoute: () => composeVariantRoute,
			computeMinMaxPeaks: () => computeMinMaxPeaks$1,
			computeWaveformLODs: () => computeWaveformLODs$1,
			contractToast: () => contractToast,
			controlnetTypesOf: () => controlnetTypesOf,
			cuePeaksForWidth: () => cuePeaksForWidth$1,
			decodeAudioPeaks: () => decodeAudioPeaks$1,
			describeErrorBody: () => describeErrorBody$1,
			dropdownModels: () => dropdownModels,
			enhancePrompt: () => enhancePrompt$1,
			ensureCatalog: () => ensureCatalog,
			ensureDraftId: () => ensureDraftId$1,
			externalUrl: () => externalUrl,
			familiesForForm: () => familiesForForm,
			familyAccepts: () => familyAccepts,
			familyAuthorship: () => familyAuthorship$1,
			familyCardSummary: () => familyCardSummary,
			familyConditioning: () => familyConditioning,
			familyGenre: () => familyGenre,
			familyHasVariantAxis: () => familyHasVariantAxis,
			familyLabel: () => familyLabel,
			familyOf: () => familyOf,
			familyOptionalOutputs: () => familyOptionalOutputs,
			familyPrimaryRoute: () => familyPrimaryRoute,
			familyTransformMatrix: () => familyTransformMatrix,
			fetchEnhanceRoutes: () => fetchEnhanceRoutes$1,
			formForSidebarKey: () => formForSidebarKey$1,
			formOf: () => formOf,
			formSidebarItems: () => formSidebarItems$1,
			formatLastRun: () => formatLastRun$1,
			getBackendState: () => getBackendState,
			getCachedCatalog: () => getCachedCatalog,
			getCachedForms: () => getCachedForms$1,
			getCardLlm: () => getCardLlm$1,
			getFamilySchema: () => getFamilySchema$1,
			getPeaksForWidth: () => getPeaksForWidth$1,
			hasViolationsSignature: () => hasViolationsSignature,
			hiddenFromDropdown: () => hiddenFromDropdown,
			initTagSync: () => initTagSync$1,
			isAudioForm: () => isAudioForm$1,
			isCatalogLoaded: () => isCatalogLoaded,
			isEditForm: () => isEditForm$1,
			isEmbedded: () => isEmbedded$1,
			isFamilySchemaCachePopulated: () => isFamilySchemaCachePopulated$1,
			isGenerateForm: () => isGenerateForm$1,
			isMusicForm: () => isMusicForm$1,
			isTagColor: () => isTagColor$1,
			isTtsForm: () => isTtsForm$1,
			isVoiceForm: () => isVoiceForm$1,
			isVoiceStudioForm: () => isVoiceStudioForm$1,
			loadCatalog: () => loadCatalog,
			loadFamilySchemas: () => loadFamilySchemas$1,
			loadForms: () => loadForms$1,
			modelDescription: () => modelDescription,
			modelLabel: () => modelLabel,
			narrowGenre: () => narrowGenre,
			onBackendState: () => onBackendState,
			onCatalogReady: () => onCatalogReady,
			parsePickerAria: () => parsePickerAria$1,
			pollFlowRun: () => pollFlowRun$1,
			presetsForRoute: () => presetsForRoute,
			primeCatalog: () => primeCatalog,
			readPickerModel: () => readPickerModel$1,
			resampleForWidth: () => resampleForWidth$1,
			resolvePickerRoute: () => resolvePickerRoute$1,
			retryTagSyncAfterFault: () => retryTagSyncAfterFault$1,
			routeCoordinates: () => routeCoordinates,
			runCompiledGeneration: () => runCompiledGeneration$1,
			sanitizeRevivedResult: () => sanitizeRevivedResult$1,
			selectLOD: () => selectLOD$1,
			setCardLlm: () => setCardLlm$1,
			setContractToastSink: () => setContractToastSink,
			setRequiredEmptyResolver: () => setRequiredEmptyResolver$1,
			studioOf: () => studioOf,
			subscribeForms: () => subscribeForms$1,
			tagsOf: () => tagsOf$1,
			useCatalogContractStore: () => useCatalogContractStore,
			useRunStatusContractStore: () => useRunStatusContractStore,
			useTagMap: () => useTagMap$1,
			validateCatalogContract: () => validateCatalogContract,
			validateModifierEntries: () => validateModifierEntries$1,
			validateParamsAgainstSchema: () => validateParamsAgainstSchema$1,
			validateRunStatusContract: () => validateRunStatusContract,
			variantLabel: () => variantLabel,
			variantSiblings: () => variantSiblings,
			variantsForRoute: () => variantsForRoute
		});
		var init_lib = __esmMin((() => {
			init_api();
			init_contractToast();
			init_catalogContract();
			init_catalogContractStore();
			init_modelCatalog();
			init_FlowProtocol$1();
			init_familyParamContract$1();
			init_tagMap$1();
			init_runStatusContractStore();
			init_runStatusContract();
			init_serviceForms$1();
			init_waveform_peaks$1();
			init_cardBirth$1();
			init_enhance$1();
			init_cardLlm$1();
			init_familyAuthorship$1();
		}));
		// ../../web-kit/catalog/src/familyParamContract.ts
		var familyParamContract_exports = /* @__PURE__ */ __exportAll({
			assertParamsMatchFamilySchema: () => assertParamsMatchFamilySchema,
			coerceParamsToSchema: () => coerceParamsToSchema,
			getFamilySchema: () => getFamilySchema,
			isFamilySchemaCachePopulated: () => isFamilySchemaCachePopulated,
			loadFamilySchemas: () => loadFamilySchemas,
			validateModifierEntries: () => validateModifierEntries,
			validateParamsAgainstSchema: () => validateParamsAgainstSchema
		});
		/** Ingest gate (audit R-S7, 2026-10-22): a 200 body is a schema index
		*  only when every value carries a `properties` record — an error
		*  envelope or a proxy's JSON non-index must never reach _cache. This
		*  mirrors modelCatalog._ingest (validate before caching), which this
		*  loader mirrors in every other respect. */
		function isValidSchemaIndex(data) {
			if (typeof data !== "object" || data === null) return false;
			for (const v of Object.values(data)) if (typeof v !== "object" || v === null || typeof v.properties !== "object" || v.properties === null) return false;
			return true;
		}
		/**
		* Load ALL family param schemas in ONE fetch. Mirrors loadCatalog: module-
		* level cache, inflight dedup, idempotent. Call at boot (alongside
		* loadCatalog) so the validator never blocks on a fetch.
		*
		* Returns the cached index on subsequent calls (no refetch). Use
		* { force: true } to bypass the cache.
		*/
		async function loadFamilySchemas(opts) {
			if (_cache && !opts?.force) return _cache;
			if (_inflight$1) return _inflight$1;
			_inflight$1 = (async () => {
				try {
					const data = await apiJson$1("/v1/flows/families/param-schemas");
					if (!isValidSchemaIndex(data)) throw new Error(`families/param-schemas returned a malformed body (audit R-S7) — not cached, deferring to the backend gate`);
					_cache = data;
					return data;
				} finally {
					_inflight$1 = null;
				}
			})();
			return _inflight$1;
		}
		/** Sync lookup — returns the cached schema for a family, or null if the
		* cache isn't loaded yet or the family is unknown. Pure, no fetch. */
		function getFamilySchema(familyId) {
			if (!_cache) return null;
			return _cache[familyId] ?? null;
		}
		/** Is the schema cache POPULATED (a successful bulk fetch with ≥1
		* family)? Distinguishes "transmission worked and the family is absent"
		* (a phantom family — throw) from the cache-cold/failed branch (defer). */
		function isFamilySchemaCachePopulated() {
			return !!_cache && Object.keys(_cache).length > 0;
		}
		function jsonTypeOf(val) {
			/* v8 ignore next -- defensive: both callers (coerceParamsToSchema,
			* validateParamsAgainstSchema) route val === null through the defaulted
			* null path BEFORE calling, so null never reaches here (2026-09-12) */
			if (val === null) return "null";
			if (Array.isArray(val)) return "array";
			const t = typeof val;
			if (t === "string") return "string";
			if (t === "boolean") return "boolean";
			if (t === "number") return Number.isInteger(val) ? "integer" : "number";
			return "object";
		}
		/**
		* Coerce a params dict to a family's schema types — the TYPED RUN BODY.
		* Canonical coercions ONLY (2026-09-05 compile-time incident: form state,
		* stale drafts and legacy editors carry strings for numbers/booleans and
		* "" for empty arrays — the class admits the canonical forms, so the
		* boundary normalizes them instead of refusing what the backend takes):
		*   - integer/number: numbers kept (integer rejects fractions); a trimmed
		*     canonical numeric string becomes Number; "" means UNSET (falls into
		*     the null path: default-or-omit — "" is NEVER 0); anything else is
		*     a violation (never NaN into the wire).
		*   - boolean: booleans kept; "true"/"false" become bool; else violation.
		*   - array: arrays kept; "" becomes [] (the unowned picker's empty
		*     serialization — the class coerces the same); a non-empty string is
		*     a violation (ambiguous — never a split-guess).
		*   - string/object: kept on exact type; anything else is a violation
		*     (never String()-collapse, never JSON.parse-guess).
		*   - null / UNSET-"": OMITTED when the field declares a default —
		*     absent rides the backend default (the class's own semantics:
		*     explicit null refuses on numerics, so the boundary must never
		*     POST a null the click gate waved through — 2026-09-06
		*     frontend-impossible incident). A null/UNSET with NO default is
		*     kept so the validator refuses it loudly. Untyped fields (the
		*     loras/mask tile bags) pass null through untouched — the class's
		*     own None-coercion owns them, and it runs on explicit values.
		*   - fields with NO declared type (the loras/mask tile bags {}): passed
		*     through untouched — the compose door owns them.
		* Returns the typed copy + violations against the TYPED values (empty =
		* the body is exactly what the class admits — the POST must send THIS
		* body, never the raw draft).
		*/
		function coerceParamsToSchema(schema, params, opts = {}) {
			const out = [];
			const prefix = opts.pathPrefix ? `${opts.pathPrefix}.` : "";
			const typed = {};
			const props = schema.properties ?? {};
			for (const [key, val] of Object.entries(params)) {
				const field = props[key];
				if (!field || !field.type) {
					typed[key] = val;
					continue;
				}
				const expected = field.type;
				if (val === null) {
					if ("default" in field) continue;
					typed[key] = val;
					continue;
				}
				const actual = jsonTypeOf(val);
				if (actual === expected) {
					typed[key] = val;
					continue;
				}
				if (expected === "number" && actual === "integer") {
					typed[key] = val;
					continue;
				}
				const coerced = coerceScalar(key, expected, val);
				if ("value" in coerced) {
					typed[key] = coerced.value;
					continue;
				}
				if (coerced.unset) {
					if (field && "default" in field) continue;
					typed[key] = null;
					continue;
				}
				out.push({
					path: `${prefix}${key}`,
					message: `'${key}': expected ${expected}, got ${actual}`
				});
				typed[key] = val;
			}
			return {
				params: typed,
				violations: out
			};
		}
		/** Canonical scalar coercion. ok = coerced value; unset = "" for a
		* non-string field (the value is UNSET — the caller routes it into the
		* null path); neither = refuse loudly. */
		function coerceScalar(_key, expected, val) {
			if (typeof val === "string") {
				const t = val.trim();
				if (t === "") {
					if (expected === "array") return {
						ok: true,
						value: []
					};
					return {
						ok: false,
						unset: true
					};
				}
				if (expected === "integer" || expected === "number") {
					const n = Number(t);
					if (!Number.isFinite(n)) return {
						ok: false,
						unset: false
					};
					if (expected === "integer" && !Number.isInteger(n)) return {
						ok: false,
						unset: false
					};
					return {
						ok: true,
						value: n
					};
				}
				if (expected === "boolean") {
					if (t === "true") return {
						ok: true,
						value: true
					};
					if (t === "false") return {
						ok: true,
						value: false
					};
					return {
						ok: false,
						unset: false
					};
				}
				return {
					ok: false,
					unset: false
				};
			}
			return {
				ok: false,
				unset: false
			};
		}
		/**
		* Validate a params dict against a family's param schema. Pure + synchronous.
		* Returns violations (empty = clean). A null for a field WITH a default is
		* treated as "use the default" (no violation) — coerce strips such nulls
		* to absent before this runs, and absent rides the backend default; the
		* tolerance here is defense-in-depth for direct callers (the boundary
		* must NEVER POST a null the class would refuse — explicit null 400s
		* on every numeric row, so coerce omits, it never forwards). A null for
		* a field WITHOUT a default IS a violation.
		*
		* WHAT IT CATCHES (the motion_constraints bug class):
		*   - TYPE mismatches: a str param sent an object/number/array.
		*   - EXTRA fields: unknown param names (additionalProperties: false).
		*   - null for NON-defaulted fields.
		*
		* WHAT IT LEAVES TO THE BACKEND (no false positives):
		*   - REQUIRED-field presence — the frontend doesn't know which keys are
		*     injected from flow.shared via the consumes axis (comfy_url, model).
		*     The backend's card phase-1 compose knows the consumes set, so it
		*     knows. The frontend defers required-checking to the hard wire gate.
		*/
		function validateParamsAgainstSchema(schema, params, opts = {}) {
			const out = [];
			const prefix = opts.pathPrefix ? `${opts.pathPrefix}.` : "";
			const props = schema.properties ?? {};
			if (Object.keys(props).length === 0) return out;
			for (const [key, val] of Object.entries(params)) {
				const field = props[key];
				if (!field) {
					if (schema.additionalProperties === false && !WIRE_RELAXED_KEYS.has(key)) out.push({
						path: `${prefix}${key}`,
						message: `unknown parameter '${key}' — not in the family signature`
					});
					continue;
				}
				if (val === null) {
					if (!("default" in field)) out.push({
						path: `${prefix}${key}`,
						message: `'${key}' is null but has no default — provide a value`
					});
					continue;
				}
				const expected = field.type;
				if (!expected) continue;
				const actual = jsonTypeOf(val);
				if (actual === expected) continue;
				if (expected === "number" && actual === "integer") continue;
				out.push({
					path: `${prefix}${key}`,
					message: `'${key}': expected ${expected}, got ${actual}`
				});
			}
			return out;
		}
		/**
		* Validate a stage's modifier entries against the family's declared kinds.
		* validateModifierEntries (this file) is the owner: per declared kind with a
		* param_key, params[param_key] must honor the cardinality (list kinds take
		* a list of entry dicts bounded by max_stack; scalar kinds take ONE value),
		* and each entry's keys/required/type/bounds/select-membership must match
		* the declared fields. Empty = clean; never throws. No kinds → no-op.
		*/
		function validateModifierEntries(kinds, params) {
			const out = [];
			if (!kinds) return out;
			for (const kind of kinds) {
				const key = kind.param_key;
				const value = params[key];
				if (value === void 0 || value === null) continue;
				const fields = kind.fields ?? [];
				if ((kind.cardinality ?? "list") === "scalar") {
					if (typeof value === "object") {
						out.push({
							path: key,
							message: `expected a single scalar value for '${kind.kind}' (cardinality='scalar'), got ${Array.isArray(value) ? "array" : "object"}`
						});
						continue;
					}
					if (fields.length > 0 && fields[0].name) checkModEntry(out, { [fields[0].name]: value }, fields, kind, key, kind.kind === "controlnet");
					continue;
				}
				if (!Array.isArray(value)) {
					out.push({
						path: key,
						message: `expected a list of entries for '${kind.kind}' (cardinality='list'), got ${typeof value}`
					});
					continue;
				}
				if (typeof kind.max_stack === "number" && value.length > kind.max_stack) out.push({
					path: key,
					message: `stack of ${value.length} exceeds the declared max_stack (${kind.max_stack}) for '${kind.kind}'`
				});
				const cnKind = kind.kind === "controlnet";
				for (let i = 0; i < value.length; i++) {
					const entry = value[i];
					const entryPath = `${key}[${i}]`;
					if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
						out.push({
							path: entryPath,
							message: `expected a dict entry, got ${Array.isArray(entry) ? "array" : typeof entry}`
						});
						continue;
					}
					checkModEntry(out, entry, fields, kind, entryPath, cnKind);
				}
			}
			return out;
		}
		function checkModEntry(out, entry, fields, kind, path, cnKind) {
			const declared = /* @__PURE__ */ new Map();
			for (const f of fields) if (f.name) declared.set(f.name, f);
			const allowed = /* @__PURE__ */ new Set([...declared.keys(), ...EDITOR_MOD_ENTRY_KEYS]);
			for (const entryKey of Object.keys(entry)) if (!allowed.has(entryKey)) out.push({
				path: `${path}.${entryKey}`,
				message: `unknown field '${entryKey}'. Declared fields: ${[...declared.keys()].sort().join(", ")}.`
			});
			const kindOptions = (kind.options ?? []).map((o) => o?.value).filter((v) => typeof v === "string");
			const hasUploadDir = Boolean(kind.upload_dir);
			for (const f of fields) {
				const name = f.name;
				const val = entry[name];
				if (!(name in entry && val !== null && val !== void 0)) {
					if (f.default === void 0 && f.type !== "image" && name !== "artifact") out.push({
						path: `${path}.${name}`,
						message: `missing required field '${name}'.`
					});
					continue;
				}
				if (f.type === "integer" || f.type === "float") {
					if (typeof val !== "number") {
						out.push({
							path: `${path}.${name}`,
							message: `expected a number, got ${typeof val}.`
						});
						continue;
					}
					if (f.type === "integer" && !Number.isInteger(val)) {
						out.push({
							path: `${path}.${name}`,
							message: `expected an integer, got ${typeof val}.`
						});
						continue;
					}
					if (typeof f.min === "number" && val < f.min) out.push({
						path: `${path}.${name}`,
						message: `value ${val} below the declared minimum ${f.min}.`
					});
					if (typeof f.max === "number" && val > f.max) out.push({
						path: `${path}.${name}`,
						message: `value ${val} above the declared maximum ${f.max}.`
					});
				} else if (f.type === "boolean") {
					if (typeof val !== "boolean") out.push({
						path: `${path}.${name}`,
						message: `expected a boolean, got ${typeof val}.`
					});
				} else if (f.type === "string") {
					if (typeof val !== "string") out.push({
						path: `${path}.${name}`,
						message: `expected a string, got ${typeof val}.`
					});
					else if (name === "id" && kindOptions.length > 0 && !hasUploadDir && !cnKind) {
						if (!kindOptions.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown adapter '${val}'. Declared: ${[...kindOptions].sort().join(", ")}.`
						});
					}
				} else if (f.type === "select") {
					if (typeof val !== "string") {
						out.push({
							path: `${path}.${name}`,
							message: `expected a string, got ${typeof val}.`
						});
						continue;
					}
					if (f.options && f.options.length > 0) {
						if (!f.options.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown option '${val}'. Allowed: ${[...f.options].sort().join(", ")}.`
						});
					} else if (kindOptions.length > 0 && !hasUploadDir && !cnKind) {
						if (!kindOptions.includes(val)) out.push({
							path: `${path}.${name}`,
							message: `unknown option '${val}'. Declared: ${[...kindOptions].sort().join(", ")}.`
						});
					}
				}
			}
		}
		/**
		* Pre-submit gate: resolve model → family → schema (from the ONE cache),
		* validate params, throw on any violation. Called before EVERY GPU-starting
		* fetch so the crash comes before the button press, not after a round-trip.
		*
		* Ensures the schema cache is loaded (loadFamilySchemas) on the first call,
		* then validates synchronously.
		*
		* NO SILENT DEFERS (2026-08-16): the old gate no-op'd when the model was
		* missing from the catalog or the family had no schema — silently
		* shipping UNKNOWN params to the backend and calling that "the backend's
		* backstop". That is the silent-drop class this contract exists to kill:
		*   - catalog LOADED + model missing → THROW. The picker is showing a
		*     model that DOES NOT EXIST (the original operator complaint) — the
		*     catalog is the source of truth and the model is not in it.
		*   - family resolved + no schema → THROW. The schema transmission is
		*     broken (bulk fetch dropped it); deferring would validate against
		*     NOTHING. (The workflow:* exemption died with the workflow lane —
		*     §12.2; a workflow is a plugin card with a REAL signature now.)
		* The ONE honest defer left: the catalog cache is still cold at boot
		* (nothing fetched yet — cannot resolve anything, backend gate decides).
		*/
		async function assertParamsMatchFamilySchema(model, params) {
			let family;
			let modifiers;
			let cat;
			try {
				const { getCachedCatalog } = await Promise.resolve().then(() => (init_lib(), lib_exports));
				cat = getCachedCatalog();
				family = cat?.models?.[model]?.family;
				modifiers = cat?.families?.[family ?? ""]?.modifiers;
			} catch {
				return params;
			}
			if (!cat) return params;
			if (!family) {
				if (cat.cards?.[model] !== void 0) return params;
				throw new Error(`Parameter validation failed — model '${model}' is not in the catalog. The picker showed a model that DOES NOT EXIST; the catalog is the source of truth and this key is not in it. (The backend wire gate would 400 the same request.)`);
			}
			try {
				await loadFamilySchemas();
			} catch {
				return params;
			}
			const schema = getFamilySchema(family);
			if (!schema) {
				if (isFamilySchemaCachePopulated()) throw new Error(`Parameter validation failed — family '${family}' (model '${model}') has no param schema in the populated cache — the backend does not know this family. Refusing to validate against nothing.`);
				return params;
			}
			const coerced = coerceParamsToSchema(schema, params);
			const violations = [...coerced.violations];
			violations.push(...validateParamsAgainstSchema(schema, coerced.params));
			violations.push(...validateModifierEntries(modifiers, params));
			if (violations.length > 0) {
				const lines = violations.map((v) => `  - ${v.path}: ${v.message}`).join("\n");
				throw new Error(`Parameter validation failed — the params do not match the '${family}' family signature. Fix before running:\n${lines}\n\n(The backend's wire gate would reject this same request with 400.)`);
			}
			return coerced.params;
		}
		var _cache, _inflight$1, WIRE_RELAXED_KEYS, EDITOR_MOD_ENTRY_KEYS;
		var init_familyParamContract = __esmMin((() => {
			init_api$1();
			_cache = null;
			_inflight$1 = null;
			WIRE_RELAXED_KEYS = /* @__PURE__ */ new Set([
				"sampling_steps",
				"guide_scale",
				"num_frames",
				"end_image",
				"image1",
				"image2",
				"image3",
				"input_image",
				"first_frame",
				"last_frame",
				"input_glb",
				"prev_motion_artifact",
				"source_glb",
				"outfit_glb",
				"hair_glb",
				"motion_npz",
				"loras",
				"controlnets",
				"modifiers",
				"service",
				"source",
				"preset",
				"reference_audio",
				"reference_text",
				"rigged_path",
				"npz_path",
				"export_glb",
				"export_fbx",
				"export_usd",
				"export_obj",
				"detect_mode",
				"model_name",
				"t5_name",
				"vae_name"
			]);
			EDITOR_MOD_ENTRY_KEYS = /* @__PURE__ */ new Set([
				"id",
				"value",
				"model",
				"preprocessor",
				"enabled",
				"source"
			]);
		}));
		// ../../web-kit/catalog/src/cardBirth.ts
		var cardBirth_exports = /* @__PURE__ */ __exportAll({
			composeCard: () => composeCard,
			ensureDraftId: () => ensureDraftId
		});
		/** Mint the card doc for a start body. The doc carries the body
		*  verbatim (intent/stages/model/params become the card extras —
		*  see the drafts door, packages/estate/drafts, POST /v1/flows/drafts),
		*  so what the card shows is what the run consumed. Throws LOUDLY
		*  on any refusal — a refused compose never proceeds to a start
		*  (no silent cardless runs).
		*  @param body the raw start body (rides the compose POST verbatim)
		*  @param signal the caller's abort signal
		*  @returns the composed draft id, branded at this birth */
		async function composeCard(body, signal) {
			const res = await fetch("/v1/flows/drafts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
				signal
			});
			const text = await res.text();
			if (!res.ok) throw new Error(`card compose refused: HTTP ${res.status}${text ? `: ${text.slice(0, 400)}` : ""}`);
			let data;
			try {
				data = JSON.parse(text);
			} catch {
				throw new Error("card compose returned a non-JSON body");
			}
			const draftId = data.draftId;
			if (typeof draftId !== "string" || !draftId) throw new Error("card compose returned no draftId — refusing to start cardless");
			return draftIdOf(draftId);
		}
		/** The card-birth half of every run start: return the body's
		*  declared draft_id when present, else compose the card and return
		*  the minted id. Stamp the result onto the start envelope BEFORE
		*  the start fetch:
		*
		*    startBody.draft_id = await ensureDraftId(startBody, signal)
		*
		*  @param body the raw start body (its declared draft_id wins)
		*  @param signal the caller's abort signal
		*  @returns the declared-or-composed draft id, branded at this door */
		async function ensureDraftId(body, signal) {
			const declared = body.draft_id;
			if (typeof declared === "string" && declared !== "") return draftIdOf(declared);
			return composeCard(body, signal);
		}
		var init_cardBirth = __esmMin((() => {
			init_benchStage();
		}));
		// ../../web-kit/catalog/src/FlowProtocol.ts
		var FlowProtocol_exports = /* @__PURE__ */ __exportAll({
			assertNoParamDrops: () => assertNoParamDrops,
			collectNamedArtifacts: () => collectNamedArtifacts,
			collectStageUrls: () => collectStageUrls,
			describeErrorBody: () => describeErrorBody,
			pollFlowRun: () => pollFlowRun,
			runCompiledGeneration: () => runCompiledGeneration,
			sanitizeRevivedResult: () => sanitizeRevivedResult,
			setRequiredEmptyResolver: () => setRequiredEmptyResolver
		});
		/**
		* Extract the backend's error message from a non-2xx body for surfacing.
		*
		* Our backend always answers errors as `{"error": "..."}` — the string
		* carries REAL newlines once parsed (the wire JSON escapes them), which is
		* exactly what a multi-line flow doc parse error / validation report
		* looks like in the drilldown modal. When the body isn't JSON, or has no
		* string `error` field (proxy error page, unexpected shape), the raw text
		* is returned unchanged.
		*
		* 2026-08-10: the error path used to `slice(0, 200)` the body, which cut
		* "Validation failed: N violation(s)" reports mid-sentence — the full
		* error is now surfaced unmodified (user: "full errors in the modals").
		*/
		function describeErrorBody(text) {
			try {
				const parsed = JSON.parse(text);
				if (typeof parsed?.error === "string") return parsed.error;
			} catch {}
			return text;
		}
		/** Collect every artifact URL from a run status (stage.url + gallery).
		*  The FLAT list — preserves the legacy wire-by-position behavior (the
		*  primary output is always [0]). Use collectNamedArtifacts when the wire
		*  needs to address a specific named output (mask, detection, …). */
		function collectStageUrls(stages) {
			const urls = [];
			if (Array.isArray(stages)) for (const s of stages) {
				if (s.url) urls.push(s.url);
				if (Array.isArray(s.gallery)) {
					for (const g of s.gallery) if (g && typeof g.url === "string") urls.push(g.url);
				}
			}
			return urls;
		}
		/** Revived/stashed docs are untrusted (written by any client or session):
		*  artifacts + assetUrls must be STRING-only, or every consumer crashes
		*  (u.endsWith on undefined — motion card 2026-08-10). Filter instead of
		*  casting verbatim; callers still hard-error on structural doc junk.
		*  Missing numeric fields default so downstream guards (assetUrls.length)
		*  behave — never a null result while the result object is present. */
		function sanitizeRevivedResult(raw) {
			if (!raw || typeof raw !== "object") return null;
			const r = raw;
			const assetUrls = Array.isArray(r.assetUrls) ? r.assetUrls.filter((u) => typeof u === "string" && !!u) : [];
			const artifacts = {};
			if (r.artifacts && typeof r.artifacts === "object" && !Array.isArray(r.artifacts)) {
				for (const [k, v] of Object.entries(r.artifacts)) if (typeof v === "string" && v) artifacts[k] = v;
			}
			return {
				assetUrls,
				artifacts,
				metadata: r.metadata && typeof r.metadata === "object" ? r.metadata : {},
				completedAt: typeof r.completedAt === "number" ? r.completedAt : Date.now(),
				durationSec: typeof r.durationSec === "number" ? r.durationSec : 0
			};
		}
		/** Collect named artifacts from a run status → {name: URL}. The NAMED map
		*  — lets a downstream slot wire a SPECIFIC output (mask → input_mask)
		*  rather than only the primary (assetUrls[0]). Falls back to {} when the
		*  backend didn't send named_urls (legacy runs / single-output bricks). */
		function collectNamedArtifacts(stages) {
			const out = {};
			if (Array.isArray(stages)) {
				for (const s of stages) if (s.named_urls && typeof s.named_urls === "object") {
					for (const [name, url] of Object.entries(s.named_urls)) if (typeof url === "string" && url) out[name] = url;
				}
			}
			return out;
		}
		/**
		* Poll a flow run until terminal. Throws on error/timeout/abort.
		*
		* Terminal statuses: "completed"/"done" → success; "error"/"failed" →
		* throws with the run-level error message.
		*
		* `onTick(status)` fires after every successful poll — used by the store
		* to hydrate live KSampler step progress onto the running card BEFORE the
		* run goes terminal (so the per-card progress bar animates during the
		* run, 2026-08-08). Not fired on the terminal tick (the final status is
		* the return value).
		*/
		async function pollFlowRun(runId, signal, opts) {
			const maxWaitMs = opts?.maxWaitMs ?? 36e5;
			const intervalMs = opts?.intervalMs ?? 2e3;
			const started = performance.now();
			while (performance.now() - started < maxWaitMs) {
				if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
				const resp = await apiFetch$1(`/v1/flows/status/${runId}`, { signal });
				if (!resp.ok) {
					if (resp.status === 404) throw new Error(`Flow run ${runId} is gone — the server restarted mid-run. Re-run this card.`);
					let errorBody = null;
					try {
						errorBody = await resp.json();
					} catch {
						errorBody = null;
					}
					if (hasViolationsSignature$1(errorBody)) {
						const violations = errorBody.violations;
						useRunStatusContractStore$1.getState().reportViolation(runId, violations);
						throw new RunStatusContractError$1(runId, violations);
					}
					await sleep$1(intervalMs, signal);
					continue;
				}
				const data = await resp.json();
				const { valid, violations } = validateRunStatusContract$1(data);
				if (!valid) {
					useRunStatusContractStore$1.getState().reportViolation(runId, violations);
					throw new RunStatusContractError$1(runId, violations);
				}
				if (data.status === "completed") return data;
				if (data.status === "failed") {
					const detail = data.error;
					throw new Error(`Flow run ${runId} failed${detail ? `: ${detail}` : ""}`);
				}
				try {
					opts?.onTick?.(data);
				} catch (err) {
					console.error("[flow-protocol] onTick callback failed (poll continues):", err);
				}
				await sleep$1(intervalMs, signal);
			}
			throw new Error(`Flow run ${runId} timed out after ${Math.round(maxWaitMs / 6e4)} min`);
		}
		/** Register (or clear) the required-empty resolver. */
		function setRequiredEmptyResolver(fn) {
			_requiredEmptyResolver = fn;
		}
		/**
		* HARD VALIDATION: no silent parameter drops in the generate request body.
		*
		* JSON.stringify silently drops `undefined` values — `{a: 1, b: undefined}`
		* serializes to `{"a":1}` with ZERO error. This is the TypeScript version
		* of the Python `**kwargs` absorb pattern: a field that was set in the form
		* state, survived into the body object, but vanishes on the wire with no
		* error, no warning. The backend receives defaults and the user sees
		* degraded output they can't diagnose.
		*
		* This function is called before EVERY GPU-starting fetch (generate,
		* startChain — the run doors) —
		* it is the universal gate. It catches:
		*   - `undefined` values (silently dropped by JSON.stringify)
		*   - `NaN` / `Infinity` (serialized as `null` — a value mutation)
		*   - `function` / `symbol` / `bigint` values (dropped or thrown by JSON)
		*   - empty string for known-critical fields (prompt, model)
		*
		* SILENT PARAMETER DROPS ARE COMPLETELY UNACCEPTABLE ANYWHERE EVER.
		*
		* @param body the request body about to be JSON.stringify'd and POST'd
		* @throws Error listing every field that would be silently dropped or mutated
		*/
		function assertNoParamDrops(body) {
			const dropped = [];
			const mutated = [];
			for (const [key, val] of Object.entries(body)) if (val === void 0) dropped.push(key);
			else if (typeof val === "number" && !Number.isFinite(val)) mutated.push(`${key} (NaN/Infinity → JSON serializes as null)`);
			else if (typeof val === "function" || typeof val === "symbol") dropped.push(`${key} (${typeof val} value — JSON.stringify drops it)`);
			else if (typeof val === "bigint") mutated.push(`${key} (bigint → JSON.stringify throws)`);
			if (typeof body.model === "string" && _requiredEmptyResolver) {
				const fields = _requiredEmptyResolver(body.model, body);
				for (const field of fields ?? []) {
					const v = body[field];
					if (typeof v === "string" && v.trim() === "") throw new Error(`'${field}' is empty for '${body.model}' — the model's form declares it required (the engine has no conditioning signal without it). Type it before running. (Backend semantic validator would 400 this same run.)`);
				}
			}
			if (dropped.length > 0 || mutated.length > 0) {
				const parts = [dropped.length > 0 ? `DROPPED: [${dropped.join(", ")}]` : "", mutated.length > 0 ? `MUTATED: [${mutated.join(", ")}]` : ""].filter(Boolean);
				throw new Error(`SILENT PARAMETER DROP DETECTED in generate request body — ${parts.join("; ")}. JSON.stringify would silently lose or mutate these values on the wire. SILENT PARAMETER DROPS ARE UNACCEPTABLE. Fix the caller to omit or set these fields explicitly.`);
			}
		}
		/** Append the door's 400 violation envelope ({violations: [{field,
		* message}]}) as one line per violation — a bare headline would silently
		* DROP the dotted paths (the whole point of a refusal is seeing WHICH
		* param failed). ONE construction, both run doors (compile + start). */
		function violationLines(text) {
			try {
				const parsed = JSON.parse(text);
				if (Array.isArray(parsed.violations)) {
					const lines = parsed.violations.map((v) => `${String(v.field ?? "?")}: ${String(v.message ?? "")}`).filter((line) => !line.endsWith(": "));
					if (lines.length > 0) return `\n${lines.join("\n")}`;
				}
			} catch {}
			return "";
		}
		async function runCompiledGeneration(body, signal, opts) {
			if (Array.isArray(body.loras)) {
				const { normalizeLoraEntry } = await Promise.resolve().then(() => (init_lib$1(), lib_exports$1));
				body = {
					...body,
					loras: body.loras.map((e) => e && typeof e === "object" ? normalizeLoraEntry(e) : e)
				};
			}
			assertNoParamDrops(body);
			let typedBody = body;
			if (typeof body.model === "string") {
				const { assertParamsMatchFamilySchema } = await Promise.resolve().then(() => (init_familyParamContract(), familyParamContract_exports));
				const paramOnly = {};
				for (const [k, v] of Object.entries(body)) {
					if (k === "model") continue;
					paramOnly[k] = v;
				}
				typedBody = {
					...await assertParamsMatchFamilySchema(body.model, paramOnly),
					model: body.model
				};
				const { ensureDraftId } = await Promise.resolve().then(() => (init_cardBirth(), cardBirth_exports));
				typedBody.draft_id = await ensureDraftId(typedBody, signal);
				const compileRes = await fetch("/v1/flows/validate", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(typedBody),
					signal
				});
				if (!compileRes.ok) {
					const text = await compileRes.text();
					throw new Error(`card failed to compile: HTTP ${compileRes.status}${text ? `: ${describeErrorBody(text)}` : ""}${violationLines(text)}`);
				}
			}
			if (typeof typedBody.draft_id !== "string" || typedBody.draft_id === "") {
				const { ensureDraftId } = await Promise.resolve().then(() => (init_cardBirth(), cardBirth_exports));
				typedBody.draft_id = await ensureDraftId(typedBody, signal);
			}
			const res = await fetch("/v1/flows/start", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(typedBody),
				signal
			});
			const text = await res.text();
			if (res.ok) {
				let data;
				try {
					data = JSON.parse(text);
				} catch {
					throw new Error(`generate failed: /v1/flows/start returned non-JSON body: ${text.slice(0, NON_JSON_BODY_CAP)}`);
				}
				const runId = data.run_id;
				if (typeof runId !== "string") throw new Error(`generate failed: /v1/flows/start returned no run_id: ${describeErrorBody(text)}`);
				try {
					opts?.onStart?.(runId);
				} catch (err) {
					console.error("[flow-protocol] onStart callback failed (run continues):", err);
				}
				const status = await pollFlowRun(runId, signal, {
					intervalMs: opts?.intervalMs,
					onTick: opts?.onTick
				});
				return {
					kind: "started",
					runId,
					status,
					urls: collectStageUrls(status.stages)
				};
			}
			throw new Error(`generate failed: HTTP ${res.status}${text ? `: ${describeErrorBody(text)}` : ""}${violationLines(text)}`);
		}
		var NON_JSON_BODY_CAP, _requiredEmptyResolver;
		var init_FlowProtocol = __esmMin((() => {
			init_api$1();
			init_runStatusContract$1();
			init_runStatusContractStore$1();
			init_sleep$1();
			NON_JSON_BODY_CAP = 2e3;
			_requiredEmptyResolver = null;
		}));
		// ../../web-kit/catalog/src/tagMap.ts
		/** Is the value a valid TagColor? Gates untrusted JSON (localStorage,
		*  a future server payload) before it enters the store. */
		function isTagColor(v) {
			return typeof v === "string" && TAG_COLOR_VALUES.includes(v);
		}
		function slugify(name) {
			return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tag";
		}
		/** Generate a unique tag id from a name, appending -2, -3, … on collision. */
		function uniqueId(name, existing) {
			const base = slugify(name);
			if (!existing.has(base)) return base;
			let n = 2;
			while (existing.has(`${base}-${n}`)) n++;
			return `${base}-${n}`;
		}
		/** Cycle through the palette so consecutive new tags get distinct colors. */
		function nextColor(count) {
			return TAG_COLOR_VALUES[count % TAG_COLOR_VALUES.length];
		}
		/**
		* Boundary ratchet — gate untrusted JSON (localStorage OR a server payload)
		* before it enters the store. Drops any tag whose color isn't in the closed
		* enum, then rebuilds the forward index dropping orphan entries. This is the
		* store's own TagDocument validator; the server enforces the same rules
		* on PUT, but we don't trust the wire even from our own server
		* — defense in depth.
		*/
		function validateDocument(parsed) {
			const empty = {
				tags: {},
				map: {}
			};
			if (!parsed) return empty;
			const tags = {};
			for (const [id, def] of Object.entries(parsed.tags ?? {})) if (def && typeof def.name === "string" && isTagColor(def.color)) tags[id] = {
				id,
				name: def.name,
				color: def.color
			};
			const knownIds = new Set(Object.keys(tags));
			const map = {};
			for (const [key, ids] of Object.entries(parsed.map ?? {})) if (Array.isArray(ids)) {
				const clean = ids.filter((id) => typeof id === "string" && knownIds.has(id));
				if (clean.length > 0) map[key] = clean;
			}
			return {
				tags,
				map
			};
		}
		function loadPersisted() {
			if (typeof localStorage === "undefined") return {
				tags: {},
				map: {}
			};
			try {
				const raw = localStorage.getItem(STORAGE_KEY);
				if (!raw) return {
					tags: {},
					map: {}
				};
				return validateDocument(JSON.parse(raw));
			} catch {
				return {
					tags: {},
					map: {}
				};
			}
		}
		/**
		* Write-through to localStorage (synchronous cache) + schedule a debounced
		* server PUT. Called from every mutation action. The localStorage write is
		* unconditional (offline fallback stays fresh); the server PUT is gated by
		* `serverSyncEnabled`. Failures are swallowed (the local state is still
		* valid; the next successful mutation retries).
		*/
		function scheduleSync(data) {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify({
					tags: data.tags,
					map: data.map
				}));
			} catch {}
			retryTagSyncAfterFault();
			if (!serverSyncEnabled || typeof fetch === "undefined") return;
			if (syncTimer) clearTimeout(syncTimer);
			syncTimer = setTimeout(() => {
				syncTimer = null;
				apiFetch$1("/v1/tags", {
					method: "PUT",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						tags: data.tags,
						map: data.map
					})
				}).catch((e) => {
					console.warn("[tagMap] server sync failed:", e);
				});
			}, SYNC_DEBOUNCE_MS);
		}
		async function initTagSync() {
			if (serverSyncEnabled) return;
			if (typeof fetch === "undefined") return;
			try {
				const res = await apiFetch$1("/v1/tags");
				if (!res.ok) {
					console.warn(`[tagMap] initTagSync got ${res.status} (not offline) — pushes deferred, will retry on next mutation`);
					_retrySyncOnNextMutation = true;
					return;
				}
				const doc = validateDocument(await res.json());
				useTagMap.setState({
					tags: doc.tags,
					map: doc.map
				});
				serverSyncEnabled = true;
			} catch {}
		}
		/** R-S9: called from the mutation path — retries the server sync exactly
		*  once after a transient boot fault, so the session's pushes resume
		*  without waiting for a reload. Server-canonical wholesale replace is
		*  NOT taken here (local edits may be newer); the debounced PUT after
		*  the next mutation reconciles the server copy. */
		async function retryTagSyncAfterFault() {
			if (serverSyncEnabled || !_retrySyncOnNextMutation) return;
			_retrySyncOnNextMutation = false;
			try {
				const res = await apiFetch$1("/v1/tags");
				if (!res.ok) {
					console.warn(`[tagMap] retryTagSync still ${res.status} — pushes stay off this session`);
					return;
				}
				serverSyncEnabled = true;
				const { tags, map } = useTagMap.getState();
				scheduleSync({
					tags,
					map
				});
			} catch {}
		}
		/** Read tagsOf without a React subscription. The useListFilter accessor uses
		*  this so the filter flow doesn't need to re-subscribe on every item. */
		function tagsOf(key) {
			return useTagMap.getState().map[key] ?? [];
		}
		var TagColor, TAG_COLOR_VALUES, TAG_COLOR_META, STORAGE_KEY, SYNC_DEBOUNCE_MS, serverSyncEnabled, syncTimer, _retrySyncOnNextMutation, initial, tagMapActions, useTagMap;
		var init_tagMap = __esmMin((() => {
			init_clientStore$1();
			init_api$1();
			TagColor = {
				brand: "brand",
				sky: "sky",
				violet: "violet",
				rose: "rose",
				emerald: "emerald",
				amber: "amber",
				cyan: "cyan"
			};
			TAG_COLOR_VALUES = Object.values(TagColor);
			TAG_COLOR_META = {
				brand: {
					dot: "bg-brand",
					pill: "border-brand/30 bg-brand/10 text-brand"
				},
				sky: {
					dot: "bg-sky-500",
					pill: "border-sky-500/30 bg-sky-500/10 text-sky-400"
				},
				violet: {
					dot: "bg-violet-500",
					pill: "border-violet-500/30 bg-violet-500/10 text-violet-400"
				},
				rose: {
					dot: "bg-rose-500",
					pill: "border-rose-500/30 bg-rose-500/10 text-rose-400"
				},
				emerald: {
					dot: "bg-emerald-500",
					pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
				},
				amber: {
					dot: "bg-amber-500",
					pill: "border-amber-500/30 bg-amber-500/10 text-amber-400"
				},
				cyan: {
					dot: "bg-cyan-500",
					pill: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
				}
			};
			STORAGE_KEY = "melite:tag-map:v1";
			SYNC_DEBOUNCE_MS = 500;
			serverSyncEnabled = false;
			syncTimer = null;
			_retrySyncOnNextMutation = false;
			initial = loadPersisted();
			tagMapActions = (set, get) => ({
				createTag: (name, color) => {
					const trimmed = name.trim();
					if (!trimmed) return "";
					const id = uniqueId(trimmed, new Set(Object.keys(get().tags)));
					const c = color ?? nextColor(Object.keys(get().tags).length);
					set((s) => {
						const tags = {
							...s.tags,
							[id]: {
								id,
								name: trimmed,
								color: c
							}
						};
						scheduleSync({
							tags,
							map: s.map
						});
						return { tags };
					});
					return id;
				},
				renameTag: (id, name) => {
					const trimmed = name.trim();
					if (!trimmed) return;
					set((s) => {
						const def = s.tags[id];
						if (!def) return s;
						const tags = {
							...s.tags,
							[id]: {
								...def,
								name: trimmed
							}
						};
						scheduleSync({
							tags,
							map: s.map
						});
						return { tags };
					});
				},
				recolorTag: (id, color) => {
					if (!isTagColor(color)) return;
					set((s) => {
						const def = s.tags[id];
						if (!def) return s;
						const tags = {
							...s.tags,
							[id]: {
								...def,
								color
							}
						};
						scheduleSync({
							tags,
							map: s.map
						});
						return { tags };
					});
				},
				deleteTag: (id) => {
					set((s) => {
						if (!s.tags[id]) return s;
						const tags = { ...s.tags };
						delete tags[id];
						const map = {};
						for (const [key, ids] of Object.entries(s.map)) {
							const filtered = ids.filter((t) => t !== id);
							if (filtered.length > 0) map[key] = filtered;
						}
						scheduleSync({
							tags,
							map
						});
						return {
							tags,
							map
						};
					});
				},
				setItemTags: (key, tagIds) => {
					const known = new Set(Object.keys(get().tags));
					const clean = [...new Set(tagIds)].filter((id) => known.has(id));
					set((s) => {
						const map = { ...s.map };
						if (clean.length > 0) map[key] = clean;
						else delete map[key];
						scheduleSync({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				addTagToItem: (key, tagId) => {
					if (!get().tags[tagId]) return;
					set((s) => {
						const current = s.map[key] ?? [];
						if (current.includes(tagId)) return s;
						const map = {
							...s.map,
							[key]: [...current, tagId]
						};
						scheduleSync({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				removeTagFromItem: (key, tagId) => {
					set((s) => {
						const current = s.map[key];
						if (!current || !current.includes(tagId)) return s;
						const next = current.filter((t) => t !== tagId);
						const map = { ...s.map };
						if (next.length > 0) map[key] = next;
						else delete map[key];
						scheduleSync({
							tags: s.tags,
							map
						});
						return { map };
					});
				},
				tagsOf: (key) => get().map[key] ?? [],
				hasTag: (key, tagId) => (get().map[key] ?? []).includes(tagId)
			});
			useTagMap = createClientStore$1((set, get) => ({
				...tagMapActions(set, get),
				tags: initial.tags,
				map: initial.map
			}));
		}));
		// ../../web-kit/catalog/src/serviceForms.ts
		async function loadForms(opts) {
			if (Object.keys(formsStore.getState().cache).length > 0 && !opts?.force) return formsStore.getState().cache;
			if (_inflight) return _inflight;
			_inflight = (async () => {
				try {
					const res = await apiFetch$1("/v1/forms");
					if (!res.ok) {
						console.warn("[serviceForms] /v1/forms failed:", res.status);
						return formsStore.getState().cache;
					}
					const forms = (await res.json())?.forms;
					if (typeof forms !== "object" || forms === null || Array.isArray(forms)) {
						console.warn("[serviceForms] /v1/forms 200 with malformed body — keeping cache");
						return formsStore.getState().cache;
					}
					formsStore.setState({ cache: forms });
					return formsStore.getState().cache;
				} catch (e) {
					console.warn("[serviceForms] fetch error:", e);
					return formsStore.getState().cache;
				} finally {
					_inflight = null;
				}
			})();
			return _inflight;
		}
		function getCachedForms() {
			return formsStore.getState().cache;
		}
		function subscribeForms(fn) {
			return formsStore.subscribe(() => {
				fn();
			});
		}
		/**
		* Reverse-lookup: given a sidebar_key (the value the rest of the app calls
		* `selectedService`), return the form-tag it belongs to. This is THE
		* primitive that drives every render decision in GenerateFormBody.
		*/
		function formForSidebarKey(sidebarKey, forms = formsStore.getState().cache) {
			for (const [formTag, entry] of Object.entries(forms)) if (entry.sidebar_key === sidebarKey) return formTag;
		}
		/**
		* Check whether the given sidebar_key belongs to the given form-tag.
		* Internal — the convenience predicates below are the public API.
		*/
		function isForm(sidebarKey, formTag, forms = formsStore.getState().cache) {
			return forms[formTag]?.sidebar_key === sidebarKey;
		}
		/** True if the sidebar_key belongs to ANY of the given form-tags. */
		function isInAnyForm(sidebarKey, formTags, forms = formsStore.getState().cache) {
			return formTags.some((t) => isForm(sidebarKey, t, forms));
		}
		/**
		* True if the sidebar_key belongs to any audio-genre form-tag.
		* (form_tts, form_voice, form_voice_studio, form_music, form_sound)
		*/
		function isAudioForm(sidebarKey, forms = formsStore.getState().cache) {
			return isInAnyForm(sidebarKey, [
				"form_tts",
				"form_voice",
				"form_voice_studio",
				"form_music",
				"form_sound"
			], forms);
		}
		/**
		* The ordered sidebar rows from a forms payload (§16 C-RAIL: /v1/forms is
		* rail-derived and carries `order`). Grouped by genre, sorted by
		* (order ?? Infinity, label) within the group — the entry's plugin-
		* declared order is the law; entries without one (legacy payloads) sort
		* last, label-alphabetical. Pure: the sidebar + tests share ONE item
		* builder, no drift between render and pin.
		*/
		function formSidebarItems(forms) {
			const out = {};
			for (const d of Object.values(forms)) {
				const genre = d.genre;
				const key = d.sidebar_key;
				if (!genre || !key) continue;
				const order = typeof d.order === "number" ? d.order : Infinity;
				(out[genre] ??= []).push({
					name: key,
					label: d.label || key,
					genre,
					order
				});
			}
			for (const items of Object.values(out)) items.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
			return out;
		}
		var formsStore, _inflight, isTtsForm, isVoiceForm, isVoiceStudioForm, isMusicForm, isGenerateForm, isEditForm;
		var init_serviceForms = __esmMin((() => {
			init_api$1();
			init_clientStore$1();
			formsStore = createClientStore$1({ cache: {} });
			_inflight = null;
			isTtsForm = (k) => isForm(k, "form_tts");
			isVoiceForm = (k) => isForm(k, "form_voice");
			isVoiceStudioForm = (k) => isForm(k, "form_voice_studio");
			isMusicForm = (k) => isForm(k, "form_music");
			isGenerateForm = (k) => isForm(k, "form_generate");
			isEditForm = (k) => isForm(k, "form_edit");
		}));
		// ../../web-kit/catalog/src/waveform-peaks.ts
		/** Compute min/max peaks for a single channel of PCM data.
		*  Exported for unit testing. */
		function computeMinMaxPeaks(data, numBuckets) {
			if (numBuckets <= 0 || data.length === 0) return [];
			const out = new Array(numBuckets);
			const blockSize = data.length / numBuckets;
			for (let i = 0; i < numBuckets; i++) {
				const start = Math.floor(i * blockSize);
				const end = Math.min(data.length, Math.floor((i + 1) * blockSize));
				let min = 0;
				let max = 0;
				for (let j = start; j < end; j++) {
					const v = data[j];
					if (v < min) min = v;
					if (v > max) max = v;
				}
				out[i] = {
					min,
					max
				};
			}
			return out;
		}
		/** Build all three LODs from raw PCM data. */
		function computeWaveformLODs(data) {
			return {
				low: computeMinMaxPeaks(data, LOD_BUCKETS.low),
				med: computeMinMaxPeaks(data, LOD_BUCKETS.med),
				high: computeMinMaxPeaks(data, LOD_BUCKETS.high)
			};
		}
		/** Pick the LOD whose bucket count best matches the available pixels.
		*  When pixelsAvailable is small, low; when huge, high. The threshold
		*  is the midpoint (geometric mean) between adjacent LODs. */
		function selectLOD(pixelsAvailable) {
			if (pixelsAvailable <= 0) return "low";
			if (pixelsAvailable < Math.sqrt(LOD_BUCKETS.low * LOD_BUCKETS.med)) return "low";
			if (pixelsAvailable < Math.sqrt(LOD_BUCKETS.med * LOD_BUCKETS.high)) return "med";
			return "high";
		}
		/** Resample a min/max peak array to a target output width by picking
		*  contiguous source buckets per output pixel (or aggregating when
		*  upscaling is needed). Returns a new array of length `targetWidth`. */
		function resampleForWidth(peaks, targetWidth) {
			if (targetWidth <= 0) return [];
			if (peaks.length === 0) return Array.from({ length: targetWidth }, () => ({
				min: 0,
				max: 0
			}));
			const out = new Array(targetWidth);
			if (peaks.length >= targetWidth) {
				const ratio = peaks.length / targetWidth;
				for (let i = 0; i < targetWidth; i++) {
					const start = Math.floor(i * ratio);
					const end = Math.min(peaks.length, Math.floor((i + 1) * ratio));
					let min = 0;
					let max = 0;
					for (let j = start; j < end; j++) {
						if (peaks[j].min < min) min = peaks[j].min;
						if (peaks[j].max > max) max = peaks[j].max;
					}
					out[i] = {
						min,
						max
					};
				}
			} else for (let i = 0; i < targetWidth; i++) {
				const src = peaks[Math.min(peaks.length - 1, Math.floor(i * peaks.length / targetWidth))];
				out[i] = {
					min: src.min,
					max: src.max
				};
			}
			return out;
		}
		/** Convenience: pick the right LOD + resample to exactly `width` pixels. */
		function getPeaksForWidth(cache, width) {
			return resampleForWidth(cache[selectLOD(width)], width);
		}
		/** The audio-cue draw path (E3.14 READ side, seated 2026-10-26): the
		*  bars a cue surface paints at a given pixel width — the module's
		*  documented consumer, riding the store's own cue shape.
		*
		*  The LOD cache is the truth whenever it exists: the legacy
		*  200-bucket max-amplitude array is NEVER read behind a cache — it
		*  carries no min (the waveform's asymmetry is lost) and no zoom
		*  detail to select. A cache-less legacy cue (persisted before
		*  E3.14) lifts its array into symmetric min/max bars at the asked
		*  width — honest about its resolution. A cue with neither has no
		*  truth to draw; the caller paints the placeholder. */
		function cuePeaksForWidth(cue, width) {
			if (cue.waveformPeaksLOD) return getPeaksForWidth(cue.waveformPeaksLOD, width);
			const legacy = cue.waveformPeaks;
			if (legacy && legacy.length > 0) return resampleForWidth(legacy.map((p) => ({
				min: -p,
				max: p
			})), width);
			return [];
		}
		/** Decode an audio URL into legacy + LOD waveform peaks.
		*
		*  Returns null on any failure (fetch error, decode error, etc.).
		*  The caller should treat null as "use the sine-wave placeholder". */
		async function decodeAudioPeaks(url) {
			let ctx = null;
			try {
				ctx = new AudioContext();
				const buf = await (await fetch(url)).arrayBuffer();
				const audio = await ctx.decodeAudioData(buf);
				const raw = audio.getChannelData(0);
				const samplesPerPeak = Math.max(1, Math.floor(raw.length / 80));
				const legacyPeaks = [];
				for (let i = 0; i < 80; i++) {
					let max = 0;
					for (let j = 0; j < samplesPerPeak; j++) {
						const val = Math.abs(raw[i * samplesPerPeak + j] || 0);
						if (val > max) max = val;
					}
					legacyPeaks.push(max);
				}
				const lod = computeWaveformLODs(raw);
				return {
					duration: audio.duration,
					legacyPeaks,
					lod
				};
			} catch (e) {
				console.error("[waveform-peaks] decodeAudioPeaks failed — falling back to the placeholder:", e);
				return null;
			} finally {
				if (ctx) Promise.resolve(ctx.close()).catch((e) => {
					console.error("[waveform-peaks] AudioContext close failed:", e);
				});
			}
		}
		var LOD_BUCKETS, LOD_ORDER;
		var init_waveform_peaks = __esmMin((() => {
			LOD_BUCKETS = {
				low: 100,
				med: 500,
				high: 2e3
			};
			LOD_ORDER = [
				"low",
				"med",
				"high"
			];
		}));
		// ../../web-kit/catalog/src/enhance.ts
		/**
		* The card's model picker source (2026-09-06): the LIVE route list
		* off the proof route — never a restated copy. Null when this
		* editor is NOT under a DSH host (no picker renders).
		*/
		async function fetchEnhanceRoutes(signal) {
			let res;
			try {
				res = await apiFetch$1(externalUrl$1("/melite-tools/catalog"), {
					method: "GET",
					signal
				});
			} catch (e) {
				console.error("[enhance] fetchEnhanceRoutes fetch failed (picker hidden):", e);
				return null;
			}
			if (!res.ok) {
				console.error(`[enhance] fetchEnhanceRoutes non-ok ${res.status} (picker hidden)`);
				return null;
			}
			try {
				const data = await res.json();
				if (!Array.isArray(data.llmRoutes)) {
					console.error("[enhance] fetchEnhanceRoutes body carried no llmRoutes array (picker hidden)");
					return null;
				}
				const routes = data.llmRoutes.filter((r) => typeof r === "string" && r.length > 0);
				return routes.length > 0 ? routes : null;
			} catch (e) {
				console.error("[enhance] fetchEnhanceRoutes body parse failed (picker hidden):", e);
				return null;
			}
		}
		/** Normalize a display/model name for matching: lowercase, keep
		* alphanumerics and dots ("GLM 4.7" / "glm-4.7" → "glm4.7"). */
		function normName(s) {
			return s.toLowerCase().replace(/[^a-z0-9.]/g, "");
		}
		/** Is this editor embedded under the DSH GUI (same-origin parent)?
		* Standalone → false (no picker exists; the host default serves). */
		function isEmbedded() {
			try {
				return window.parent !== window;
			} catch {
				return false;
			}
		}
		/**
		* Parse the picker trigger's aria-label (the LIVE-PROBED contract,
		* 2026-09-06: `Select model, current <NAME>, reasoning effort <E>`).
		* Returns the model display name, or null when the label doesn't
		* carry a current selection.
		*/
		function parsePickerAria(label) {
			const m = /select model,\s*current\s+(.+?)(?:,\s*reasoning|$)/i.exec(label);
			if (!m) return null;
			const name = m[1].trim();
			return name.length > 0 ? name : null;
		}
		/**
		* Read the GUI picker's CURRENT selection from the parent page
		* (2026-09-06, operator order: the button auto-follows the model I
		* have selected). The card iframe is same-origin with the DSH GUI.
		* Anchor (live-probed on the deployed build): the trigger button's
		* aria-label "Select model, current <NAME>, reasoning effort …" —
		* an accessible contract, not a CSS-module hash (the `*modelName*`
		* class probe found ZERO elements on the real page). Fallback: the
		* trigger's `*triggerLabel*` span text. Standalone/cross-origin →
		* null (host default serves).
		*/
		function readPickerModel() {
			try {
				const parent = window.parent;
				if (!parent || parent === window) return null;
				const doc = parent.document;
				if (!doc) return null;
				for (const btn of Array.from(doc.querySelectorAll("button[aria-label]"))) {
					const name = parsePickerAria(btn.getAttribute("aria-label") ?? "");
					if (name) return name;
				}
				const labels = Array.from(doc.querySelectorAll("[class*=\"triggerLabel\"]")).filter((el) => (el.textContent ?? "").trim().length > 0 && el.getClientRects().length > 0);
				const last = labels[labels.length - 1];
				return last ? last.textContent.trim() : null;
			} catch {
				return null;
			}
		}
		/**
		* Map the picker's display name onto one LIVE route
		* ("provider/model"). Exact normalized model equality first, then a
		* unique prefix ("Muse Spark" → muse-spark-1.3-contributor).
		* Ambiguous or unmatched → null (never a guess).
		*/
		function resolvePickerRoute(routes, pick) {
			const want = normName(pick);
			if (want.length === 0) return null;
			const models = routes.map((r) => {
				const i = r.indexOf("/");
				return {
					route: r,
					model: normName(i >= 0 ? r.slice(i + 1) : r)
				};
			});
			const exact = models.filter((m) => m.model === want);
			if (exact.length === 1) return exact[0].route;
			if (exact.length > 1) return null;
			const prefix = models.filter((m) => m.model.startsWith(want));
			if (prefix.length === 1) return prefix[0].route;
			return null;
		}
		/**
		* THE DeepSeek-harness door (2026-08-22): POST /melite-tools/enhance on the DSH
		* host — same origin from the chat embed — completes the enhancement with the
		* harness's OWN model (ctx.llm). NO keystore key involved, so inside the GUI
		* the Enhance button can never answer "no model". Returns null when this
		* editor is NOT running under the DSH host (standalone dev :5173 — the
		* route isn't there; Vite SPA-fallbacks answer HTML), letting the caller use
		* the keystore flow.
		*/
		async function enhanceViaHarness(systemPrompt, prompt, llm, signal) {
			let res;
			try {
				res = await apiFetch$1(externalUrl$1("/melite-tools/enhance"), {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					signal,
					body: JSON.stringify({
						system_prompt: systemPrompt,
						prompt,
						...llm !== void 0 && llm.length > 0 ? { llm } : {}
					})
				});
			} catch (e) {
				console.error("[enhance] enhance fetch failed (folding to the no-door verdict):", e);
				return null;
			}
			const text = await res.text();
			let data;
			try {
				data = JSON.parse(text);
			} catch {
				console.error(`[enhance] enhance answered non-JSON (status ${res.status}, body ${text.slice(0, 120)})`);
				if (!res.ok && isEmbedded()) {
					const err = /* @__PURE__ */ new Error(`Enhancement unavailable right now (the app host answered ${res.status} with a non-JSON body — likely transient; retry)`);
					err.name = "EnhanceTransientError";
					throw err;
				}
				return null;
			}
			if (typeof data.error === "string" && data.error.length > 0) throw new Error(`Enhancement failed (${res.status}): ${data.error.slice(0, 200)}`);
			if (!res.ok) {
				console.error(`[enhance] enhance answered JSON but not-ok ${res.status} with no error field`);
				if (isEmbedded()) {
					const err = /* @__PURE__ */ new Error(`Enhancement unavailable right now (the app host answered ${res.status}; likely transient — retry)`);
					err.name = "EnhanceTransientError";
					throw err;
				}
				return null;
			}
			const positive = String(data.positive ?? "").trim();
			const negative = String(data.negative ?? "").trim();
			if (!positive) {
				console.error(`[enhance] enhance answered ok but carried no positive prompt (via ${typeof data.via === "string" ? data.via : "?"})`);
				return null;
			}
			return {
				positive,
				negative,
				via: typeof data.via === "string" && data.via.length > 0 ? data.via : "?"
			};
		}
		async function enhancePrompt(systemPrompt, prompt, llm, signal) {
			const harnessed = await enhanceViaHarness(systemPrompt, prompt, llm, signal);
			if (harnessed !== null) return harnessed;
			throw new Error("Prompt enhance runs inside the DeepSeek app (/melite-tools/enhance not answered here)");
		}
		/**
		* AGENT ENHANCE (2026-08-22) — the ✦ Agent Enhance button's wire.
		* POST /melite-tools/enhance {model, prompt} on the DSH host: the agent
		* system's orchestration core sweeps EVERY declared enhance field of the
		* model (each with its own recipe) over the harness model in one press and
		* returns results keyed by field name. NO keystore key involved. Requires
		* the DSH app — standalone editors get an honest error.
		*/
		async function agentEnhance(model, prompt, temperature, llm, signal) {
			const res = await apiFetch$1(externalUrl$1("/melite-tools/enhance"), {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				signal,
				body: JSON.stringify({
					model,
					prompt,
					...temperature !== void 0 ? { temperature } : {},
					...llm !== void 0 && llm.length > 0 ? { llm } : {}
				})
			});
			if (!res.ok) {
				const body = await res.text();
				let msg = body.slice(0, 200);
				try {
					const parsed = JSON.parse(body);
					if (typeof parsed.error === "string") msg = parsed.error;
				} catch {
					msg = "Agent Enhance runs inside the DeepSeek app — use Enhance here.";
				}
				throw new Error(`Agent Enhance failed (${res.status}): ${msg}`);
			}
			const data = await res.json();
			const results = {};
			for (const [field, v] of Object.entries(data.results ?? {})) results[field] = {
				positive: String(v?.positive ?? "").trim(),
				negative: String(v?.negative ?? "").trim(),
				via: typeof v?.via === "string" && v.via.length > 0 ? v.via : "?"
			};
			return results;
		}
		var init_enhance = __esmMin((() => {
			init_api$1();
		}));
		// ../../web-kit/catalog/src/cardLlm.ts
		/** Read the preferred card LLM route ("provider/model"), if set. */
		function getCardLlm() {
			try {
				const v = window.localStorage.getItem(CARD_LLM_KEY);
				return typeof v === "string" && v.length > 0 ? v : null;
			} catch {
				return null;
			}
		}
		/** Set (or clear, with null) the preferred card LLM route. */
		function setCardLlm(route) {
			try {
				if (route === null || route.length === 0) window.localStorage.removeItem(CARD_LLM_KEY);
				else window.localStorage.setItem(CARD_LLM_KEY, route);
			} catch {}
		}
		/**
		* The `llm` argument shape the enhance wire takes: undefined when
		* unset (Auto — the server resolves its preference chain).
		*/
		function cardLlmArg() {
			return getCardLlm() ?? void 0;
		}
		var CARD_LLM_KEY;
		var init_cardLlm = __esmMin((() => {
			CARD_LLM_KEY = "melite:card-llm:v1";
		}));
		// ../../web-kit/catalog/src/familyAuthorship.ts
		/** Fold runs into per-family authorship. Only runs that CARRY an
		*  artifact count (the fold's done family: done, cached, reused —
		*  the estate settles success as "completed", which the old raw
		*  `!== "done"` compare never matched, so every real run's
		*  join read "never"). Running / interrupted / stopped runs
		*  haven't produced anything yet. Runs with no families field
		*  (sidecars predating the join) or a family-less brick contribute
		*  nothing (backward compatible by construction). */
		function familyAuthorship(runs) {
			const out = {};
			for (const run of runs) {
				const folded = statusOrPendingOf(run.status ?? "");
				if (folded !== "done" && folded !== "cached" && folded !== "reused") continue;
				const fams = run.families ?? [];
				if (fams.length === 0) continue;
				const at = typeof run.created_at === "number" ? run.created_at * 1e3 : 0;
				const seen = /* @__PURE__ */ new Set();
				for (const f of fams) {
					if (!f || seen.has(f)) continue;
					seen.add(f);
					const cur = out[f];
					if (cur) {
						cur.count += 1;
						if (at > cur.lastRunAt) cur.lastRunAt = at;
					} else out[f] = {
						count: 1,
						lastRunAt: at
					};
				}
			}
			return out;
		}
		/** Compact relative time for the tile title — "just now", "5m ago",
		*  "3h ago", "2d ago", then a short date. Pure; no i18n in scope. */
		function formatLastRun(at) {
			if (!at) return "never";
			const diff = Date.now() - at;
			if (diff < 6e4) return "just now";
			if (diff < 36e5) return `${Math.floor(diff / 6e4)}m ago`;
			if (diff < 864e5) return `${Math.floor(diff / 36e5)}h ago`;
			if (diff < 6048e5) return `${Math.floor(diff / 864e5)}d ago`;
			return new Date(at).toLocaleDateString();
		}
		var init_familyAuthorship = __esmMin((() => {
			init_stageView();
		}));
		// ../../web-kit/catalog/src/index.ts
		var src_exports = /* @__PURE__ */ __exportAll({
			CARD_LLM_KEY: () => CARD_LLM_KEY,
			CatalogContractError: () => CatalogContractError$1,
			LOD_BUCKETS: () => LOD_BUCKETS,
			LOD_ORDER: () => LOD_ORDER,
			RUN_STATUSES: () => RUN_STATUSES$1,
			RunStatusContractError: () => RunStatusContractError$1,
			TAG_COLOR_META: () => TAG_COLOR_META,
			TAG_COLOR_VALUES: () => TAG_COLOR_VALUES,
			TagColor: () => TagColor,
			activeVariantForRoute: () => activeVariantForRoute$1,
			agentEnhance: () => agentEnhance,
			apiFetch: () => apiFetch$1,
			apiJson: () => apiJson$1,
			assertNoParamDrops: () => assertNoParamDrops,
			assertParamsMatchFamilySchema: () => assertParamsMatchFamilySchema,
			axisCellExists: () => axisCellExists$1,
			canvasDefaultModel: () => canvasDefaultModel$1,
			cardLlmArg: () => cardLlmArg,
			coerceParamsToSchema: () => coerceParamsToSchema,
			collectNamedArtifacts: () => collectNamedArtifacts,
			collectStageUrls: () => collectStageUrls,
			composeCard: () => composeCard,
			composeVariantRoute: () => composeVariantRoute$1,
			computeMinMaxPeaks: () => computeMinMaxPeaks,
			computeWaveformLODs: () => computeWaveformLODs,
			contractToast: () => contractToast$1,
			controlnetTypesOf: () => controlnetTypesOf$1,
			cuePeaksForWidth: () => cuePeaksForWidth,
			decodeAudioPeaks: () => decodeAudioPeaks,
			describeErrorBody: () => describeErrorBody,
			dropdownModels: () => dropdownModels$1,
			enhancePrompt: () => enhancePrompt,
			ensureCatalog: () => ensureCatalog$1,
			ensureDraftId: () => ensureDraftId,
			externalUrl: () => externalUrl$1,
			familiesForForm: () => familiesForForm$1,
			familyAccepts: () => familyAccepts$1,
			familyAuthorship: () => familyAuthorship,
			familyCardSummary: () => familyCardSummary$1,
			familyConditioning: () => familyConditioning$1,
			familyGenre: () => familyGenre$1,
			familyHasVariantAxis: () => familyHasVariantAxis$1,
			familyLabel: () => familyLabel$1,
			familyOf: () => familyOf$1,
			familyOptionalOutputs: () => familyOptionalOutputs$1,
			familyPrimaryRoute: () => familyPrimaryRoute$1,
			familyTransformMatrix: () => familyTransformMatrix$1,
			fetchEnhanceRoutes: () => fetchEnhanceRoutes,
			formForSidebarKey: () => formForSidebarKey,
			formOf: () => formOf$1,
			formSidebarItems: () => formSidebarItems,
			formatLastRun: () => formatLastRun,
			getBackendState: () => getBackendState$1,
			getCachedCatalog: () => getCachedCatalog$1,
			getCachedForms: () => getCachedForms,
			getCardLlm: () => getCardLlm,
			getFamilySchema: () => getFamilySchema,
			getPeaksForWidth: () => getPeaksForWidth,
			hasViolationsSignature: () => hasViolationsSignature$1,
			hiddenFromDropdown: () => hiddenFromDropdown$1,
			initTagSync: () => initTagSync,
			isAudioForm: () => isAudioForm,
			isCatalogLoaded: () => isCatalogLoaded$1,
			isEditForm: () => isEditForm,
			isEmbedded: () => isEmbedded,
			isFamilySchemaCachePopulated: () => isFamilySchemaCachePopulated,
			isGenerateForm: () => isGenerateForm,
			isMusicForm: () => isMusicForm,
			isTagColor: () => isTagColor,
			isTtsForm: () => isTtsForm,
			isVoiceForm: () => isVoiceForm,
			isVoiceStudioForm: () => isVoiceStudioForm,
			loadCatalog: () => loadCatalog$1,
			loadFamilySchemas: () => loadFamilySchemas,
			loadForms: () => loadForms,
			modelDescription: () => modelDescription$1,
			modelLabel: () => modelLabel$1,
			narrowGenre: () => narrowGenre$1,
			onBackendState: () => onBackendState$1,
			onCatalogReady: () => onCatalogReady$1,
			parsePickerAria: () => parsePickerAria,
			pollFlowRun: () => pollFlowRun,
			presetsForRoute: () => presetsForRoute$1,
			primeCatalog: () => primeCatalog$1,
			readPickerModel: () => readPickerModel,
			resampleForWidth: () => resampleForWidth,
			resolvePickerRoute: () => resolvePickerRoute,
			retryTagSyncAfterFault: () => retryTagSyncAfterFault,
			routeCoordinates: () => routeCoordinates$1,
			runCompiledGeneration: () => runCompiledGeneration,
			sanitizeRevivedResult: () => sanitizeRevivedResult,
			selectLOD: () => selectLOD,
			setCardLlm: () => setCardLlm,
			setContractToastSink: () => setContractToastSink$1,
			setRequiredEmptyResolver: () => setRequiredEmptyResolver,
			studioOf: () => studioOf$1,
			subscribeForms: () => subscribeForms,
			tagsOf: () => tagsOf,
			useCatalogContractStore: () => useCatalogContractStore$1,
			useRunStatusContractStore: () => useRunStatusContractStore$1,
			useTagMap: () => useTagMap,
			validateCatalogContract: () => validateCatalogContract$1,
			validateModifierEntries: () => validateModifierEntries,
			validateParamsAgainstSchema: () => validateParamsAgainstSchema,
			validateRunStatusContract: () => validateRunStatusContract$1,
			variantLabel: () => variantLabel$1,
			variantSiblings: () => variantSiblings$1,
			variantsForRoute: () => variantsForRoute$1
		});
		var init_src = __esmMin((() => {
			init_api$1();
			init_contractToast$1();
			init_catalogContract$1();
			init_catalogContractStore$1();
			init_modelCatalog$1();
			init_FlowProtocol();
			init_familyParamContract();
			init_tagMap();
			init_runStatusContractStore$1();
			init_runStatusContract$1();
			init_serviceForms();
			init_waveform_peaks();
			init_cardBirth();
			init_enhance();
			init_cardLlm();
			init_familyAuthorship();
		}));
		// src/ui/studio/useEnhance.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*/
		/** Per-prompt H3-style enhancement (tenant §7). Verbatim lines 2044–2086. */
		function useEnhance() {
			const [enhancing, setEnhancing] = (0, react.useState)({});
			const [enhanceErr, setEnhanceErr] = (0, react.useState)({});
			const [enhanceUndo, setEnhanceUndo] = (0, react.useState)({});
			const setEnhancingKey = (k, v) => setEnhancing((m) => ({
				...m,
				[k]: v
			}));
			/** ✨ Enhance ONE prompt (call text or beat segment) into H3 style.
			* Zero-setup path first (the DSH harness model), keystore LLM second —
			* same enhancePrompt the host's ✨ buttons use. The card LLM
			* preference (the ✦ rail's dropdown, @melite/catalog's store)
			* threads through: unset = Auto (the estate's preference chain,
			* muse-spark over glm-5v). Never silent: errors render inline; the
			* previous text is kept for one-click undo. */
			const enhanceOne = async (key, text, apply) => {
				const cur = text.trim();
				if (!cur || enhancing[key]) return;
				setEnhancingKey(key, true);
				setEnhanceErr((m) => ({
					...m,
					[key]: null
				}));
				try {
					const { enhancePrompt, cardLlmArg } = await Promise.resolve().then(() => (init_src(), src_exports));
					const result = await enhancePrompt(H3_ENHANCE_SYSTEM, cur, cardLlmArg());
					setEnhanceUndo((m) => ({
						...m,
						[key]: text
					}));
					apply(result.positive);
				} catch (e) {
					setEnhanceErr((m) => ({
						...m,
						[key]: e instanceof Error ? e.message.slice(0, 160) : String(e).slice(0, 160)
					}));
				} finally {
					setEnhancingKey(key, false);
				}
			};
			/** ↩ Undo — restores the pre-enhancement text for one row. */
			const undoEnhance = (key, apply) => {
				const prev = enhanceUndo[key];
				if (prev === void 0) return;
				apply(prev);
				setEnhanceUndo((m) => {
					const { [key]: _drop, ...rest } = m;
					return rest;
				});
			};
			return {
				enhancing,
				enhanceErr,
				enhanceUndo,
				enhanceOne,
				undoEnhance
			};
		}
		// src/ui/studio/useCallMutations.ts
		/** Call-structure setters: extend/add/guide/span/knobs (tenant §8).
		*  Verbatim lines 2088–2260, plus the authoring grid (2026-09-25):
		*  every gesture that writes a frame lands on the card's own span law
		*  (docGrid.ts), so a studio-built doc never trips the card's uniform
		*  off-grid refusal. */
		function useCallMutations(setCalls, fps) {
			/** Pull-the-tail: the bar grew the envelope — the last call's end
			* follows (exclusive count straight from the bar's onExtend), snapped
			* to the window's legal length. */
			const handleExtend = (newTotal) => {
				setCalls((prev) => {
					if (!prev.length) return prev;
					const last = prev.length - 1;
					const cur = prev[last];
					if (newTotal <= cur.end_frame) return prev;
					return patchAt(prev, last, {
						...cur,
						end_frame: snapCallEnd(cur, last, Math.round(newTotal))
					});
				});
			};
			/** Add call — TIMELINE-NATIVE (2026-08-16: "We don't need the add-call
			*  button. We can use the timeline to do this"): double-click the ruler
			*  or the calls row's empty area at a frame → split the call containing
			*  that frame there (both halves on the grid), or append a fresh call
			*  at the tail on the grid. The appended call starts EMPTY: a call with
			*  no prompt is a TODO the plan names before any GPU work — never
			*  silent junk prompt.
			*
			*  THE §0.5 SPLIT (2026-11-09): a split is ONE call becoming its own
			*  two halves, never a fresh TODO spliced into the middle — text,
			*  refs, knobs, guides and last_frame carry whole into BOTH halves,
			*  and the seam the split births states CUT (the only seam a split
			*  can author: the operator asked for two windows, not a chained
			*  one). The right half's authored span is its 17k content + the
			*  22f cut price (the same reframe setCallTransition charges — a
			*  cut window generates its span verbatim), so the film grows by
			*  22 frames and every downstream call rebases by that price. A
			*  window at its shape's floor has NO legal split: the write
			*  refuses loud through `onRefuse` and the doc keeps its identity.
			*  (The callback fires from inside the state updater — single-run
			*  today, no StrictMode on this tree; the once-guard keeps a future
			*  double-invocation from double-firing.) */
			const addCallAt = (frame, onRefuse) => {
				let refused = false;
				setCalls((prev) => {
					const i = prev.findIndex((c) => frame > c.start_frame && frame < c.end_frame);
					if (i >= 0) {
						const cur = prev[i];
						const split = snapSplitFrame(cur.start_frame, cur.end_frame, isCarriedShape(i, cur), true, Math.round(frame));
						if (split === null) {
							if (!refused) {
								refused = true;
								onRefuse?.();
							}
							return prev;
						}
						const rightEnd = reflowSeamSpan({
							...cur,
							start_frame: split,
							transition: "extend"
						}, i + 1, "cut");
						const next = [...prev];
						next[i] = {
							...cur,
							end_frame: split
						};
						next.splice(i + 1, 0, {
							...cur,
							start_frame: split,
							end_frame: rightEnd,
							transition: "cut"
						});
						const delta = rightEnd - cur.end_frame;
						for (let j = i + 2; j < next.length; j++) next[j] = {
							...next[j],
							start_frame: next[j].start_frame + delta,
							end_frame: next[j].end_frame + delta
						};
						return next;
					}
					const T = prev.length ? prev[prev.length - 1].end_frame : 0;
					const shape = isCarriedShape(prev.length, { transition: "extend" });
					return [...prev.map((c) => ({ ...c })), {
						text: "",
						start_frame: T,
						end_frame: T + snapCallLength(Math.max(1, Math.round(fps * 2)), shape)
					}];
				});
			};
			/** THE DERIVED WHOLE-FILM FIRST CUT (D-19, the v2v lane-mirror
			*  audit 2026-11-18): under an armed edit bag with zero authored
			*  spans, the lane paints the run's one implicit window (the whole
			*  film, derived — the same one the commission row mirrors) and the
			*  cut doors gain their object. This arm materializes the FIRST cut
			*  in one write: the synthetic whole-film window [0, extent) runs
			*  through the SAME split law addCallAt's interior path rides
			*  (snapSplitFrame's lattice, the carried right half's reflow, the
			*  CUT seam) — the two halves are genuine calls rows, the doc's
			*  authored span is born, and every later gesture rides the stock
			*  arms. A frame with no legal split refuses loud through
			*  `onRefuse` and the doc stays empty (the derived window keeps
			*  painting — never a silent no-op). The empty doc is the ONLY
			*  state this arm serves: a doc with authored spans cuts through
			*  addCallAt, never here. */
			const addFirstWindowCut = (extent, at, onRefuse) => {
				let refused = false;
				setCalls((prev) => {
					if (prev.length > 0) {
						if (!refused) {
							refused = true;
							onRefuse?.();
						}
						return prev;
					}
					const cur = {
						text: "",
						start_frame: 0,
						end_frame: Math.max(1, Math.round(extent))
					};
					const split = snapSplitFrame(cur.start_frame, cur.end_frame, isCarriedShape(0, cur), true, Math.round(at));
					if (split === null) {
						if (!refused) {
							refused = true;
							onRefuse?.();
						}
						return prev;
					}
					const rightEnd = reflowSeamSpan({
						...cur,
						start_frame: split,
						transition: "extend"
					}, 1, "cut");
					return [{
						...cur,
						end_frame: split
					}, {
						...cur,
						start_frame: split,
						end_frame: rightEnd,
						transition: "cut"
					}];
				});
			};
			/** Wire a call's guide source. Empty = none (the planner's
			* contract: blank guide keys never materialize — clearing the input
			* detaches the guide; sources are typed, not dropped-then-wired
			* like lane keyframes). The last-frame subcard was CUT 2026-09-15 —
			* the PlagueKind gen lane owns no last-frame input, so the control
			* wrote wire nothing reads. */
			const setCallGuide = (i, kind, source) => {
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					if ((prev[i][kind] ?? "") === source) return prev;
					const call = { ...prev[i] };
					if (source.trim()) call[kind] = source;
					else delete call[kind];
					return patchAt(prev, i, call);
				});
			};
			/** Seam mode per call (2026-09-20: the seam is AUTOMATIC —
			* 'extend' = the drift-control continuation carries the previous
			* window's latent at the director's proven 22-frame overlap with
			* the soft AV audio release; 'cut' = independent window, a true
			* butt. The seconds picker died with the MotionContext seam.)
			*
			* THE SEAM TOGGLE RE-FRAMES (2026-09-25, the uniform span gate): a
			* carried span is 17k and a cut span is 22+17k, so one span cannot
			* be legal in both states. Toggling moves the window's end by the
			* carry (22f) so the doc stays runnable — the operator's end frame
			* shows the new value; the neighbor's start follows as it always
			* did. A first window carries nothing either way and never moves. */
			const setCallTransition = (i, t) => {
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const call = { ...prev[i] };
					if (call.transition === t) return prev;
					const end = reflowSeamSpan(call, i, t);
					if (end === call.end_frame) {
						call.transition = t;
						return patchAt(prev, i, call);
					}
					const next = [...prev];
					next[i] = {
						...call,
						transition: t,
						end_frame: end
					};
					if (i < next.length - 1) next[i + 1] = {
						...next[i + 1],
						start_frame: end
					};
					return next;
				});
			};
			/** Edit a call's identity refs (Ref2VA route): REPLACE the run-level
			* refs for THIS call's windows. Empty string = the key drops from the
			* serialized call (inherit the Layer A refs). */
			const setCallRefs = (i, key, value) => {
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					if ((prev[i].refs?.[key] ?? "") === value) return prev;
					const call = { ...prev[i] };
					const refs = { ...call.refs ?? {} };
					if (value.trim()) refs[key] = value.trim();
					else delete refs[key];
					if (Object.keys(refs).length) call.refs = refs;
					else delete call.refs;
					return patchAt(prev, i, call);
				});
			};
			/** Edit a call's span from the card's number inputs. The cut ripples
			* into the neighbor (start → the previous call's end; end → the next
			* call's start; the LAST call's end grows/shrinks the envelope), and
			* the written frame lands on the window's legal length — the number
			* input shows the snapped frame, the card never re-frames it. */
			const setCallSpan = (i, which, frame) => {
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const cur = prev[i];
					const next = [...prev];
					if (which === "start" && i > 0) {
						const prevCall = prev[i - 1];
						const leftCarried = isCarriedShape(i - 1, prevCall);
						const rightCarried = isCarriedShape(i, cur);
						const gesture = Math.round(frame);
						let boundary = snapSplitFrame(prevCall.start_frame, cur.end_frame, leftCarried, rightCarried, gesture);
						if (boundary === null) return prev;
						if (boundary === prevCall.end_frame && gesture !== boundary) {
							const stepped = boundary + GRID_STEP * Math.sign(gesture - boundary);
							if (stepped > prevCall.start_frame && stepped < cur.end_frame && isLegalCallLength(stepped - prevCall.start_frame, leftCarried) && isLegalCallLength(cur.end_frame - stepped, rightCarried)) boundary = stepped;
						}
						if (boundary === prevCall.end_frame) return prev;
						next[i - 1] = {
							...prevCall,
							end_frame: boundary
						};
						next[i] = {
							...cur,
							start_frame: boundary
						};
					} else if (which === "start") {
						const gesture = Math.min(Math.max(Math.round(frame), 0), cur.end_frame - GRID_BASE);
						let start = cur.end_frame - snapCallLength(cur.end_frame - gesture, false);
						if (start === cur.start_frame) start += GRID_STEP * Math.sign(gesture - start);
						if (start === cur.start_frame) return prev;
						next[i] = {
							...cur,
							start_frame: start
						};
					} else {
						const gesture = Math.max(Math.round(frame), cur.start_frame + 1);
						let end = snapCallEnd(cur, i, gesture);
						if (end === cur.end_frame) {
							const stepped = end + GRID_STEP * Math.sign(gesture - end);
							if (stepped >= cur.start_frame + shortestCallLength(i, cur)) end = stepped;
						}
						if (end === cur.end_frame) return prev;
						next[i] = {
							...cur,
							end_frame: end
						};
						if (i < prev.length - 1) next[i + 1] = {
							...next[i + 1],
							start_frame: end
						};
					}
					return next;
				});
			};
			/** Set (or clear — undefined) one per-call knob override. Clearing the
			* last knob removes the whole `knobs` dict: absent = inherit. */
			const setCallKnob = (i, key, value) => {
				setCalls((prev) => {
					if (i < 0 || i >= prev.length) return prev;
					const call = { ...prev[i] };
					const knobs = { ...call.knobs ?? {} };
					if (value === void 0) delete knobs[key];
					else knobs[key] = value;
					if (Object.keys(knobs).length === 0) delete call.knobs;
					else call.knobs = { ...knobs };
					return patchAt(prev, i, call);
				});
			};
			return {
				handleExtend,
				addCallAt,
				addFirstWindowCut,
				setCallGuide,
				setCallTransition,
				setCallRefs,
				setCallSpan,
				setCallKnob
			};
		}
		// src/ui/studio/useBeatMutations.ts
		/** Keyframe gestures — the pin channel's writers (the lane's slices
		*  1–3: doc model + spine riders first, the drag/lane UI lands on
		*  top). Every write rides patchAt (the single-index patch spine). */
		function useBeatMutations(keyframes, setKeyframes) {
			/** (operator 2026-11-05: the keyframes lane works EXACTLY like the
			*  audio inputs — the upload icon lands a pin WITH its image) —
			*  ONE atomic write: the pin and its image ride together, never an
			*  imageless pin followed by a second write (the atomic law). */
			const addKeyframeWithImage = (image, frame) => {
				const id = `kf-${keyframes.length}`;
				setKeyframes((prev) => [...prev, {
					image,
					frame
				}]);
				return id;
			};
			const handleKeyframeMove = (id, frame) => {
				const i = kfIndexOf(id);
				setKeyframes((prev) => {
					if (i < 0 || i >= prev.length || prev[i].frame === frame) return prev;
					return patchAt(prev, i, {
						...prev[i],
						frame
					});
				});
			};
			const handleKeyframeDelete = (id) => {
				const i = kfIndexOf(id);
				setKeyframes((prev) => i < 0 || i >= prev.length ? prev : prev.filter((_, j) => j !== i));
			};
			const setKeyframeImage = (i, image) => {
				setKeyframes((prev) => {
					if (i < 0 || i >= prev.length || prev[i].image === image) return prev;
					return patchAt(prev, i, {
						...prev[i],
						image
					});
				});
			};
			return {
				addKeyframeWithImage,
				handleKeyframeMove,
				handleKeyframeDelete,
				setKeyframeImage
			};
		}
		// src/ui/studio/useReopenRefit.ts
		/**
		* (E7, KF-A(2), keyframes-audio journey audit — plan row 85) THE
		* REOPEN-REFIT PRODUCT SEAT: refitKeyframePinImage (refUtils.ts — the
		* reopen/refit seam) carried wall arms but no product caller, so a
		* persisted off-aspect pin (a pre-fit doc, a name commit, a legacy
		* spelling) re-rendered unfitted forever. This hook seats the seam in
		* the studio: whenever the doc's pins or the film's target size land,
		* every non-empty pin rides the refit once; pins whose refit differs
		* are written back in ONE updateKeyframes.
		*/
		/** Re-fit every persisted keyframe pin image through the refit seam
		*  and commit the differing pins back to the doc.
		*  @param keyframes the doc's pins (the effect re-runs when this
		*  array's identity changes).
		*  @param byName the artifact index's name → servable url map (bare
		*  artifact names resolve through it; unchanged identity skips no
		*  pass — the seam itself is cheap on already-fitted pins).
		*  @param tw the film's target width (undefined rides the 1344
		*  default the pin-commit seam uses).
		*  @param th the film's target height (undefined rides the 768
		*  default).
		*  @param updateKeyframes the doc writer the commit lands through. */
		function useReopenRefit(keyframes, byName, tw, th, updateKeyframes) {
			const latest = (0, react.useRef)({
				keyframes,
				byName,
				updateKeyframes
			});
			latest.current = {
				keyframes,
				byName,
				updateKeyframes
			};
			(0, react.useEffect)(() => {
				let live = true;
				(async () => {
					const pins = keyframes.filter((k) => k.image !== "");
					const refits = await Promise.all(pins.map((k) => refitKeyframePinImage(k.image, byName, tw ?? 1344, th ?? 768)));
					if (!live) return;
					const changed = /* @__PURE__ */ new Map();
					for (let i = 0; i < pins.length; i++) {
						const refit = refits[i];
						if (refit !== void 0 && refit !== pins[i].image) changed.set(pins[i].frame, refit);
					}
					if (changed.size === 0) return;
					const now = latest.current.keyframes;
					if (!now.some((pin) => changed.get(pin.frame) !== void 0 && changed.get(pin.frame) !== pin.image)) return;
					latest.current.updateKeyframes(now.map((pin) => {
						const refit = changed.get(pin.frame);
						return refit !== void 0 && refit !== pin.image ? {
							...pin,
							image: refit
						} : pin;
					}));
				})();
				return () => {
					live = false;
				};
			}, [
				keyframes,
				tw,
				th,
				byName
			]);
		}
		// src/ui/studio/useDerivedView.ts
		/**
		* h3-timeline studio split (2026-09-06) — PURE MOVE from
		* ui/studio/component.tsx. No behavior change: headers/footers are new,
		* every logic line is verbatim from the monolith (source range noted).
		*/
		/** The filmstrip derivation — PURE, so the wall that judges the
		*  reshoot hero rides the same function the hook renders (never a
		*  copy of the tiers). One caller: the memo below.
		* @param res the stage's result (the estate's normalized CardResult)
		* @returns the window tiles plus the final cut */
		function filmstripOf(res) {
			const arts = res?.artifacts ?? {};
			const urls = Array.isArray(res?.assetUrls) ? res.assetUrls : [];
			const stagedEcho = (n) => /__[0-9a-f]{12}\.[A-Za-z0-9]+$/.test(n);
			const windowIndexOf = (n) => {
				const legacy = /^video_w(\d+)_/.exec(n);
				if (legacy !== null) return Number(legacy[1]);
				const real = /(?:^|[/_])h3_t4_w(\d+)_\d+_\.mp4$/.exec(n);
				if (real !== null) return Number(real[1]);
				return null;
			};
			const windows = Object.keys(arts).filter((n) => windowIndexOf(n) !== null && !n.endsWith("_last_frame") && !n.includes("_seam") && !n.includes("_prev")).filter((n) => typeof arts[n] === "string" && arts[n] !== "").sort((a, b) => {
				return windowIndexOf(a) - windowIndexOf(b);
			}).map((name) => ({
				name,
				url: arts[name]
			}));
			if (urls.length > 1) {
				const have = new Set(windows.map((w) => w.url));
				for (let i = 1; i < urls.length; i++) {
					const u = urls[i];
					if (!u || have.has(u)) continue;
					have.add(u);
					const m = /window(\d+)_video/.exec(u);
					windows.push({
						name: m ? `video_w${m[1]}_main` : u.split("/").pop(),
						url: u
					});
				}
			}
			const filmName = Object.keys(arts).find((n) => !stagedEcho(n) && /(?:^|[/_])h3_t4_film(?:_[a-z0-9][a-z0-9-]*)?_\d+_\.mp4$/.test(n));
			const filmUrl = filmName !== void 0 && typeof arts[filmName] === "string" && arts[filmName] !== "" ? arts[filmName] : "";
			const heroUrl = typeof res?.url === "string" && res.url !== "" && !stagedEcho(res.url) ? res.url : "";
			const namedVideo = Object.entries(arts).find(([name, url]) => typeof url === "string" && url !== "" && refGenreOf(name, url) === "video" && !stagedEcho(name) && !/(?:^|[/_])h3_t4_w\d+_\d+_\.mp4$/i.test(name) && !/^video_w\d+_/.test(name))?.[1];
			const flatVideo = urls.find((url) => refGenreOf("", url) === "video" && !stagedEcho(url) && !/(?:^|[/_])h3_t4_w\d+_\d+_\.mp4$/i.test(url) && !/(?:^|\/)video_w\d+_/.test(url));
			return {
				windows,
				final: filmUrl !== "" ? filmUrl : heroUrl !== "" && refGenreOf("", heroUrl) === "video" ? heroUrl : typeof namedVideo === "string" ? namedVideo : flatVideo ?? null
			};
		}
		/** Upstream vocabulary, filmstrip, bar-space memos (tenant §10).
		*  Verbatim lines 2474–2628. */
		function useDerivedView(args) {
			const { upstreams, stage, calls, layerA, keyframes, filmMap, filmFromDoc, selected, fps, totalFrames, artifactIndex, docParams } = args;
			const sourceOptions = (0, react.useMemo)(() => {
				const opts = [];
				for (const u of upstreams ?? []) {
					const arts = u.result?.artifacts;
					if (!arts) continue;
					for (const name of Object.keys(arts)) opts.push({
						title: u.title,
						name
					});
				}
				return opts;
			}, [upstreams]);
			const linkGroups = (0, react.useMemo)(() => {
				const out = [];
				for (const u of upstreams ?? []) {
					const arts = u.result?.artifacts;
					if (!arts) continue;
					for (const [name, url] of Object.entries(arts)) if (typeof url === "string" && url && (0, _melite_card_base_client.isImageUrl)(url)) out.push({
						name,
						url,
						title: u.title
					});
				}
				return out;
			}, [upstreams]);
			const guideLinks = (0, react.useMemo)(() => {
				const out = {
					clip: [],
					audio: []
				};
				for (const u of upstreams ?? []) {
					const arts = u.result?.artifacts;
					if (!arts) continue;
					for (const [name, url] of Object.entries(arts)) {
						if (typeof url !== "string" || url === "") continue;
						const genre = refGenreOf(name, url);
						if (genre === "video") out.clip.push({
							name,
							url,
							title: u.title
						});
						else if (genre === "audio") out.audio.push({
							name,
							url,
							title: u.title
						});
					}
				}
				return out;
			}, [upstreams]);
			const filmstrip = (0, react.useMemo)(() => filmstripOf(stage.result), [stage.result]);
			const prompts = (0, react.useMemo)(() => callsToPrompts(calls, layerA.fps), [calls, layerA.fps]);
			const lanes = (0, react.useMemo)(() => {
				const ls = keyframesToLanes(keyframes);
				const byName = artifactIndex?.byName;
				if (byName === void 0) return ls;
				return ls.map((l, i) => {
					if (l.thumbUrl !== void 0 || keyframes[i] === void 0) return l;
					const resolved = byName.get(keyframes[i].image);
					return resolved === void 0 ? l : {
						...l,
						thumbUrl: resolved
					};
				});
			}, [keyframes, artifactIndex]);
			/** The film's OWN duration off the player (master-axis fallback): a
			*  run whose metadata carries no probed map still sizes the bar from
			*  the rendered film, never from the plan frames. */
			const [filmDurSec, setFilmDurSec] = (0, react.useState)(0);
			const barTotal = (0, react.useMemo)(() => {
				const bag = docParams?.edit;
				if (!Array.isArray(bag) || bag.length === 0) return void 0;
				const entry = bag[0];
				if (typeof entry !== "object" || entry === null) return void 0;
				const rec = entry;
				const length = Number(rec.window_length);
				if (!Number.isFinite(length) || length <= 0) return void 0;
				const start = Number(rec.window_start);
				return (Number.isFinite(start) && start > 0 ? Math.round(start) : 0) + Math.round(length);
			}, [docParams]) ?? filmMap?.totalFrames ?? (filmDurSec > 0 ? Math.round(filmDurSec * (filmMap?.fps ?? fps)) : totalFrames);
			const barPrompts = (0, react.useMemo)(() => filmMap ? prompts.map((p) => ({
				...p,
				start_frame: filmFromDoc(p.start_frame),
				end_frame: filmFromDoc(p.end_frame)
			})) : prompts, [
				prompts,
				filmMap,
				filmFromDoc
			]);
			const barLanes = (0, react.useMemo)(() => filmMap ? lanes.map((k) => ({
				...k,
				frame: filmFromDoc(k.frame)
			})) : lanes, [
				lanes,
				filmMap,
				filmFromDoc
			]);
			/** Every prompt segment flattened into the bar's BEATS row (under the
			* calls): id `beat-i-j`, end_frame translated to the bar's INCLUSIVE
			* vocabulary (the doc's end is exclusive), color = the call's prompt
			* color so a segment reads as belonging to its call. */
			/** (Layer A NLE) the Music row's clips in BAR space: both endpoints
			* through filmFromDoc (identity with no film map), width = the mapped
			* span — a clip crossing a trim boundary narrows like the calls do. */
			const barAudioClips = (0, react.useMemo)(() => (layerA.audio_clips ?? []).map((c) => {
				const g0 = filmFromDoc(c.start_frame);
				const g1 = filmFromDoc(c.start_frame + c.dur_frames);
				return {
					id: c.id,
					name: c.name,
					start_frame: g0,
					dur_frames: Math.max(1, g1 - g0),
					gain: c.gain,
					class: c.class,
					text: c.text
				};
			}), [layerA.audio_clips, filmFromDoc]);
			/** THE PIN MAP (2026-09-22, the door-guard UX arm): which calls'
			* spans carry a dialogue/sfx clip — those windows PIN, and the
			* pinned window's normal audio doors stand down (the CallCard
			* grays the Ref audios bucket; the compose owns the real wall —
			* this is the BEFORE-the-Run hint, doc-space overlap mirroring
			* the stamp law's doc-span arm). */
			const voicePinnedCalls = (0, react.useMemo)(() => {
				const set = /* @__PURE__ */ new Set();
				calls.forEach((call, i) => {
					const sf = call.start_frame, ef = call.end_frame;
					for (const c of layerA.audio_clips ?? []) {
						const cls = c.class ?? (c.text ? "dialogue" : "music");
						if (cls !== "dialogue" && cls !== "sfx") continue;
						if ((c.dur_frames ?? 0) <= 0) continue;
						if (c.start_frame < ef && c.start_frame + c.dur_frames > sf) {
							set.add(i);
							break;
						}
					}
				});
				return set;
			}, [calls, layerA.audio_clips]);
			/** THE BLOCKER (2026-09-22, the operator's lane-collision law):
			* the D-M-E clips and the normal audio inputs are MUTUALLY EXCLUSIVE
			* at authoring time — reference audio wired on ANY call locks the
			* lanes (no adds on ANY lane); ANY clip present locks the Ref audios
			* buckets on EVERY call. Doc-level, both directions, blunt on
			* purpose: the compose door guard stays only as the silent backstop
			* for docs that already carry both (it strips, never crashes). */
			const refAudiosPresent = (0, react.useMemo)(() => calls.some((c) => !!(c.refs?.audios ?? "").trim()), [calls]);
			const audioClipsPresent = (layerA.audio_clips?.length ?? 0) > 0;
			/** Window render → call clip (previews INSIDE the bar clips): window
			* index ↔ call index 1:1 (best effort — a forced mid-call split
			* shifts later windows; index-based like the artifact naming). */
			const callPreviews = (0, react.useMemo)(() => Object.fromEntries(filmstrip.windows.slice(0, calls.length).map((w, i) => [`call-${i}`, w.url])), [filmstrip.windows, calls.length]);
			/** THE COMMISSIONS (§9 of the multiwindow unification audit): one row
			*  per ARMED mod bag — the bag's entry seats, and (extend) the window
			*  composition the compose door will build. Read-only: the studio
			*  authors no bag, so there is no op overlay to fold in — the durable
			*  row IS the truth. */
			const commissions = (0, react.useMemo)(() => deriveCommissions(docParams), [docParams]);
			return {
				sourceOptions,
				linkGroups,
				guideLinks,
				filmstrip,
				prompts,
				lanes,
				filmDurSec,
				setFilmDurSec,
				barTotal,
				barPrompts,
				barLanes,
				barAudioClips,
				callPreviews,
				selectedBarId: selected ? `call-${selected.callIdx}` : null,
				voicePinnedCalls,
				refAudiosPresent,
				audioClipsPresent,
				commissions
			};
		}
		// src/ui/studio/component.tsx
		let readManageLane;
		/** Seat the studio's manage lane (the client entry's apply calls
		*  this; `undefined` unseats — the honest-empty arm a host without
		*  the manage contribution meets). */
		function seatStudioManageLane(reader) {
			readManageLane = reader;
		}
		/** The envelope's stems row, wire-checked (the manage envelope's
		*  data is a JSON value at the wire boundary — the stems row is
		*  trusted only as far as it is a string array). @param envelope -
		*  the manage door's ManageEnvelopeRow. @returns the refmods stems,
		*  or empty when the answer carries none. */
		function stemsOfEnvelope(envelope) {
			const stems = envelope.data?.stems;
			return Array.isArray(stems) ? stems.filter((stem) => typeof stem === "string") : [];
		}
		/** THE LISTING, LOADED ONCE (AbortSignal-lawful, no waterfall — the
		*  fetch fires in the mount effect's own pass, beside every other
		*  mount fetch, and aborts with the surface). Every miss — absent
		*  manage remote, door refusal, engine down, pack absent — lands on
		*  the SAME honest empty: the manual path fallback is the only
		*  other writer, and no miss ever throws across a render. */
		function useModsListing() {
			const [stems, setStems] = (0, react.useState)([]);
			(0, react.useEffect)(() => {
				const ctrl = new AbortController();
				(async () => {
					try {
						const settled = await (readManageLane?.() ?? (0, _melite_card_base_client.manageRemote)()).act({ action: "refmods_list" }, ctrl.signal);
						if (ctrl.signal.aborted) return;
						if (settled.ok === true) setStems(stemsOfEnvelope(settled.value));
					} catch {}
				})();
				return () => {
					ctrl.abort();
				};
			}, []);
			return stems;
		}
		function VideoTimelineStudio(owner) {
			const { stage, upstreams } = projectH3StageViewProps(owner);
			const running = isLiveRunStatus$1(owner.runStatus);
			const onSave = owner.onPatch;
			const doc = useShownDoc(stage, onSave);
			const { calls, keyframes, layerA } = doc;
			const modsListing = useModsListing();
			const { spec: knobSpec } = (0, _melite_card_base_client.useFormSpec)("h3-timeline");
			const knobFields = (0, react.useMemo)(() => {
				if (knobSpec === null || knobSpec === void 0) return {};
				const out = {};
				for (const f of (0, _melite_card_base_client.fieldsOf)(knobSpec)) out[f.name] = f;
				return out;
			}, [knobSpec]);
			const view = useViewSelection(calls, layerA, stage.id);
			const { selected, fps, totalFrames } = view;
			const film = useFilmSync({
				fps,
				totalFrames,
				keyframes,
				calls,
				setFrameIdx: view.setFrameIdx
			});
			const { seconds, unwired, guideCount, knobOverrides } = film;
			useStudioViewSync({
				totalFrames,
				setFrameIdx: view.setFrameIdx,
				selected,
				setSelected: view.setSelected,
				calls,
				callCardRefs: view.callCardRefs
			});
			const audio = useFilmAudio({
				stage,
				upstreams,
				layerA,
				setLayerA: doc.updateLayerA,
				setLayerAKey: doc.setLayerAKey,
				fps,
				frameIdx: view.frameIdx,
				filmPlaying: film.filmPlaying,
				filmFpsRef: film.filmFpsRef
			});
			const starterOwed = deriveCommissions(stage.params).length === 0;
			const pr = usePromptMutations(doc.updateCalls, starterOwed);
			const handlePromptDelete = (id) => {
				view.setSelected(nextSelectionAfterDelete(selected, id));
				pr.handlePromptDelete(id);
			};
			const enh = useEnhance();
			const mut = useCallMutations(doc.updateCalls, fps);
			const kf = useBeatMutations(keyframes, doc.updateKeyframes);
			useReopenRefit(keyframes, audio.artifactIndex.byName, layerA.width, layerA.height, doc.updateKeyframes);
			const derived = useDerivedView({
				upstreams,
				stage,
				calls,
				layerA,
				keyframes,
				filmMap: audio.filmMap,
				filmFromDoc: audio.filmFromDoc,
				selected,
				fps,
				totalFrames,
				artifactIndex: audio.artifactIndex,
				docParams: stage.params ?? void 0
			});
			const handleDuration = (sec) => derived.setFilmDurSec(sec);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.StudioShell, {
				className: (0, _melite_card_base_client.cn)(studio_module_css_default.studioRoot),
				errors: unwired > 0 ? [{
					id: "unwired",
					message: studioCopy.unwiredWarning(unwired)
				}] : [],
				params: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: studio_module_css_default.railCol,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: studio_module_css_default.docBlock,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: studio_module_css_default.docLines,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									"data-testid": "tl-doc-readout",
									className: studio_module_css_default.tabular,
									children: studioCopy.docReadout({
										calls: calls.length,
										seconds,
										guides: guideCount,
										knobs: knobOverrides
									})
								})
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CallCardsPanel, {
							calls,
							selected,
							setSelected: view.setSelected,
							fps,
							sourceOptions: derived.sourceOptions,
							keyframes,
							handleKeyframeMove: kf.handleKeyframeMove,
							handleKeyframeDelete: kf.handleKeyframeDelete,
							setKeyframeImage: kf.setKeyframeImage,
							kfView: view.kfView,
							exitKfView: view.exitKfView,
							addKeyframeWithImage: kf.addKeyframeWithImage,
							playheadDocFrame: audio.docFromFilm(view.frameIdx),
							deps: {
								selected,
								fps,
								layerA,
								knobFields,
								modsListing,
								callCardRefs: view.callCardRefs,
								artifactIndex: audio.artifactIndex,
								linkGroups: derived.linkGroups,
								guideLinks: derived.guideLinks,
								refArtifacts: audio.refArtifacts,
								handlePromptDelete,
								handlePromptUpdate: pr.handlePromptUpdate,
								enhanceOne: enh.enhanceOne,
								undoEnhance: enh.undoEnhance,
								enhancing: enh.enhancing,
								enhanceErr: enh.enhanceErr,
								enhanceUndo: enh.enhanceUndo,
								setCallSpan: mut.setCallSpan,
								setCallGuide: mut.setCallGuide,
								setCallTransition: mut.setCallTransition,
								setCallRefs: mut.setCallRefs,
								setCallKnob: mut.setCallKnob,
								setLayerAKey: doc.setLayerAKey,
								voicePinnedCalls: derived.voicePinnedCalls,
								audioClipsPresent: derived.audioClipsPresent
							}
						}),
						view.sub === "audio" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							"data-testid": "tl-audio-panel",
							className: studio_module_css_default.panel,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: studio_module_css_default.focusHead,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RailBackButton, { onClick: view.exitSub }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
									tail: studioCopy.audioSubHint,
									children: studioCopy.audioSubTitle
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RunRefsClips, {
								layerA,
								updateAudioClip: audio.updateAudioClip,
								deleteAudioClip: audio.deleteAudioClip
							})]
						}),
						selected == null && view.sub == null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							"data-testid": "tl-run-panel",
							className: studio_module_css_default.runFold,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_melite_card_base_client.SectionLabel, {
								tail: studioCopy.runLayerNote,
								children: studioCopy.runParametersTitle
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: studio_module_css_default.runBody,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RunRecipeEngine, {
									base: stage.params ?? void 0,
									layerA,
									setLayerAKey: doc.setLayerAKey,
									setLayerA: doc.updateLayerA,
									refArtifacts: audio.refArtifacts,
									v2vDoc: {
										calls,
										fps
									},
									onV2vCalls: doc.updateCalls
								})
							})]
						})
					]
				}),
				preview: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StudioPreview, {
					stage,
					running,
					filmstrip: derived.filmstrip,
					filmRef: film.filmRef,
					filmMap: audio.filmMap,
					frameIdx: view.frameIdx,
					barTotal: derived.barTotal,
					fps,
					handleFilmTime: film.handleFilmTime,
					handlePlayingChange: film.handlePlayingChange,
					onDuration: handleDuration
				}),
				bottom: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StudioStripPane, {
					calls,
					fps,
					barPrompts: derived.barPrompts,
					barLanes: derived.barLanes,
					barAudioClips: derived.barAudioClips,
					commissions: derived.commissions,
					barTotal: derived.barTotal,
					frameIdx: view.frameIdx,
					callPreviews: derived.callPreviews,
					selectedBarId: derived.selectedBarId,
					filmMap: audio.filmMap,
					handleBarFrame: film.handleBarFrame,
					handleScrubStart: film.handleScrubStart,
					handleScrubEnd: film.handleScrubEnd,
					handleKeyframeMove: kf.handleKeyframeMove,
					handleKeyframeDelete: kf.handleKeyframeDelete,
					handlePromptUpdate: pr.handlePromptUpdate,
					handlePromptMove: pr.handlePromptMove,
					handlePromptResize: pr.handlePromptResize,
					handlePromptDelete,
					handleExtend: mut.handleExtend,
					addCallAt: mut.addCallAt,
					addFirstWindowCut: mut.addFirstWindowCut,
					setCallTransition: mut.setCallTransition,
					handleTimelineSelect: view.handleTimelineSelect,
					layerA,
					refAudiosBlocked: derived.refAudiosPresent,
					addAudioClip: audio.addAudioClip,
					takeAudioFile: audio.takeAudioFile,
					moveAudioClip: audio.moveAudioClip,
					deleteAudioClip: audio.deleteAudioClip,
					updateAudioClip: audio.updateAudioClip,
					setLayerAKey: doc.setLayerAKey,
					artifactIndex: audio.artifactIndex,
					docFromFilm: audio.docFromFilm,
					keyframes,
					addKeyframeWithImage: kf.addKeyframeWithImage,
					enterKfView: view.enterKfView,
					enterAudioView: view.enterAudioView
				})
			});
		}
		(0, _melite_card_base_client.defineShellDeclaration)({
			preview: { kind: "native" },
			bottom: { kind: "timeline" },
			params: { slots: [] }
		});
		// src/client/index.ts
		/**
		* h3-timeline client entry — the card package's OWN cards.stage.view
		* surface (2026-09-12, the composition-root correction: a card's
		* studio registers from ITS package, never from the bench host —
		* adding a card never touches the host, the DSH plugin contract).
		*
		* THE MOUNT LAW (the studio removal, 2026-08-19: a card is a SEAM and
		* whatever renders its authoring surface is INJECTED): the h3-timeline
		* card's authoring surface is this package's own studio —
		* src/ui/studio/component.tsx (VideoTimelineStudio, the 26-file
		* three-layer NLE tenant the family serves as studio.tenant
		* "video/h3-timeline"). This module is the ADAPTER that mounts it on
		* the bench slot — never a second definition site: the owner props
		* pass through VERBATIM onto the tenant (the one-truth currency,
		* 2026-10-27 — the tenant speaks StageViewOwnerProps and projects
		* its CardStage internally in ui/studio/projection.ts); the document
		* rides stage.params; writes ride onPatch (patchStageParams' partial
		* merge — the E4 write channel, observed ⊆ the family's declared
		* writes); the run rides the host drill's own Run row.
		*/
		(0, _melite_card_base_client.wireContractToastToRowStore)();
		/** The registration (the ui-tool law): the card package registers its
		* own shipped studio's view under its card key. */
		/** The built-in registration (the ui-tool law, verbatim — the
		* module namespace IS the plugin: the loader consumes name/inject/apply). */
		const name = "h3TimelineStudio";
		const inject = ["slots"];
		const registerStageView = (0, _melite_card_base_client.defineStageViewRegistration)("h3-timeline", H3TimelineStudio);
		/** The row's apply: the keyed-seam registration, PLUS the one manage
		*  seat this studio speaks (THE REFMODS LISTING DOOR's client arm,
		*  2026-11-05). The deck's assets-tab pattern, studio-shaped: the
		*  deck seats `ctx.remote.manage` at apply because its static estate
		*  inject makes that read legal — a studio's would park it (the fifth
		*  receipt), so the seat arms over the SAME inject-free reflect seam
		*  the factory's lazy bind rides and is READ at verb time, when the
		*  mounter's $mount has long landed. A host without the manage
		*  contribution answers undefined — the tenant's honest-empty, the
		*  manual fallback unchanged (studios still boot without it). */
		function apply(ctx) {
			registerStageView(ctx);
			seatStudioManageLane(() => ctx.get("remote.manage"));
		}
		/** The timeline surface — registered under key 'h3-timeline'. The
		* ADAPTER: the tenant mounted verbatim on the owner props — the
		* projection lives inside the tenant (ui/studio/projection.ts),
		* never here. */
		function H3TimelineStudio(props) {
			return (0, react.createElement)("div", {
				"data-testid": "h3-studio-tenant",
				style: {
					height: "100%",
					minHeight: 0
				}
			}, (0, react.createElement)(VideoTimelineStudio, props));
		}
		exports.H3TimelineStudio = H3TimelineStudio;
		exports.apply = apply;
		exports.inject = inject;
		exports.name = name;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map
