# Truth Benchmark · Community rankings

[Rankings and replay](https://yunjingyu.github.io/TruthBenchmark-Results/) · [Truth Benchmark desktop](https://github.com/yunjingyu/TruthBenchmark)

The desktop app submits opt-in runs as issues referencing a version of a public GitHub Gist. This repository contains the validator and static viewer. Keep feature requests and bug reports in the desktop repository.

## Method

[Challenge 150](https://yunjingyu.github.io/TruthBenchmark-Results/?pack=challenge) opens on Coding. Select Overall, Tool calls, Situations, Instructions or Coding to rank by correct answers divided by 150, 40, 40, 40 or 30 respectively. Ties share a rank. Explicit section links take priority, including `section=-1` for Overall. Section clicks are not collected.

Truth Challenge 150은 코딩 1등을 기본으로 표시합니다. 전체 150문항, 툴 호출·상황 추론·지시 이행 각 40문항, 코딩 30문항 중 맞힌 비율로 순위를 매깁니다. 동점은 공동 순위로 표시하며 영역 선택 횟수는 수집하지 않습니다.

Truth 200 and Truth Challenge 150 have separate rankings. Only complete records with the matching pack digest qualify. Each section uses its own question count. Section-only runs stay local. See the [dataset credits](https://github.com/yunjingyu/TruthBenchmark/blob/main/NOTICE.txt). Truth Performance shows the best measurement per model for the selected metric. Expand a model to choose individual hardware and engine configurations. Quick uses one response and Standard requires two passes out of three. Custom settings form their own groups. Limits stay in the denominator. Tokens per correct answer includes the cost of misses and is normalized per repetition. TTS measures request-to-finish, not just decoding. Decode uses summed generation time, or a first-token-adjusted estimate when available. Prefill excludes reported cache reuse. Missing values stay empty.

The collector checks ownership, the original session header, payload SHA-256, dataset, seeds, answer digests when shared, order, repetitions, finish reasons, counters and timings. It recalculates every score from reported verdicts. It never runs generated code on Actions. With shared answers, the desktop grader can independently recheck individual questions. Sharing answers is optional. GPQA answers, prompts, private reasoning, raw server arguments, credentials and paths are omitted by the client.

Each configuration has one median per GitHub account and a median across accounts. A matching model file hash is a client claim, not hardware attestation. Community indicates no file fingerprint. Checked indicates a structurally valid report with a fingerprint. Cross-reported indicates multiple accounts, not necessarily independent machines. Suspicious records are kept under review. Duplicate observations and invalid submissions do not count. Automated checks cannot prove a particular model really ran.

### Legacy

A Legacy badge identifies a previously completed run. The contributor supplies the original app version. The collector verifies the report and recalculates the score, but the publication timestamp is not a benchmark start time. Legacy runs are grouped separately from live submissions and cannot receive a Checked badge. The model format describes the primary MoE expert or dense FFN weights. A dash means unavailable or incomplete. Legacy reports keep the original answer hashes. Contributors may attach final answers to the pinned Gist revision. The viewer validates each answer against the original digest. This does not add a run or change the score. Empty answers, GPQA items and reasoning are excluded.

## Privacy

[시스템 정보 수집 및 월드 랭킹 공개 안내](https://github.com/yunjingyu/TruthBenchmark/blob/main/docs/system-information.md) · [System information and public rankings](https://github.com/yunjingyu/TruthBenchmark/blob/main/docs/system-information.md#english)

Your GitHub identity, selected public profile, settings, per-question metrics and any answers you choose to share are public. Close your issue to withdraw from the next ranking build. Public Gists and their histories are separate GitHub resources. Manage them in your GitHub account. Public copies may persist. Do not submit confidential content.

## Operations

The default branch rebuilds Pages on submissions, withdrawals and daily refresh. Every build lists open issues again. Closing a submission or applying the excluded label removes it from the next build. Performance entries are processed separately.

The collector reuses a previously validated summary from this site's published index only when the issue number, author ID, creation time, Gist ID, pinned revision, payload hash and validation version still match. It rechecks new and changed submissions first. The daily build also checks up to eight of the oldest verified Gists. Duplicate handling, parent checks and peer comparisons run again in issue order. Bump the validator version in collect.mjs when an incompatible validation change requires new checks.

A transient Gist read error leaves the affected submission pending for the next build. An unchanged summary stays visible during a failed audit. A missing Gist or invalid report fails verification. If the issue list or previous index is unavailable, the build stops before replacing the live site. Check the Actions log for individual issue warnings and the verified, rejected, reused and deferred counts. After a rate limit resets, use **Validate and publish → Run workflow** to retry pending submissions without resubmitting them.

MIT · BaireDon
