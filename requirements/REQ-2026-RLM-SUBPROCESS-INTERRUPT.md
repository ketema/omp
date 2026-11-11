# REQ-I73: Recover persistent IPython after an interrupted subprocess wait

## CCABDD Governance
Human owns intent and real-world acceptance. Tests and audit establish only mechanical evidence.

## Actors
| Actor | Identifier |
|---|---|
| User | User |
| Model | Model |
| TypeScript host | TypeScript host |
| Kernel manager | Kernel manager |
| Transport | Transport |
| Python runner | Python runner |
| Cell subprocess | Cell subprocess |
| Tool | Tool |

## 1. Intent Traceability
**Source prose (verbatim, Ketema 2026-11-10/11):**
> "you need to reinforce the ipython 30 second limit. you are forgetting that constantly and it causes those kernel crashes."
> "I fear you are takign me literally. removing the modal is not the right words, preventing the cause tha CAUSES the modal is what iam after. i dont want you cheating and removing the dialogue from even existing or something. the root cause of the kernal /ipython/ freeze where that modal is presented and I have to restart ipython is what I am tryin to avoid/prevent"
> "A"
> "finish issue 73 then combine with the finished v18.18.7 reconciliation. I approve the slice"

**Our understanding:** The User selected option A on issue #73: repair the demonstrated blocked subprocess-wait interrupt, preserve live kernel state, prevent the interrupted cell's child from lingering, and retain the existing wait/kill recovery choice for truly uninterruptible cells. This does not promise interruption of arbitrary native code that ignores signals.

**Provenance:** Issue ketema/omp#73, evidence comment 6784838587 and decision comment 6784891224. A real disposable runner receiving host SIGINT remained busy during `subprocess.run(['sleep','60'])` because its handler only set an event checked after execution. A control installing `signal.default_int_handler` settled with KeyboardInterrupt and the next cell returned 2. Existing normal-sleep live test and busy-dialog test pass; neither covers this gap.

**Ambiguity score:** 0 (scope and observable cleanup are approved; mechanism is implementation detail).

## 2. Actor Matrix
| Actor | Permission Level | Prohibited Actions |
|---|---|---|
| User | Choose wait or kill on a genuinely busy runner | None |
| TypeScript host | Time and interrupt execution | Claim a hard deadline for uninterruptible code |
| Python runner | Execute cells, preserve namespace and clean owned child | Kill unrelated processes |
| Tool | Present recovery choices | Hide the busy recovery dialog |

## 3. State Transition
**Initial state:** A persistent runner executes a cell blocked in a Python subprocess wait; the cell owns a live child process and the host sends an interrupt, including at the existing 30,000 ms timeout.

## Requirements
| ID | Requirement |
|---|---|
| REQ-I73-01 | When the host interrupts a cell blocked in a Python subprocess wait, the Python runner shall end that cell with an observable interrupted error without terminating the runner. |
| REQ-I73-02 | After that cell settles, the Python runner shall retain variables established in earlier cells. |
| REQ-I73-03 | Before reporting that interrupted cell settled, the Python runner shall terminate and reap the child process that the interrupted cell was waiting for. |
| REQ-I73-04 | The TypeScript host shall retain the existing 30,000 ms execute deadline. |
| REQ-I73-05 | When a cell remains busy after the existing retry window, the Tool shall retain the exact existing wait/preserve and kill/restart recovery choices. |
| REQ-I73-06 | While cleaning an interrupted cell, the Python runner shall not terminate a subprocess belonging to a different session or a completed cell. |
| REQ-I73-07 | The TypeScript host shall not claim a hard deadline for arbitrary native Python code that ignores interrupts. |
| REQ-I73-08 | After the interrupted cell settles, the Python runner shall execute the next cell in the same runner. |
| REQ-I73-09 | When a cell reaches the existing execute deadline, the TypeScript host shall return the existing KernelExecuteTimeoutError. |

**Terminal state:** Interrupted cell has error status, its waited-for child is gone, the same runner and prior variables remain usable; other busy-kernel paths retain the dialog.

## 3.5 Integration specification
### Dependency graph
Tool.execute DEPENDS ON KernelManager.execute for cell scheduling and recovery.
KernelManager.executeInternal DEPENDS ON Transport.execute for dispatch and result frames.
KernelManager.executeInternal DEPENDS ON Transport.interrupt for timeout delivery.
Transport.interrupt DEPENDS ON Python runner signal handler for interrupt reception.
Python runner _execute_cell DEPENDS ON its cell subprocess wait for termination and reaping.
Tool.execute DEPENDS ON KernelManager.waitForNotBusy for the retained recovery choice.

### Control-flow requirements
| ID | Caller | Must invoke | Temporal constraint | Breaks if missing |
|---|---|---|---|---|
| SEQ-I73-1 | Tool.execute | KernelManager.executeInternal, then Transport.execute, then Python runner _execute_cell | Before awaiting result | No real-cell integration proof |
| SEQ-I73-2 | KernelManager.executeInternal timer | Transport.interrupt, then Python runner SIGINT handler | During in-flight cell at existing timeout | Cell stays busy |
| SEQ-I73-3 | Python runner SIGINT handler | Python runner _execute_cell interrupt and owned-child cleanup | Before emitting `done` | Child lingers |
| SEQ-I73-4 | Transport interrupted `done` handler | KernelManager next execute on same runner | After prior cell settles | Lost namespace |
| SEQ-I73-5 | KernelManager.waitForNotBusy retry exhaustion | Tool.execute existing choices | Only if still busy | Recovery dialogue hidden |

