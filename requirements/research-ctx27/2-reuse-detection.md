# Detecting imminent rewrite of existing code: primary sources

Evidence only. **Measured** means the source states it. **Reading** is not a source claim. Fetched 2026-11-06. SearXNG was unreachable; discovery was the arXiv API plus known official URLs. Nothing below is a design recommendation.

None of the sources read describes a cheap deterministic check that an agent's next tool call is a rewrite of an existing named function, then blocks that call and tells the model to search. Retrieval-before-generation, clone fingerprints, and harness gates are documented separately.

## (a) Retrieval before generation

**RepoCoder** (Zhang et al., arXiv:2303.12570, accepted EMNLP 2023). https://arxiv.org/abs/2303.12570

Measured: "incorporating a similarity-based retriever and a pre-trained code language model in an iterative retrieval-generation pipeline." Retriever is a sparse bag-of-words model; similarity is Jaccard, `Jaccard(S_q, S_c) = |S_q ∩ S_c| / |S_q ∪ S_c|`. Sliding window over repository lines. For line and API completion, generated-completion token cap, window length `S_w`, and slide `S_s` "are set to 100, 20, and 10 respectively. For function body completion, these values are adjusted to 500, 50, and 10. The maximum number of retrieved snippets (K) is set to 10." Metrics: Exact Match (EM) and Edit Similarity (ES). "The absolute improvements in the Exact Match (EM) and Edit Similarity (ES) scores exceed 10% and 8%, respectively" over in-file completion. "With two or more iterations, RepoCoder consistently outperforms the vanilla Retrieval-Augmented Generation (RAG) approach." "the simple sparse retriever achieves equivalent performance" to a UniXcoder dense retriever (Appendix B).

Failure modes they report: "a majority of failures are caused by misleading retrieved code, which leads to incorrect predictions. For instance, the same API may have different sets of parameters across different files." Also: "the model’s predictions are not always suitable for retrieval" because a fixed-length predicted query "may include noisy code." "many cases in the line and API datasets are actually correct despite being evaluated as incorrect by the EM score." Needs model internals: no.

**RLPG** (Shrivastava, Larochelle, Tarlow, ICML 2023, arXiv:2206.12839). https://arxiv.org/abs/2206.12839

Measured: "Our technique doesn’t require any access to the weights of the LLM." Prompt proposals take repo context (imports, parent class, sibling files, and so on). Hole-wise success rate on the test split (Table 3): Codex 58.73%; Oracle 79.63% (relative +35.58%); Random 58.13% (relative −1.02%); File-level BM25 63.14% (+7.51%); Fixed Prompt Proposal 65.78% (+12.00%); RLPG-BM25 66.41% (+13.07%); RLPG-H 68.51% (+16.65%); RLPG-R 67.80% (+15.44%). Abstract: an oracle from the proposals "gives a relative improvement of 36% over Codex." They also report normalized edit distance: Codex 30.73, RLPG-H 22.55 (relative 26.62%). Needs model internals: no (a separate prompt-proposal classifier is trained; the code LLM is black-box).

**ReACC** (Lu et al., ACL 2022, arXiv:2203.07722). https://arxiv.org/abs/2203.07722

Measured: retrieval-augmented completion "inspired by human behaviors of copying from the related code snippets." Hybrid retriever combines dense dual-encoder and sparse (BM25-style) results. Zero-shot partial-query clone detection on CodeNet (Table 2), MAP@100 / precision: CodeBERT Python 1.47 / 4.75; GraphCodeBERT 5.31 / 15.68; BM25 10.32 / 23.17; ReACC-retriever 9.60 / 27.04 (Java MAP@100: BM25 8.67, ReACC 9.31). They write: "We also find that BM25 performs splendidly in this task" and "semantically related codes are likely to be lexically similar." CodeXGLUE PY150 exact match (Table 3): CodeGPT-adapted 42.37, ReACC-bm25 46.07, ReACC-dense 45.32, ReACC-hybrid 46.26. Needs model internals: no.

**CodeRAG-Bench** (Wang et al., arXiv:2406.14497, 2024). https://arxiv.org/abs/2406.14497

