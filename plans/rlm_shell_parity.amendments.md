# Amendment ledger: rlm_shell_parity

| Clause | Requirement IDs | Kind | Rationale |
|---|---|---|---|
| INV-BOOT-2 (contracts/rlm-bootstrap.contract.ts) | REQ-ENV-01 | Relaxation, approved by Ketema ("I approve #1. change the previous invariant.") | The kernel environment was an exact set of 13 keys. The shell parity requirement decided on 2026-08-22 adds a safe shell allowlist (SHELL, USER, LOGNAME, TMPDIR, LANG, LC_ALL, TERM) inherited from the host, with PATH and HOME always present, plus three directory variables. No credential key is added. |
| SAFE_SESSION_ENV_KEYS, SAFE-V1 (contracts/rlm-safety.contract.ts) | REQ-ENV-01 | Relaxation, approved by Ketema (same decision) | The safety contract's key set must equal the INV-BOOT-2 set, so it carries the same additions. |
| Fallback PATH (contracts/rlm_env_parity.contract.ts, POST-ENV-02) | REQ-ENV-01 | Unchanged, noted | The fallback `/usr/bin:/bin:/usr/sbin:/sbin` replaces the Homebrew-first fallback that main used when PATH was missing. These four directories exist on both macOS and Linux. |
