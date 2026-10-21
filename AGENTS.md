# Project Rules for Antigravity Agents

The following rules are mandatory and must be strictly adhered to by any instance of Antigravity operating in this codebase.

---

## Mandatory Two-Stage Review and Verification Loop

Before pushing any changes to version control (`git push`) or before declaring completion of any task/work, the AI agent **MUST** execute the following two-stage subagent review loop:

```mermaid
flowchart TD
    Start["Work Completed / Ready to Push"] --> Sub1["Stage 1: Error Search Subagent"]
    Sub1 --> CheckErrors{"Errors Found?"}
    CheckErrors -- "No Errors" --> Done["Ready to Push / Complete"]
    CheckErrors -- "Errors Reported" --> Sub2["Stage 2: Validation Subagent"]
    Sub2 --> Triage{"Actionable or Baseless?"}
    Triage -- "All Baseless / False Positives" --> Done
    Triage -- "Actionable Errors Found" --> Fix["Fix Actionable Errors"]
    Fix --> Sub1
```

### Stage 1: Error Search Subagent (Reviewer)
1. Launch an independent subagent (`Role: 'Codebase Error Reviewer'`).
2. The reviewer subagent must inspect git diffs, changed files, logic, types, and execution paths with a strict focus:
   - Search **only for errors, bugs, crashes, syntax issues, runtime failures, race conditions, edge-case regressions, and type mismatches**.
   - Do **NOT** focus on stylistic preferences or non-critical nitpicks.
3. The reviewer subagent returns a structured list of concrete issues found (or explicitly reports zero errors).

### Stage 2: Error Validation Subagent (Triage & Verification)
1. If the reviewer subagent reports any errors, launch a second independent subagent (`Role: 'Error Triage & Validation Specialist'`).
2. The validation subagent must critically analyze each reported error against the codebase:
   - Determine whether each issue is **Baseless / False Positive** (e.g., misunderstood requirements, handled elsewhere, intentional behavior).
   - Determine whether each issue is **Actionable / Valid** (real defects, crashes, broken flows, unhandled states).
3. The subagent must provide clear technical justifications for each determination.

### Stage 3: Remediation and Repetition
1. If **Actionable Errors** are confirmed:
   - The agent must implement fixes for all actionable issues.
   - Once fixes are applied, restart **Stage 1** (run the Error Search subagent again).
2. The loop repeats until:
   - The Stage 1 reviewer finds **no errors**, OR
   - All reported issues in Stage 2 are validated as **baseless / false positives**.

---

## Enforcement Checklist

- [ ] Code modifications tested or type-checked (`npx tsc --noEmit`).
- [ ] Stage 1 Subagent executed to audit for errors.
- [ ] Stage 2 Subagent executed to validate reported errors (if any).
- [ ] All actionable errors addressed and re-verified.
- [ ] No git commit or push performed until the review loop passes cleanly.
