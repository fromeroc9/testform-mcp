# Changelog

All notable changes to the **Testform MCP Server** (`@fromeroc9/testform-mcp`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