Measured: 10 retrievers and 10 LMs. "while retrieving high-quality contexts improves code generation, retrievers often struggle to fetch useful contexts, and generators face limitations in using those contexts effectively." "GPT-4o achieves a 27.4% gain on SWE-Bench" when canonical documents are provided. "chunking documents to 200–800 tokens often gives the best results" and "reranking within this optimal range of 200–800 tokens greatly degrades the results." Figure 5 caption: "RACG helps with relevant contexts (left) and hurts with distracting contexts (right)." BM25 "indexing and searching takes only seconds" (Table 4); dense models are slower and larger. They do not publish a single false-positive rate for "this snippet already exists." Needs model internals: no.

**CrossCodeEval** (Ding et al., NeurIPS 2023 D&B, arXiv:2310.11248). https://arxiv.org/abs/2310.11248

Measured: examples "strictly require cross-file context." Retrieval: "We use BM25 … and use the top-5 similar code snippets as the cross-file context." "the best-performing StarCoder model at 15.5B size only reports 8.82% code exact match in Python" with in-file context only. "StarCoder model reports up to 3.0× and 4.5× better exact code match when including retrieved and retrieved with reference context respectively." Table 2, StarCoder-15.5B code match EM/ES: Python 8.82/61.08, +Retrieval 15.72/66.28, +Retrieval w/ Ref. 21.01/68.66; TypeScript 6.35/51.22, +Retrieval 8.31/44.87, +Ref. 11.02/46.67. Reading (not stated by the authors): the published TypeScript ES falls under +Retrieval even while EM rises. Needs model internals: no.

## (b) Deterministic similarity of a snippet against existing code

**SourcererCC** (Sajnani, Saini, Svajlenko, Roy, Lopes, ICSE 2016, arXiv:1512.06448). https://arxiv.org/abs/1512.06448

Measured: token-based detector, optimized inverted index, "Filtering heuristics based on token ordering." Overlap similarity "is computed as the number of source tokens shared" by two blocks. Operational threshold in the text: if θ is 0.8 and `max(|B_x|, |B_y|)` is t, the blocks "should at least share ⌈θ|t|⌉ tokens" to be a clone pair. (The HTML extraction of equation (1) showed only the intersection; the denominator is not quoted here.) Configurations in their Table 1: SourcererCC "Min length 6 lines, min similarity 70%, function granularity" on BigCloneBench. They say "the 70% threshold is sufficient to detect the Type-2 clones in practice." BigCloneBench recall they state in prose: Type-1 perfect (100), Type-2 near-perfect (table row: T1 100, T2 98, VST3 93, ST3 61, MT3 5, WT3/T4 0 for all clones; inter-project ST3 48, VST3 86). Precision: 390 pairs inspected, "355 to be true positives, and 35 to be false positives, for a precision of 91%." False positives: "code fragments were syntactically similar, but not clones. For example, unrelated but similar usage of a common API." Same table, under their configs: NiCad all-clones T1/T2/VST3/ST3/MT3/WT3-T4 = 100/100/100/95/1/0 (config: "Min length 6 lines, blind identifier normalization, identifier abstraction, min 70% similarity"); Deckard 60/58/62/31/12/1 (config: "Min length 50 tokens, 85% similarity, 2 token stride"). Pairwise overlap "is also subjected to a fundamental problem that prohibits scalability — O(n²) time complexity." Needs model internals: no.

**NiCad's own paper:** UNVERIFIED. Queen's PDF URLs returned 404. Only the SourcererCC measurements above were fetched.

**DECKARD** (Jiang, Misherghi, Su, Glondu, ICSE 2007). https://www.cs.ucdavis.edu/~su/publications/icse07.pdf

Measured: parse trees mapped to characteristic vectors, clustered by Euclidean distance via locality-sensitive hashing. "Two trees T1 and T2 are σ-similar for a given threshold σ, if δ(T1,T2) < σ" (tree edit distance). They do not compute edit distance at scale; they "approximate tree structures using numerical vectors." JDK experiments vary minT 30 or 50, stride 2 to infinity, Similarity 0.9 to 1.0; detected cloned lines "ranges from 204,263 to 1,943,777." The paper does not report a precision or false-positive rate. The Similarity formula they quote while comparing to CloneDR is CloneDR's, `2H / (2H+L+R)`, not their vector metric. Needs model internals: no.

