# When to re-inject an instruction: primary-source notes

Evidence only. Quotes are verbatim from pages fetched 2026-11-06. "Reading" is not a source claim. No design recommendation is made here.

Scope: prior art for deciding *when* to re-inject an instruction from observables (tool calls, token distance, turn count, cache usage), not from model internals.

## (a) Attention-to-instruction metrics, and whether they need open weights

**Attention Tracker** (Hung, Ko, Rawat, Chung, Hsu, Chen; arXiv:2411.00348v1, 1 Nov 2024). Defines attention on an instruction span from softmax weights of the last input token:

> "where α^{l,h}_i represents the softmax attention weights assigned from the last token of the input prompt to token i in head h of layer l." (HTML math was duplicated on the page; subscripts here are de-duplicated. The words are as printed.)

They name a "distraction effect": "specific attention heads, termed important heads, shift focus from the original instruction to the injected instruction." Evaluated models are open-weight (Qwen2-1.5B-Instruct, Phi-3-mini-4k-instruct, Meta-Llama-3-8B-Instruct, Gemma-2-9b-it). Limitation, verbatim:

> "A limitation of our approach is its reliance on internal information from LLMs, such as attention scores, during inference for attack detection. For closed-source LLMs, only model developers typically have access to this internal information, unless aggregated statistics, such as focus scores, are made available to users."

**SpotLight** (Venkateswaran and Contractor; arXiv:2505.12025v1, 17 May 2025). "LLMs do not always attend to these instructions reliably." Method: "SpotLight is implemented as a lightweight plug-and-play hook that integrates seamlessly with existing HuggingFace Transformers based LLM inference pipelines." The paper does not state a closed-API result. Reading: a Transformers attention hook is not something a text-only messages API returns.

**InstABoost** (Guardieiro, Khare, Stein, Wong; arXiv:2506.13734v3, 26 Mar 2026). "We prove that boosting attention to instruction tokens tilts this competition, making it harder for context to override instruction-following." Setup, verbatim:

> "We use the Meta-Llama-3-8B-Instruct model, as the steering methods we evaluate require access to internal activations and attention scores"

**AttnTrace** (Wang, Geng, Chen, Jia; arXiv:2508.03793v1, 5 Aug 2025). They traceback with an open model even when the generator is closed:

> "as the internal attention weights of closed-source LLMs are not accessible."

**Hypothesis check.** These papers measure or steer attention on instruction tokens from attention weights (or activations). Attention Tracker and AttnTrace state that closed-source models do not expose those weights to users. None of the papers read supply a closed-API substitute that estimates "attention on these tokens has faded" from token distance, turn count, or cache hits.

Anthropic's engineering post is not an attention-map measurement. "Effective context engineering for AI agents" (Anthropic Engineering, published 29 Sep 2025, https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents):

> "LLMs have an “attention budget” that they draw on when parsing large volumes of context. Every new token introduced depletes this budget by some amount"

No functional form or compliance numbers are given. The same page describes n² pairwise token relationships as the architectural reason. That is a qualitative claim, not a detector.

## (b) Proxies a harness can see, and reported functional forms

What was *not* found in the sources read: a fitted exponential, power-law, or step function of **token distance since a specific instruction last appeared** → instruction-compliance probability, with coefficients. The curves below are different independent variables. Do not collapse them.

**Position of the relevant span (not the instruction).** Liu et al., "Lost in the Middle," arXiv:2307.03172v3, 20 Nov 2023. Multi-document QA and key-value retrieval. Figure 1 caption:

> "Changing the location of relevant information ... results in a U-shaped performance curve—models are better at using relevant information that occurs at the very beginning (primacy bias) or end of its input context (recency bias), and performance degrades significantly when models must access and use information located in the middle of its input context."

Prose number: when the answer passage is in the middle, "GPT-3.5-Turbo’s performance on the multi-document question task is lower than its performance when predicting without any documents (i.e., the closed-book setting; 56.1%)." Table 1 also lists GPT-3.5-Turbo closed-book 56.1% and oracle 88.3%. A separate comparison: instruction fine-tuning "slightly reduces the worst-case performance disparity from nearly 10% ... to around 4%." No exponential or power-law fit is stated. The U-shape is the reported form. Position is observable by whoever builds the prompt; the paper also ran closed APIs (OpenAI, Anthropic) but did not read their attention.