### Integration Points Checklist
| ID | Source | Target | Handoff Data | Contract Clause |
|---|---|---|---|---|
| IP-I73-1 | Tool.execute | KernelManager.executeInternal / Transport.execute / Python runner _execute_cell | cell code and execution ID | SEQ-I73-1 |
| IP-I73-2 | KernelManager.executeInternal | Transport.interrupt / Python runner SIGINT handler | SIGINT for active cell | SEQ-I73-2 |
| IP-I73-3 | Python runner SIGINT handler | Python runner _execute_cell | interrupt while waiting for owned child | SEQ-I73-3 |
| IP-I73-4 | Transport done handler | KernelManager next execute | interrupted result and retained runner | SEQ-I73-4 |
| IP-I73-5 | KernelManager.waitForNotBusy | Tool.execute | KernelBusyAfterInterruptError | SEQ-I73-5 |

### Lifecycle
| Component | INIT | OPERATE | CLEANUP / ERROR |
|---|---|---|---|
| Kernel manager | Tool first invocation binds/adopts manager | schedules timer, dispatches and interrupts | cancels timer on settle; dispose tears down transport |
| Transport | Kernel manager starts runner | writes execute frames, sends SIGINT, accepts done | dispose stops runner; dead runner yields error |
| Python runner | Transport starts process and shell | serially executes cells and preserves namespace | interrupts active cell, cleans its waited-for child; main loop accepts next cell |
| Cell subprocess | Python cell starts it via subprocess wait | executes external command | interrupted wait terminates/reaps its owned child before done |
| Tool | Model invokes | returns result or prompts on busy retry exhaustion | User may wait/kill; cancellation returns error |

## 4. Hard Invariants
| ID | Category | Invariant | Verification |
|---|---|---|---|
| REQ-I73-06 | Process ownership | The Python runner shall not kill another session's or a completed cell's subprocess. | Real runner process isolation test |
| REQ-I73-07 | Scope | The TypeScript host shall not promise arbitrary native-call interruption. | Existing busy-path test |
Existing `F-028`, `INV-TOOL-LIFETIME-1`, `POST-KM-4`, and `ERRORS-KM-1` remain authoritative.

## 5. High-Entropy Zones
| Zone | Question | Resolution | Decided By |
|---|---|---|---|
| Scope of prevention | Repair blocking subprocess waits or redesign for arbitrary uninterruptible code? | Option A: fix demonstrated subprocess wait, preserve namespace and clean child; retain recovery choice. | User, 2026-11-10/11 |

## 5.5 Rejected Alternatives
| Decision | Alternative Considered | Why Rejected |
|---|---|---|
| Repair subprocess-wait interrupt | Remove recovery dialog | Rejected by User; hides failure |
| Preserve persistent state | Universal per-cell isolation | Outside approved scope |

## 6. Tool/API Interface Summary
| Interface | Purpose | Mutates State? | Called By | Triggered When |
|---|---|---|---|---|
| KernelManager.executeInternal | Cell deadline and interrupt | YES | Tool.execute | Cell invocation |
| Transport.interrupt | Deliver SIGINT | YES | KernelManager.executeInternal | Timeout or abort |
| Python runner _execute_cell | Cell result and namespace | YES | Runner _handle_op | Execute frame |
| Tool.execute | Busy recovery dialog | YES | Model | Busy retry exhausted |

## 6.5 Blocking Dependencies
| Unresolved Zone | Blocks |
|---|---|
| None | None |

## 7. Failure Mode Specification
| Requirement | Failure condition | Behavior | Notification |
|---|---|---|---|
| REQ-I73-01 / REQ-I73-02 / REQ-I73-08 | Cell ignores interruption | Existing busy retry error rather than false recovery | Existing wait/kill dialog in UI; non-UI error |
| REQ-I73-03 / REQ-I73-06 | Runner cannot safely clean an owned child | Return an error naming the child PID and cleanup operation; do not report a clean interrupt | Cell result names cleanup failure |
| REQ-I73-04 / REQ-I73-09 | Cell exceeds 30,000 ms | Existing KernelExecuteTimeoutError | Tool error details |
| REQ-I73-05 | Retry window ends while busy | Existing KernelBusyAfterInterruptError | Exact existing UI choices |
| REQ-I73-07 | Arbitrary native call ignores signal | Existing busy recovery; no fabricated success | Existing dialog or non-UI error |

## 8. Completion promise
A real disposable kernel runs a cell that starts a long-lived subprocess and blocks waiting for it; host SIGINT interrupts that cell, reports a genuine error, and proves the child exited and was reaped before `done`. A prior variable remains available to the next cell in the same runner. The 30-second timer and existing wait/kill UI behavior remain tested. No assertion solely against a fake transport substitutes for the live test.

## 9. Contract authority
Extend the existing `contracts/rlm-transport.contract.ts` for the runner/transport integration and the existing kernel/tool contracts only if their guarantee changes. Do not introduce a second contract authority for these interfaces. Tests import contract and implementation independently; production does not import the contract.

## 10. Revision history
| Date | Author | Change |
|---|---|---|
| 2026-11-11 | Agent; user scope approval | Initial issue #73 requirements from demonstrated interrupt failure and option A |
