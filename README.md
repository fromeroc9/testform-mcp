<p align="center">
  <img src="https://raw.githubusercontent.com/fromeroc9/testform/main/assets/logo.svg" alt="Testform Logo" width="90" height="90" />
</p>

<h1 align="center">Testform MCP Server</h1>

<p align="center">
  <strong>Model Context Protocol (MCP) Server for the Testform (Test-as-Code) Ecosystem.</strong><br>
  Connect AI agents (Antigravity, Cursor, Claude Code, Windsurf, VS Code) directly to your Git test ledger.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@fromeroc9/testform-mcp"><img src="https://img.shields.io/npm/v/@fromeroc9/testform-mcp?color=22C55E&label=npm%20package" alt="NPM Version" /></a>
  <a href="https://github.com/fromeroc9/testform"><img src="https://img.shields.io/badge/Testform%20CLI-Core%20Engine-4F46E5?style=flat-square&logo=git&logoColor=white" alt="Testform CLI" /></a>
  <a href="https://testform-studio.vercel.app"><img src="https://img.shields.io/badge/Testform%20Studio-Live%20on%20Vercel-7950F2?style=flat-square&logo=vercel&logoColor=white" alt="Open Testform Studio" /></a>
  <a href="https://marketplace.visualstudio.com/items?itemName=fromeroc9.testform-dsl"><img src="https://img.shields.io/badge/VS%20Code-Marketplace-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white" alt="VS Code Extension" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-blue.svg" alt="License: Apache-2.0" /></a>
</p>

---

## ?? Overview

The **Testform MCP Server** (`@fromeroc9/testform-mcp`) implements Anthropic's **Model Context Protocol (MCP)** to expose declarative QA orchestration, state ledger reconciliation, Gherkin DSL validation, and test authoring to AI assistants across **Claude Desktop**, **Cursor**, **Antigravity**, **VS Code**, and **Windsurf**.

AI agents can evaluate execution diffs (`testform plan`), reconcile state (`testform apply`), scaffold specifications, link defects, and export multi-format quality reports autonomously.

---

## ?? The Testform Ecosystem

| Product | Description | Links & Repositories |
| :--- | :--- | :--- |
| ? **Testform CLI & SDK** | Core declarative state engine, CLI toolchain, and programmatic TypeScript SDK. | [GitHub: fromeroc9/testform](https://github.com/fromeroc9/testform) ∑ [NPM Package](https://www.npmjs.com/package/@fromeroc9/testform) |
| ??? **Testform Studio** | Modern visual desktop & web IDE for Test-as-Code. Visual canvases for Test Cases, Runs, Plans, Defects, and Drift Inspection. | üåê **[Open on Vercel](https://testform-studio.vercel.app)** ¬∑ [GitHub: fromeroc9/testform-studio](https://github.com/fromeroc9/testform-studio) |
| ?? **VS Code Extension** | Official IDE language support: Gherkin DSL IntelliSense, AST diagnostics, Test Explorer, and state visualizer. | [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=fromeroc9.testform-dsl) ∑ [GitHub: fromeroc9/testform-vscode](https://github.com/fromeroc9/testform-vscode) |
| ?? **Documentation Portal** | Comprehensive bilingual documentation, guides, architecture deep-dives, and tutorials. | ?? **[testform-docs Portal](https://fromeroc9.github.io/testform-docs/)** ∑ [GitHub: fromeroc9/testform-docs](https://github.com/fromeroc9/testform-docs) |
| ?? **Testform MCP Server** | Model Context Protocol server exposing Testform tools, prompts, and resources to AI assistants. | [GitHub: fromeroc9/testform-mcp](https://github.com/fromeroc9/testform-mcp) |

---

## ? Quickstart

Requires **Node.js 22.23.4 or newer**.

### 1. Claude Desktop Configuration

Add the following to your `claude_desktop_config.json`:

* **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
* **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "testform": {
      "command": "npx",
      "args": ["-y", "@fromeroc9/testform-mcp"]
    }
  }
}
```

### 2. Cursor IDE Configuration

Add to your project's `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "testform": {
      "command": "npx",
      "args": ["-y", "@fromeroc9/testform-mcp"]
    }
  }
}
```

### 3. Antigravity Configuration

Add to your `mcp_config.json`:

```json
{
  "mcpServers": {
    "testform": {
      "command": "npx",
      "args": ["-y", "@fromeroc9/testform-mcp"]
    }
  }
}
```

---

## ??? MCP Tools

| Tool | Description |
|---|---|
| **`testform_plan`** | Evaluates execution diffs, detects drift, and verifies changes against the state ledger without modifying state or disk. |
| **`testform_apply`** | Reconciles declarative specifications (`.case.feature`, `.run.feature`, `.plan.feature`, `.bug.feature`) and updates `testform.state`. |
| **`testform_destroy`** | Destroys remote-managed Testform resources according to configuration (`target`, `autoApprove`, `lock`, `parallelism`) and updates state. |
| **`testform_diff`** | Displays human-readable differences between local `.feature` files and tracked state. |
| **`testform_validate`** | Validates Gherkin DSL syntax, policy rules, identity tag patterns, and `main.yml` schema. |
| **`testform_import`** | Imports execution results (JUnit XML, Playwright JSON, Cucumber JSON) into `.run.feature` or binds an existing remote issue. |
| **`testform_query`** | Queries Testform resources (`testcase`, `testrun`, `testplan`, `bug`) using tag and field expressions. |
| **`testform_show`** | Inspects tracked resources, serial, lineage, and outputs from `testform.state`. |
| **`testform_force_unlock`** | Forcefully releases a stuck state lock by `lockId`. |
| **`testform_status`** | Returns an aggregate overview of the workspace (counts, lock file status, and scaffold directories). |
| **`testform_scaffold`** | Scaffolds standard Test-as-Code feature files with sequential identity tags (`@tc-*`, `@tr-*`, `@tp-*`, `@bg-*`). |
| **`testform_report`** | Generates modular QA reports and 2D pivot matrices in Markdown, JSON, CSV, HTML, Excel (`.xlsx`), or Word (`.docx`). |
| **`testform_attach`** | Attaches screenshots and evidence files according to Testform attachment governance rules (`scaffold.attach`). |

---

## ?? MCP Resources

| URI | MIME Type | Description |
|---|---|---|
| **`testform://state`** | `application/json` | The current state ledger (`testform.state`). |
| **`testform://schema`** | `application/json` | The workspace configuration and scaffold directories declared in `main.yml`. |
| **`testform://summary`** | `application/json` | Aggregate counts of testcases, scenarios, suites, testplans, and defects. |

---

## ?? MCP Prompts

* **`generate-test-cases`**: Prompts the AI assistant to author high-coverage declarative BDD scenarios with sequential `@tc-*` tags from user stories.
* **`diagnose-test-failure`**: Prompts the AI assistant to analyze testrun execution failures and author linked `@bug` specifications.
* **`create-regression-plan`**: Prompts the AI assistant to orchestrate a master release test plan (`.plan.feature`).

---

## ?? License

Apache-2.0 © [Flavio Romero](mailto:flavio.arc9@gmail.com)