**Winnowing** (Schleimer, Wilkerson, Aiken, SIGMOD 2003). https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf

Measured: "our algorithm is guaranteed to detect at least one k-gram in any shared substring of length at least w + k − 1." Density "asymptotically 2/(w + 1)"; lower bound for any local algorithm "1.5/(w + 1)." On MOSS experience: "False positives appear to be non-existent, and the infrequent reports of false negatives … have always been tracked back either to implementation bugs or user error." That is an experience report, not a measured rate on function clones. Needs model internals: no. Input: token/k-gram sequence after a parser strips "irrelevant features."

**Broder resemblance / MinHash** (Broder, 1997). https://www.cs.princeton.edu/courses/archive/spring13/cos598C/broder97resemblance.pdf

Measured (definitions, not a code benchmark): documents reduced to a "canonical sequence of tokens"; resemblance `r_w(A,B) = |S(A,w) ∩ S(B,w)| / |S(A,w) ∪ S(B,w)|` on w-shingles; containment `c_w(A,B) = |S(A,w) ∩ S(B,w)| / |S(A,w)|`. Min-wise sampling gives an unbiased estimate of resemblance from a fixed-size sample, implemented with Rabin fingerprints. No false-positive rate on code is reported. Needs model internals: no.

**SimHash** (Manku, Jain, Das Sarma, WWW 2007). https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/33026.pdf

Measured on **web pages, not code**: "for a repository of 8B web-pages, 64-bit simhash fingerprints and k = 3 are reasonable." "Choosing k = 3 is reasonable because both precision and recall are near 0.75." "A very low value misses near-duplicates (false negatives), and a very high value tags incorrect pairs as near-duplicates (false positives)." Needs model internals: no.

**jscpd v5** (tool docs, not a paper). https://github.com/kucherenko/jscpd/blob/master/docs/rust.md and README https://github.com/kucherenko/jscpd/blob/master/README.md

Measured/documented: language-aware tokens, then "A rolling Rabin-Karp hash over the token stream finds every repeated window of at least `--min-tokens` tokens and `--min-lines` lines." Defaults in the options table: `--min-tokens` 50, `--min-lines` 5, `--mode` `mild` (drops whitespace; `weak` also drops comments; `strict` keeps every token). "Token matching cannot find two functions that compute the same result with different code (Type-4 clones)." Opt-in `--semantic` "give[s] a similarity score rather than a proof." Defaults: cross-language cosine `--semantic-threshold` "0.4125 for CodeRankEmbed, 0.6 for a model jscpd has not calibrated"; same-language "0.6375 for CodeRankEmbed." Levels: `high` at least 0.7125 (CodeRankEmbed) "almost always the same function"; `low` "related code pairs here too." `--threshold` is an exit gate on duplication percentage, not a clone-similarity cutoff. A GitHub Action example sets `threshold: 5`. A default for `--threshold` was not in the options table read. Needs model internals: no for the token/AST passes; the semantic pass needs an embedding model, not the agent model's weights.

## (c) Harness gates: block a call, or inject a reminder

**Claude Code hooks.** https://code.claude.com/docs/en/hooks.md (full page fetched)

Measured: `PreToolUse` "Runs after Claude creates tool parameters and before processing the tool call." Exit code 2 "block[s] the tool call"; stderr is the message, shown to Claude as the denial reason, example: `PreToolUse:Bash hook error: …: Blocked: rm commands are not allowed`. JSON `permissionDecision`: `"deny" prevents the tool call`; `"deny"` reason is "shown to Claude." `"allow"` does not skip deny/ask permission rules: "Deny and ask rules are still evaluated regardless of what the hook returns." `additionalContext` is "String added to Claude's context alongside the tool result." `UserPromptSubmit` can `decision: "block"` (reason "Shown to the user" and "Not added to context") or inject `additionalContext`. "Plain stdout and the `additionalContext` value are each injected as a system reminder that starts with the hook's name." Those strings "are capped at 10,000 characters." Exit 2 on `UserPromptSubmit` "Blocks the prompt, so it never reaches Claude." Exit codes other than 0 or 2 are non-blocking unless a failure policy says otherwise. The page does not report false-positive or false-negative rates; hooks are user-written. Needs model internals: no.