**Input length (padding), monotonic drop, no named curve family.** Levy, Jacoby, Goldberg, "Same Task, More Tokens," arXiv:2402.14848v1, 19 Feb 2024 (ACL 2024 long paper).

> "LLMs quickly degrade in their reasoning capabilities, even on input length of 3000 tokens, which is much shorter than their technical maximum (on average over all tested models, a drop in accuracy from 0.92 to 0.68)." (Page HTML printed `0.920.92` and `0.680.68`; the decimals are de-duplicated here.)

They also report that accuracy "decreases with length for all models" even when added tokens are not new evidence (Figure 3, as described in prose). "Monotone" in this paper names a reasoning task (MonoRel), not a fitted decay law.

**Claimed context vs usable length, step threshold.** Hsieh et al., RULER, arXiv:2404.06654v3, 6 Aug 2024.

> "almost all models exhibit large degradation on more complex tasks in Ruler as sequence length increases. While all models claim context size of 32k tokens or greater, our results indicate that only half of them can effectively handle sequence length of 32K by exceeding a qualitative threshold."

Threshold definition in the results table note: "The performance exceeding the Llama2-7B performance at 4K (85.6%) is underlined. The effective context length is the maximum length passing this threshold." That is a step at 85.6% of a reference score, not a compliance-vs-distance formula.

**Instruction count (density), three named curve families.** Jaroslawicz, Whiting, Shah, Maamari, IFScale, arXiv:2507.11538v1, 15 Jul 2025. 500 keyword-inclusion instructions; 20 models. "even the best frontier models only achieve 68% accuracy at the max density of 500 instructions." Figure 1 caption names three patterns:

> "(1) threshold decay—near-perfect performance until a critical density, then rising variance and decreased adherence (reasoning models like o3, gemini-2.5-pro), (2) linear decay (gpt-4.1, claude-sonnet-4), and (3) exponential decay (gpt-4o, llama-4-scout)."

Section 4.4 restates exponential decay as "rapid early degradation followed by performance stabilization at low accuracy floors" and exemplifies "claude-3.5-haiku and llama-4-scout" (not the same pair as the caption). "all exponential decay patterns appear to level off around similar accuracy floors (7-15%)." Linear: "accuracy decreasing approximately linearly." Appendix table, claude-3.5-haiku accuracy: 98.0% (10 instructions), 78.0% (50), 43.4% (100), 16.6% (250), 8.5% (500). Primacy (error rate in the final third of the instruction list divided by error rate in the first third) "peak around 150-200 instructions, then level off or decrease"; "at extreme densities (300+ instructions) ... most ratios converging toward 1.0–1.5." No fitted equation coefficients are in the prose extracted. The independent variable is instruction count and list position, not tokens since the instruction was last shown.

**Preceding conversation rounds, exponential trend line, coefficients not in prose.** Han, "Can Language Models Follow Multiple Turns of Entangled Instructions?", arXiv:2503.13222v1, 17 Mar 2025.

> "The performance decreases on GPT-4o on a selection of tasks as the preceding conversation contains more and more rounds. The trend line is fit with the best exponential function."

"five out of nine tasks show consistent decreasing trends of scores as the number of historical rounds increases." The extracted prose does not give the fitted parameters.

**Single-turn vs multi-turn task success, not a per-turn decay law.** Laban, Hayashi, Zhou, Neville, "LLMs Get Lost In Multi-Turn Conversation," arXiv:2505.06120v1, 9 May 2025.

> "all the top open- and closed-weight LLMs we test exhibit significantly lower performance in multi-turn conversations than single-turn, with an average drop of 39% across six generation tasks."

"Analysis of 200,000+ simulated conversations decomposes the performance degradation into two components: a minor loss in aptitude and a significant increase in unreliability." The paper's contrast is fully specified single-turn vs underspecified multi-turn, not "compliance falls as a function of turns since an instruction."

**Tool-call count.** No paper or vendor doc read reports a relationship between tool-call count and instruction compliance.

