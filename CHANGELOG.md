# Changelog

All notable changes to the **Testform MCP Server** (`@fromeroc9/testform-mcp`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.2] - 2026-12-01

### Added

- **CLI-Parity MCP Tools (`src/tools/import.ts`, `src/tools/diff.ts`, `src/tools/destroy.ts`, `src/tools/force-unlock.ts`, `src/server.ts`):**
  - Added `testform_import` (JUnit XML, Playwright JSON, and Cucumber JSON result ingestion or remote issue binding with optional `--auto-create-bugs`).
  - Added `testform_diff` to inspect local `.feature` vs. `testform.state` drift differences.
  - Added `testform_destroy` (with `target`, `autoApprove`, `lock`, and `parallelism` / `buildDestroyCliArgs`) to tear down remote-managed resources safely.
  - Added `testform_force_unlock` to release stuck state locks by `lockId`.
- **Full Report Parity & Test Coverage (`src/tools/report.ts`, `test/server.test.ts`, `README.md`):**
  - Extended `testform_report` across all built-in report types (`bidimensional`, `manual-vs-automated`, `planned-vs-unplanned`, `test-case-activity`, etc.) and flags (`filter`, `groupBy`, `secondaryGroupBy`, `fields`, `source`, `fromFiles`).
  - Added schema and CLI argument-builder unit tests in `test/server.test.ts` and updated `README.md`.

### Changed

- **Node.js 22 Runtime (`package.json`, `README.md`):**
  - Raised the supported runtime requirement to Node.js `>=22.23.4` and documented it in the MCP quickstart.
- **Hosted Studio Discovery (`README.md`):**
  - Added the Testform Studio deployment on Vercel to the ecosystem links.
  - Replaced corrupted README placeholders and separators with clean Markdown and valid UTF-8.
- **Licensing & Documentation:**
  - Relicensed the MCP server under Apache-2.0 and refreshed the README with corrected UTF-8 icons, ecosystem links, and MCP usage documentation.

---

## [1.0.1] - 2026-11-13

### Added

- **Authoritative AI Agent Rules (`TESTFORM_AGENT_RULES.md`):**
  - Bundled `TESTFORM_AGENT_RULES.md` with declarative syntax contracts, scope placement rules for `testcase`, `testrun`, `testplan`, and `bug`, attachment governance guidelines, and common anti-patterns for MCP clients (`Cursor`, `Claude Code`, `Antigravity`, `Copilot`).

---

## [1.0.0] - 2026-11-13

### Added

- **Official Model Context Protocol (MCP) Server for Testform:**
  - Implemented stdio transport server compliant with Model Context Protocol specification (`@modelcontextprotocol/sdk`).
- **Comprehensive QA Orchestration Tools:**
  - `testform_plan`: Drift detection, diff evaluation, and execution planning with optional detailed exit codes.
  - `testform_apply`: State ledger updates and test resource reconciliation.
  - `testform_validate`: Gherkin syntax, variables, tags, and governance policy validation.
  - `testform_query`: Rich querying across testcases, testruns, testplans, and bugs.
  - `testform_show`: State ledger inspection.
  - `testform_status`: Workspace status and scaffold directory overview.
  - `testform_scaffold`: Declarative specification scaffolding with sequential identity numbering.
  - `testform_report`: Modular report generation across Markdown, JSON, HTML, Excel, and Word formats.
  - `testform_attach`: Governance-enforced attachment ingestion respecting `scaffold.attach`.
- **Live MCP Resources:**
  - `testform://state`: Parsed current state ledger.
  - `testform://schema`: Schema configuration from `main.yml`.
  - `testform://summary`: Aggregate counts and statistics.
- **MCP Prompt Templates:**
  - `generate-test-cases`: BDD scenario generation.
  - `diagnose-test-failure`: Root cause analysis and `@bug` creation.
  - `create-regression-plan`: Master release plan orchestration.