**Cursor hooks and rules.** https://cursor.com/docs/hooks.md and https://cursor.com/docs/rules.md

Measured: `beforeShellExecution` / `beforeMCPExecution` return `permission`: `allow` | `deny` | `ask`, plus `user_message` and `agent_message` ("message sent to agent"). "Invalid JSON or a response that doesn't match the hook's schema blocks the action. Crashes, timeouts, and non-zero exit codes other than `2` fail open by default." `failClosed: true` blocks on those failures too. `preToolUse` output: `permission` `allow`|`deny`, `user_message`, `agent_message`, `updated_input`. "`ask` is accepted by the schema but not enforced for `preToolUse` today." Their `block-git.sh` example denies and sends `agent_message` telling the agent to use `gh` instead of `git`. `beforeSubmitPrompt` can set `continue: false` with `user_message` only; no agent-facing field is documented for that event. `additional_context` is documented on post-tool output ("Extra context injected into the conversation after the tool result"), not as a pre-call reminder. Rules: "When applied, rule contents are included at the start of the model context." Types include Always Apply, Apply Intelligently ("When Agent decides it's relevant based on description"), globs, and manual @-mention. The rules page does not mention blocking a tool call (zero uses of "block" or "hook" in the fetched page). No FP/FN rates. Needs model internals: no. Apply Intelligently is a model decision, not a deterministic gate.

**Aider.** https://aider.chat/docs/usage/conventions.html , https://aider.chat/docs/repomap.html , https://aider.chat/docs/usage/lint-test.html

Measured: conventions are a markdown file added to the chat. "It’s best to load the conventions file with /read CONVENTIONS.md or aider --read CONVENTIONS.md. This way it is marked as read-only." That is prompt injection, not a tool-call block. The pages do not document blocking a call. Repo map: "Aider sends a repo map to the LLM along with each change request." It lists files and "key symbols" with "the critical lines of code for each definition." Ranking: "a graph ranking algorithm" on a file-dependency graph; "the most important identifiers, the ones which are most often referenced." `--map-tokens` "defaults to 1k tokens." If more code is needed, "The LLM can ask to see these specific files, and aider will offer to add them to the chat context." Lint/test run **after** edits, not before: "By default, aider will lint any files which it edits." Formatters that exit non-zero "will confuse aider into thinking there’s an actual lint error that needs to be fixed." No FP/FN rates for "this function already exists." Needs model internals: no.

**OpenHands.** https://docs.openhands.dev/sdk/arch/security.md and https://docs.openhands.dev/sdk/guides/security.md

Measured: security analyzers "assess action risk levels" before execution. `LLMSecurityAnalyzer` adds a required `security_risk` argument and uses the model's own label. `ConfirmRisky` (default threshold `HIGH`) requires confirmation when `risk.is_riskier(threshold)`. Rejection can pass a string back: `conversation.reject_pending_actions("User rejected…")`. Defense-in-depth docs: "You need a layer that does not depend on model judgment: something deterministic, local, and fast." `PatternSecurityAnalyzer`: regex on shell/injection fields. `PolicyRailSecurityAnalyzer`: "Deterministic rules evaluated per-segment." They "return a `SecurityRisk` level"; "Setting an analyzer does not automatically change confirmation behavior." Documented limitations: "No hard-deny at the analyzer boundary"; "`execute_tool()` bypasses checks"; "Content past 30k chars is invisible"; "Scanning model reasoning risks false positives on deliberation" (why `thinking_blocks` are not scanned). "It is not: a full shell parser or AST interpreter … A guarantee against novel threats the patterns do not cover." No numeric FP/FN rate. Needs model internals: no. The LLM analyzer needs the model to emit a risk field; the pattern/policy analyzers do not.

**SWE-agent** (Yang et al., arXiv:2405.15793, 2024). https://arxiv.org/abs/2405.15793 and current tree https://github.com/SWE-agent/SWE-agent (default.yaml and `sweagent/tools/commands.py` fetched)