**Cache hit/miss.** Observable (see (e)). No source read treats cache hit rate as a compliance predictor. It is documented as a prefix-reuse and billing signal.

## (c) Spaced repetition and scheduled reminders

**MemoryBank** (Zhong, Guo, Gao, Ye, Wang, and further names if present beyond the HTML header block; arXiv:2305.10250v3, 21 May 2023). Schedules *memory retention*, not instruction re-injection. It cites the Ebbinghaus curve and writes:

> "The Ebbinghaus forgetting curve is expressed using an exponential decay model: R=e^{-t/S}, where R is the memory retention, or what fraction of the information can be retained. t is the time elapsed since learning the information. ... S is the memory strength"

"We model S as a discrete value and initialize it with 1 upon its first mention in a conversation. ... We increase S by 1 and reset t to 0." "MemoryBank is versatile in accommodating both closed-source models like ChatGPT and open-source models." The formula is harness-side; it does not need attention maps. It is not a measurement of instruction-following accuracy.

**Claude Code scheduled prompts** (first-party docs, https://code.claude.com/docs/en/scheduled-tasks, fetched 2026-11-06):

> "Use /loop and the cron scheduling tools to run prompts repeatedly, poll for status, or set one-time reminders within a Claude Code session."

`/loop 5m ...` converts an interval to cron. "Supported units are `s` for seconds, `m` for minutes, `h` for hours, and `d` for days." "Seconds are rounded up to the nearest minute." "A session can hold up to 50 scheduled tasks at once." One-shot: "Claude schedules a single-fire task that deletes itself after running" and "pins the fire time to a specific minute and hour using a cron expression." Jitter: "Recurring tasks run late, except a task that runs every five minutes, written `*/5 * * * *`." This is wall-clock scheduling of a prompt, not a forgetting-curve of instruction compliance. The page does not report a compliance measurement.

**Claude Code system reminders** (https://code.claude.com/docs/en/agent-sdk/modifying-system-prompts):

> "System reminders are messages Claude Code adds to the conversation during a session to give Claude context, such as the contents of your CLAUDE.md files or a note that a file changed on disk. Claude Code sends them in the conversation, not in the system prompt"

Listed triggers include hook `additionalContext`, and:

> "Task list nudges: ... a prompt to update the task list when Claude hasn't touched it for several turns"

"several turns" is not given as an integer. The same page says reminders appear "inside a user message." Cache doc (https://code.claude.com/docs/en/prompt-caching) names the tag:

> "Claude Code appends a `<system-reminder>` noting the file changed, and Claude re-reads it if needed."

## (d) Event-triggered vs periodic

Sources read document both mechanisms. They do not compare them on instruction compliance.

Event-shaped, from the docs above: file-changed `<system-reminder>` append; hook `additionalContext`; task-list nudge after "several turns" without a task-list update.

Periodic / clock, from scheduled-tasks: `/loop` interval and cron; one-shot cron. The same page points elsewhere for non-interval alternatives, without a compliance study:

> "Reacting to events as they happen instead of polling: see Channels. ... Keeping the session working turn after turn toward a condition rather than on an interval: see /goal."

A web search for an arXiv comparison of event-triggered vs periodic *instruction* re-injection returned control-theory multi-agent papers and an unrelated instruction benchmark. Those papers were not read and are not used as evidence. No controlled comparison was found in the sources that were read.

## (e) Prompt-cache rules: append vs edit

**Anthropic Messages API** (https://platform.claude.com/docs/en/build-with-claude/prompt-caching, fetched 2026-11-06). Cache is a prefix hash, not a compliance model.

> "Cache prefixes are created in the following order: `tools`, `system`, then `messages`."

> "Because the hash is cumulative, covering everything up to and including the breakpoint, changing any block at or before the breakpoint produces a different hash on the next request."

> "The lookback window is 20 blocks."

Invalidation table: tool-definition changes invalidate tools, system, and messages; `tool_choice` and adding/removing images invalidate messages only; web-search, citations, and speed setting invalidate system and messages. On listed models (Fable 5.1, Mythos 5.1, Fable 5, Mythos 5, Opus 5.5, Opus 4.8, Opus 5, Sonnet 5.5, Haiku 5.5):

> "you can add a new system instruction partway through a conversation without invalidating the system or message caches. Append a `{"role": "system"}` message to `messages` instead of editing the top-level `system` field, so the cached prefix stays unchanged. This feature is not available on Claude Sonnet 5."

Automatic caching moves the breakpoint to the last cacheable block as the conversation grows, so an appended user turn is new input and the prior prefix can still hit. Minimum cacheable length stated on that page: 512 tokens (Fable 5.1, Mythos 5.1, Opus 5.5, Opus 5, Sonnet 5.5, Fable 5, Mythos 5, Haiku 5.5); 2,048 (Mythos Preview, Opus 4.7); 4,096 (Opus 4.6, Opus 4.5); 1,024 (Opus 4.8, Sonnet 5, Sonnet 4.6, Sonnet 4.5, and the sentence continues to further models). Default TTL 5 minutes; 1-hour writes are 2× base input; 5-minute writes are 1.25×; reads are 0.1× base except footnotes (0.025× on Fable 5.1 and Mythos 5.1; 0.05× on Opus 5.5 and Sonnet 5.5). Observability: `cache_creation_input_tokens` and `cache_read_input_tokens` in `usage`. Both 0 means the prompt was not cached.

**OpenAI** (https://developers.openai.com/api/docs/guides/prompt-caching, markdown fetched 2026-11-06):

> "Cache reuse requires the entire rendered prefix to match. If content or a relevant setting changes before a breakpoint, the prefix after that change cannot match the existing cache entry."

> "Suppose request 1 ends with a user message containing `Content A`, then follow-up request 2 extends that same message to `Content A + Content B`. ... request 2 does not reuse the prefix saved there. ... When the conversation structure permits, preserve the original message and append a new message instead."

Reported `cached_tokens` "is calculated by subtracting the hidden system tokens from the last matched breakpoint, then rounding down to the nearest multiple of 128." Retention `in_memory`: "Entries typically remain active for around 5 to 10 minutes of inactivity, up to one hour." GPT-5.6+ default writes "cost 1.25× the standard, uncached input-token rate for the default 30-minute lifetime"; 12-hour minimum lifetime writes "2.5× ordinary input"; reads "0.1× the ordinary input rate on most of these models."

**Claude Code's own cache page** aligns append-vs-edit with the API rule. "Actions that keep the cache" "either append to the end of the conversation or don't touch the request at all." File edits do not rewrite history; a `<system-reminder>` is appended. Editing CLAUDE.md mid-session "does not invalidate the cache, but the edit also doesn't apply" until `/clear`, `/compact`, or restart. Model switch: "the next request reads the entire conversation history with no cache hits." TTL: five-minute or one-hour, same API. Hit/miss is visible as `cache_read_input_tokens` vs `cache_creation_input_tokens`.

Reading, labeled as such: an appended reminder on a new user or system message is the pattern both vendors say can preserve an earlier prefix; editing earlier text changes the hash from that point forward. That is a cache fact, not a finding that appended reminders restore compliance.

## Table

| Signal | Observable on closed APIs? | Source | Reported relationship to compliance | Numbers or functional form |
| --- | --- | --- | --- | --- |
| Attention weights on instruction tokens | No. Closed-source weights "are not accessible" (AttnTrace); Attention Tracker needs "attention scores" that "only model developers typically have" | Hung et al. 2024, arXiv:2411.00348; Wang et al. 2025, arXiv:2508.03793 | Distraction: important heads shift from original instruction to injected instruction. Not a scheduling curve | Softmax of last input token onto instruction span, per head/layer. AUROC gain "up to 10.0%" is detection, not compliance-vs-distance |
| Attention steering (boost / hook) | No for the method as specified. InstABoost: "require access to internal activations and attention scores." SpotLight: HuggingFace hook | Guardieiro et al. 2026, arXiv:2506.13734v3; Venkateswaran and Contractor 2025, arXiv:2505.12025 | Boosting attention to instruction tokens "tilts this competition" against context override (proof claim). Excessive boost "can suppress task-relevant context" | InstABoost: constant added to a subset of attention logits. No closed-API decay law |
| Position of relevant passage in the prompt | Yes, if the harness built the prompt. Paper also called closed APIs | Liu et al. 2023, arXiv:2307.03172v3 | U-shaped use of relevant information (primacy and recency). Middle can be worse than no documents | U-shape, not exponential/power/step. GPT-3.5-Turbo middle < closed-book 56.1%. Oracle 88.3% (Table 1). Instruction-tuning disparity "nearly 10%" to "around 4%" (different comparison) |
| Input length / padding tokens | Yes (harness token count; they also called APIs) | Levy, Jacoby, Goldberg 2024, arXiv:2402.14848 | Reasoning accuracy falls as the same task is padded | Average drop 0.92 → 0.68 at 3000 tokens. "decreases with length"; no named exponential/power fit in prose |
| Sequence length vs claimed context | Yes for the benchmark scores; models included closed APIs in the paper's broader set | Hsieh et al. 2024, arXiv:2404.06654v3 | "large degradation" on complex RULER tasks as length increases | Step: effective length = max length passing Llama2-7B @ 4K (85.6%). Half of models claiming ≥32k pass 32k on that threshold |
| Instruction density (count in one prompt) | Yes (harness). Evaluated closed and open models | Jaroslawicz et al. 2025, arXiv:2507.11538 | Accuracy falls as instruction count rises. Three families named | Threshold (o3, gemini-2.5-pro, stable through ~150+); linear (gpt-4.1, claude-sonnet-4 in caption; claude-3.7-sonnet in §4.4); exponential (caption: gpt-4o, llama-4-scout; §4.4 examples: claude-3.5-haiku, llama-4-scout). Floors "7-15%". Best models 68% at 500. Haiku 3.5: 98.0/78.0/43.4/16.6/8.5% at 10/50/100/250/500. No coefficients |
| Position inside an instruction list (primacy ratio) | Yes if the harness ordered the list | Same IFScale paper | Later instructions violated more than earlier ones at moderate density | Ratio of final-third errors to first-third errors. Peaks ~150–200 instructions; at 300+ most ratios "1.0–1.5" |
| Preceding conversation rounds | Yes (turn count) | Han 2025, arXiv:2503.13222 | GPT-4o score falls as historical rounds increase, on a subset of tasks | "best exponential function" trend line. 5 of 9 tasks decrease. Coefficients not in extracted prose |
| Single-turn vs multi-turn (underspecified) | Yes | Laban et al. 2025, arXiv:2505.06120 | Multi-turn lower than single-turn on the same tasks | Average drop 39% across six generation tasks; 200,000+ conversations. Not a per-turn formula |
| Time since a memory was stored | Yes (harness clock). Not an instruction-compliance signal in the paper | Zhong et al. 2023, arXiv:2305.10250v3 | Memory retention, not instruction following | R=e^{-t/S}. S starts at 1; +1 and t=0 on recall |
| Token distance since the instruction text last appeared | Countable by a harness. No paper read models compliance as a function of that distance | — | Not reported in sources read | — |
| Tool-call count | Yes (harness sees tool calls) | — | Not reported in sources read | — |
| Cache hit vs miss | Yes. Anthropic: `cache_read_input_tokens`, `cache_creation_input_tokens`. OpenAI: `cached_tokens` | Anthropic prompt-caching docs; OpenAI prompt-caching docs; Claude Code prompt-caching docs | Not reported as related to compliance. Documented as prefix reuse and price | Exact prefix match (binary from the changed token onward). Anthropic lookback 20 blocks. Min length 512–4096 by model. OpenAI `cached_tokens` rounded down to a multiple of 128. TTLs: Anthropic 5 min default / 1 h; OpenAI `in_memory` ~5–10 min inactivity, up to 1 h; GPT-5.6+ write lifetime 30 min default |
| Idle turns without a task-list update | Yes inside Claude Code (harness). "several" is not a published integer | Claude Code, modifying system prompts | Documented as a nudge trigger, not as a measured compliance curve | "several turns" (no integer) |
| File-changed / hook events | Yes inside Claude Code | Claude Code prompt-caching and system-prompt docs | Documented as when a `<system-reminder>` or hook `additionalContext` is appended. No compliance A/B | Event append, not a decay function |
| Wall-clock interval | Yes (`/loop`, cron) | Claude Code scheduled-tasks | Documented scheduling. No compliance measurement | Cron; example `/loop 5m`; max 50 tasks/session; seconds rounded up to 1 minute; jitter on recurring tasks |

## Reading vs source (do not treat as measurements)

- A math function of token distance is not, in these papers, a measurement of attention fade. Attention fade as defined by Attention Tracker is a change in attention weights. Distance/length/turn papers measure task accuracy.
- IFScale's "exponential decay" is vs instruction *count*, and the caption and §4.4 do not name the same exemplar models. That disagreement is in the paper; it is not resolved here.
- Laban et al. 39% is not evidence that compliance decays smoothly with turn index.
- MemoryBank's exponential is a memory-strength update rule the authors chose, inspired by Ebbinghaus, not a fit to instruction-following logs.
- Anthropic's "attention budget" sentence does not specify how much each token depletes, or a re-injection time.
- Appended reminders being cache-friendly is a prefix-hash rule. It is not evidence that appending restores compliance.

## Sources actually read

- https://arxiv.org/html/2411.00348v1 — Attention Tracker (Hung et al., 2024)
- https://arxiv.org/html/2505.12025v1 — SpotLight (Venkateswaran and Contractor, 2025)
- https://arxiv.org/html/2506.13734 — InstABoost (Guardieiro et al., v3, 2026)
- https://arxiv.org/html/2508.03793v1 — AttnTrace (Wang et al., 2025)
- https://arxiv.org/html/2307.03172 — Lost in the Middle (Liu et al., v3, 2023)
- https://arxiv.org/html/2402.14848v1 — Same Task, More Tokens (Levy, Jacoby, Goldberg, 2024)
- https://arxiv.org/html/2404.06654 — RULER (Hsieh et al., v3, 2024)
- https://arxiv.org/html/2507.11538 — IFScale (Jaroslawicz et al., 2025)
- https://arxiv.org/html/2503.13222v1 — Multiple turns of entangled instructions (Han, 2025)
- https://arxiv.org/html/2505.06120v1 — LLMs Get Lost In Multi-Turn Conversation (Laban et al., 2025)
- https://arxiv.org/html/2305.10250 — MemoryBank (Zhong et al., v3, 2023)
- https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents — Anthropic Engineering, 29 Sep 2025
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching and its `.md` export
- https://developers.openai.com/api/docs/guides/prompt-caching.md
- https://code.claude.com/docs/en/agent-sdk/modifying-system-prompts.md
- https://code.claude.com/docs/en/scheduled-tasks.md
- https://code.claude.com/docs/en/prompt-caching.md

HTML author blocks on arXiv sometimes scramble affiliation and email. Names above are those printed before each abstract. arXiv ids are the stable handles.

## Questions not answered

- No source read gives coefficients for compliance as a function of token distance since an instruction last appeared (exponential, power law, or step).
- No source read compares event-triggered vs periodic instruction reminders on compliance. Control-theory "event-triggered" papers turned up in search and were not read.
- Tool-call count vs compliance: no primary source found.
- Cache hit/miss vs compliance: no primary source found.
- IFScale exponential fit parameters, and why the caption and §4.4 name different exemplar models: not in the extracted prose.
- Han exponential fit parameters: not in the extracted prose (may exist only in Figure 7).
- Lost in the Middle position-by-position accuracies live mostly in figures; prose quotes above are the numbers that were in text.
- Claude Code source was not read. "several turns" for the task-list nudge has no integer in the docs page read.
- Full Messages/Responses API schemas were not exhaustively searched for a hidden attention field. The negative claim rests on Attention Tracker, AttnTrace, and InstABoost, plus the usage fields those cache docs actually list.
- ManyIFEval / "Curse of Instructions" (OpenReview) was not fetched; an arXiv API hit for a different multiple-instruction paper (arXiv:2509.21051) was not read.
- MemoryBank's HTML header may omit later authors. The formula quote does not depend on the full list.
