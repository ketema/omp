# Issue #73 thin amendment ledger

| Clause | Requirement IDs | Kind | Rationale |
|---|---|---|---|
| POST-TRANS-3 | REQ-I73-01, REQ-I73-02, REQ-I73-08 | Refinement | Existing generic interrupt guarantee did not name the demonstrably stuck Python subprocess wait; specify error class, namespace continuity and next-cell reuse without weakening the prior guarantee. |
| POST-TRANS-7 | REQ-I73-03 | Addition | Specify direct-child termination and reap before the interrupted result; existing transport clause did not define child lifecycle. |
| FORBIDDEN-TRANS-3 | REQ-I73-06 | Addition | Prevent interrupt cleanup from signaling another session's process or a previous cell's subprocess. |
| ERRORS-TRANS-4 | REQ-I73-04, REQ-I73-03 | Addition | Failure to stop/reap an owned subprocess must surface PID and operation rather than misleadingly reporting a clean interruption. |
| FORBIDDEN-TRANS-1 | REQ-N-1 | Refinement | Declare tool verification for the inherited file-boundary constraint; no change to its prohibition. |
| POST-KM-4 | REQ-RLM-0023, REQ-I73-04 | Refinement | Declare test verification for the inherited execution deadline; no change to the deadline. |
| ERRORS-KM-1 | REQ-I73-05 | Refinement | Declare test verification for the inherited busy error; no change to its cadence or error class. |