Measured in the paper: "The ACI uses guardrails to prevent common mistakes, and an agent receives specific, concise feedback about a command’s effects at every turn." Search commands "return at most 50 results"; if exceeded, "we do not report the results and instead suggest that the agent write a more specific query." Edit is applied, then `flake8 --isolated --select=F821,F822,F831,E111,E112,E113,E999,E902`. "If however the linting command produces output … the edit is reverted" and a message shows the error, the would-be edit, and the original file. Assumption: "the original codebase … is well-formed." Results they state: GPT-4 Turbo "solves 12.47%" of the SWE-bench test tasks, "successfully solving 12.47% (286 / [denominator])" of the full set and "18.00% (54 / 300) of the Lite split," versus "the previous best resolve rate of 3.8%" for a non-interactive retrieval system. The HTML extract inserts the letters t-r-u-e inside the full-set denominator, so that integer is not quoted. Lite ablation table: with linting 18.0, edit action without that feature 15.0 (↓3.0), no edit 10.3 (↓7.7); summarized search 18.0 vs no search 15.7 (↓2.3); file viewer 100 lines 18.0 vs full file 12.7 (↓5.3). "SWE-agent’s 64% relative increase compared to Shell-only." This is post-execution feedback, not a pre-check that new code duplicates an existing function. `commands.py` on main validates command **signatures at config time** (`ValueError` on bad argument names). It does not implement a runtime blocklist. `config/default.yaml` injects a review message after submit; it does not gate writes against existing functions. Needs model internals: no.

## (d) Guardrail frameworks, tool-call and output checks only

**NeMo Guardrails.** Paper: Rebedea et al., EMNLP 2023 demo, arXiv:2310.10501, https://arxiv.org/abs/2310.10501 . Current docs: https://github.com/NVIDIA-NeMo/Guardrails/blob/develop/docs/configure-rails/guardrail-catalog/tool-calling.mdx and `tool-safety-check.mdx`, `self-check.mdx`.

Measured (current tool-calling doc): IORails "checks every tool call the model emits against the tools you declared. A call must name an allowed tool and supply arguments that satisfy that tool's JSON Schema." "Both rails are local checks. They do not make extra LLM or API calls. They run on every request and fail closed: a violation, a parsing error, or a malformed payload blocks the request." "The IORails engine does not execute tools." Limitations they list: OpenAI Chat Completions shape only; result checks are "structure and linkage only"; "does not enforce response schemas"; linkage is "within a single request, not cross-turn provenance"; non-JSON-Schema dialects are not validated. No FP/FN rate, because the check is schema membership. Tool Safety Check is separate: "judges a tool call's arguments … against safety instructions you write per tool, evaluated by a judge LLM." `@tool_call_validation` "blocks a call to a tool that isn't declared … before the judge ever runs." Self-check docs: "This category of rails relies on prompting the LLM." Empty self-check output is "treat[ed] as unsafe and block[ed]." "You should only use the example self-check prompts as a starting point." Paper, not the tool rails: input+output moderation on a balanced harmful/helpful set, "blocking close to 99% of harmful … and just 2% of helpful requests"; fact-checking rail "overall accuracy of 80%." Needs model internals: no. Structural rails need no model; safety/self-check call a judge model.

**Guardrails AI.** README https://github.com/guardrails-ai/guardrails/blob/main/README.md ; on-fail enum https://github.com/guardrails-ai/guardrails/blob/main/guardrails/types/on_fail.py ; https://guardrailsai.com/guardrails/docs/concepts/error_remediation.md (page body matches the enum; the page's docs-index pointer names snowglobe.so).

Measured: "Guardrails runs Input/Output Guards … that detect, quantify and mitigate" risks, and "help you generate structured data." `OnFailAction` values in source and the remediation page: `noop` (log, continue), `exception`, `reask` ("The prompt used for reasking contains information about which quality criteria failed, which is auto-generated by the validator"), `fix` ("Programmatically fix"; example: `provenance_llm` "will remove any sentences that are estimated to be hallucinated"), `filter` (structured fields only), `refrain` (return `None`), `fix_reask`, `custom`. README example: failed `RegexMatch` raises `Validation failed for field with errors: …`. The fetched pages do not document a pre-tool-call agent gate, and they do not report false-positive rates. `docs/examples/json_function_calling_tools.ipynb` is structured extraction from chat text, not a harness block. Needs model internals: no. Some hub validators call models; the on-fail mechanism itself does not.

