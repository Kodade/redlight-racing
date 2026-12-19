# Redlight Racing · orchestrator handoff

Open this repository as its own project in T3 Code. Select Astra 6.3 in a fresh thread and paste the prompt below.

```text
Orchestrate Redlight Racing in Kodade/redlight-racing. Work only in this checkout.
Read AGENTS.md, README.md, DESIGN.md, docs/PLAN.md and the current GitHub issues.
Use the artwork and instrument symbols listed in DESIGN.md. Drive the tree, tachometer and slip from the simulation. The illustrated values are examples.
Verify the branch and run scripts/accept.sh before editing. Install dependencies with npm ci first.
M4 Local career is playable locally. Start with docs/features/local-career/README.md and verify issue #4. Run all four production Chrome scripts in order. Win a race, buy and fit a part, reload offline and race again. Confirm stock staging, slip restoration, stale tabs, blocked storage and unsupported saves. Review docs/features/{timed-pass,grip-garage,race-night}/README.md for the earlier checks. Keep publishing separate.

Replay a known launch at two render rates. Check an early red light, a late clean start, 60 ft and 1,320 ft crossings, and the independence of reaction and elapsed time.

Own integration and final verification. Keep independent worker changes in separate worktrees if delegating. Extend automated checks and play the result. Document controls, repeatable test steps, evidence and any unverified behavior. Review the full diff and include the test plan in the milestone PR. Follow the owner's merge workflow. Leave releases and deployments for explicit approval.
```

[Open issues](https://github.com/Kodade/redlight-racing/issues) · [Build plan](PLAN.md) · [Acceptance script](../scripts/accept.sh)