## Table

| Technique | Source | Input it needs | Reported accuracy or failure modes | Model internals? |
| --- | --- | --- | --- | --- |
| Iterative Jaccard retrieval then generate | Zhang et al. 2023, arXiv:2303.12570 | Unfinished code + sliding windows of repo lines | EM/ES gains >10% / >8% over in-file; misleading API clones cause most failures; EM misses some correct completions | no |
| Example-specific repo prompt | Shrivastava et al. ICML 2023, arXiv:2206.12839 | Hole window + repo prompt proposals | Test SR 58.73% Codex vs 68.51% RLPG-H; Random −1.02% relative | no |
| Sparse/dense/hybrid code retrieval | Lu et al. ACL 2022, arXiv:2203.07722 | Partial program vs external corpus | Python MAP@100: BM25 10.32 > ReACC 9.60; P@1 23.17 vs 27.04; PY150 EM 42.37 → 46.26 hybrid | no |
| Code RAG benchmark | Wang et al. 2024, arXiv:2406.14497 | Query + datastore (docs, SO, GitHub, tutorials) | Gold docs: GPT-4o +27.4% SWE-bench; distracting contexts hurt; rerank in 200–800 tokens degrades | no |
| BM25 cross-file top-5 | Ding et al. NeurIPS 2023, arXiv:2310.11248 | Prefix + other files in the repo | StarCoder Python EM 8.82 → 15.72 retrieved; TS ES 51.22 → 44.87 in their table | no |
| Token overlap + partial index | Sajnani et al. ICSE 2016, arXiv:1512.06448 | Tokenized methods; θ, min lines | 70% threshold; recall T1 100 / T2 98 / VST3 93 / ST3 61 / MT3 5 / T4 0; precision 91% (35/390 FP, similar API use) | no |
| AST characteristic vectors + LSH | Jiang et al. ICSE 2007 PDF | Parse trees; σ, minT, stride | No precision published; JDK clone-line count swings 204k–1.9M as parameters move | no |
| Winnowing k-gram fingerprints | Schleimer et al. SIGMOD 2003 PDF | Normalized token stream, w, k | Guarantees a hit on shared substrings of length ≥ w+k−1; MOSS FP "appear to be non-existent" (experience, not a rate) | no |
| Shingle Jaccard / min-wise sample | Broder 1997 PDF | Canonical token shingles | Definition and unbiased estimator only; no code FP rate | no |
| 64-bit SimHash, Hamming ≤ k | Manku et al. WWW 2007 PDF | Document fingerprints | Web pages, k=3, precision and recall near 0.75; not measured on code | no |
| Rabin-Karp token windows; optional AST/embeddings | jscpd v5 `docs/rust.md` | Tokenized files; min-tokens 50, min-lines 5 | Token pass misses Type-4; semantic cosine 0.4125/0.6375 (CodeRankEmbed) is "a score rather than a proof" | no |
| PreToolUse / UserPromptSubmit | Claude Code hooks.md | Hook stdin JSON (tool name, arguments, or prompt) | Exit 2 or `deny` blocks; stderr/reason shown to the model; additionalContext injected as a system reminder, 10k cap. No FP rate | no |
| beforeShellExecution / preToolUse / rules | Cursor hooks.md, rules.md | Command or tool_input JSON; rule markdown | deny + agent_message; invalid JSON blocks; other hook failures fail open unless failClosed. Rules are context, not a block | no |
| Conventions file, repo map, post-edit lint | aider.chat docs | CONVENTIONS.md; file graph; linter stdout | Map default 1k tokens; non-zero formatter exit "confuse[s] aider" into a false lint error. No pre-write block | no |
| Risk analyzer + confirm policy | OpenHands security docs | Tool-call fields | Deterministic regex/rules return risk, not hard deny; 30k-char blind spot; no numeric FP/FN | no |
| Edit lint revert + search cap | Yang et al. 2024, arXiv:2405.15793 | Edit command + open file | flake8 select-list failure reverts the edit; search >50 results withheld; Lite 18.0 with linting vs 15.0 without | no |
| Declared-tool JSON Schema check | NeMo tool-calling.mdx | Tool call + declared JSON Schemas | Fail closed on unknown tool, bad args, or parse error. No content-semantic check; no FP rate | no |
| Judge-LLM tool safety / self-check | NeMo tool-safety-check.mdx, self-check.mdx, paper | Tool arguments or output + judge prompt | Empty self-check output blocks. Paper moderation: ~99% harmful blocked, 2% helpful blocked (not a tool-call task) | no |
| Output validators + OnFailAction | Guardrails AI README, on_fail.py, error_remediation.md | LLM output (or input) vs validator | reask / fix / filter / refrain / exception. No tool-call gate and no FP rate in the pages read | no |

## Sources actually read

- https://arxiv.org/abs/2303.12570 (ar5iv HTML) and arXiv API metadata
- https://arxiv.org/abs/2206.12839 (ar5iv HTML)
- https://arxiv.org/abs/2203.07722 (ar5iv HTML)
- https://arxiv.org/abs/2406.14497 (ar5iv HTML)
- https://arxiv.org/abs/2310.11248 (ar5iv HTML)
- https://arxiv.org/abs/1512.06448 (ar5iv HTML)
- https://www.cs.ucdavis.edu/~su/publications/icse07.pdf
- https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf
- https://www.cs.princeton.edu/courses/archive/spring13/cos598C/broder97resemblance.pdf
- https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/33026.pdf
- https://github.com/kucherenko/jscpd/blob/master/README.md and `docs/rust.md` (raw)
- https://code.claude.com/docs/en/hooks.md
- https://cursor.com/docs/hooks.md and https://cursor.com/docs/rules.md
- https://aider.chat/docs/usage/conventions.html , `/docs/repomap.html` , `/docs/usage/lint-test.html`
- https://docs.openhands.dev/sdk/arch/security.md and `/sdk/guides/security.md`
- https://arxiv.org/abs/2405.15793 (ar5iv HTML, early sections including the flake8 passage)
- https://raw.githubusercontent.com/SWE-agent/SWE-agent/main/config/default.yaml
- https://raw.githubusercontent.com/SWE-agent/SWE-agent/main/sweagent/tools/commands.py
- https://swe-agent.com/latest/config/tools/ (short HTML extract)
- https://arxiv.org/abs/2310.10501 (ar5iv HTML)
- NeMo `tool-calling.mdx`, `tool-safety-check.mdx`, `self-check.mdx`, `rail-outcomes.mdx` on `develop`
- https://raw.githubusercontent.com/NVIDIA-NeMo/Guardrails/develop/README.md
- https://raw.githubusercontent.com/guardrails-ai/guardrails/main/README.md
- https://raw.githubusercontent.com/guardrails-ai/guardrails/main/guardrails/types/on_fail.py
- https://guardrailsai.com/guardrails/docs/concepts/error_remediation.md
- https://raw.githubusercontent.com/guardrails-ai/guardrails/main/docs/how_to_guides/output.md
- https://raw.githubusercontent.com/guardrails-ai/guardrails/main/docs/how_to_guides/use_on_fail_actions.ipynb (opening cells)
- arXiv API query responses used for author and venue lines

## Questions not answered

- NiCad's own paper and tool manual were not fetched (404s). Threshold and failure-mode claims for NiCad here are only those SourcererCC published.
- Deckard's own precision/recall: not in the ICSE 2007 PDF text extracted.
- SimHash and Broder were not evaluated on code in the papers fetched. A code-specific SimHash/MinHash clone paper was not retrieved (arXiv queries for those titles returned 0).
- jscpd `--threshold` default: not found in the options table. Semantic-threshold calibration method: not read beyond the stated numbers.
- Current SWE-agent `main` command blocklist: not found in `commands.py` or `default.yaml`. Older ACI blocklist behavior, if any, was not located in the fetched tree.
- Cursor `beforeSubmitPrompt` agent-facing reminder: not documented (only `user_message`).
- Guardrails AI tool-call interception inside an agent loop: not in the pages read. Guardrails Index numbers (index.guardrailsai.com, named in the README) were not fetched.
- NeMo Colang `rails.tool_call` custom flows vs IORails: the tool-calling page distinguishes them; the Colang flow reference was not read in full.
- No source read states a false-positive rate for "this generated snippet duplicates a named function already in the kernel/repo."
