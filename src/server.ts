import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";

// Tools
import { planToolSchema, handlePlanTool } from "./tools/plan.js";
import { applyToolSchema, handleApplyTool } from "./tools/apply.js";
import { validateToolSchema, handleValidateTool } from "./tools/validate.js";
import { queryToolSchema, handleQueryTool } from "./tools/query.js";
import { showToolSchema, handleShowTool } from "./tools/show.js";
import { statusToolSchema, handleStatusTool } from "./tools/status.js";
import { scaffoldToolSchema, handleScaffoldTool } from "./tools/scaffold.js";
import { reportToolSchema, handleReportTool, REPORT_TYPES, REPORT_FORMATS } from "./tools/report.js";
import { attachToolSchema, handleAttachTool } from "./tools/attach.js";
import { importToolSchema, handleImportTool } from "./tools/import.js";
import { diffToolSchema, handleDiffTool } from "./tools/diff.js";
import { destroyToolSchema, handleDestroyTool } from "./tools/destroy.js";
import { forceUnlockToolSchema, handleForceUnlockTool } from "./tools/force-unlock.js";

// Resources
import { stateResourceUri, handleStateResource } from "./resources/state.js";
import { schemaResourceUri, handleSchemaResource } from "./resources/schema.js";
import { summaryResourceUri, handleSummaryResource } from "./resources/summary.js";

// Prompts
import { generateCasesPrompt } from "./prompts/generate-cases.js";
import { diagnoseBugPrompt } from "./prompts/diagnose-bug.js";
import { releasePlanPrompt } from "./prompts/release-plan.js";

export function createTestformMcpServer(): Server {
  const server = new Server(
    {
      name: "testform-mcp",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
    }
  );

  // 1. Tools Registration
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: "testform_plan",
          description:
            "Evaluates changes in declarative Testform specifications (.case.feature, .run.feature, .plan.feature, .bug.feature) against the current state ledger without modifying state or disk.",
          inputSchema: {
            type: "object",
            properties: {
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project. Defaults to current working directory.",
              },
              target: {
                type: "string",
                description: "Target resource address or file (e.g. 'tests/login.case.feature' or '@tc-01').",
              },
              detailedExitCode: {
                type: "boolean",
                description: "Return detailed exit code (0: no changes, 2: changes present, 1: error).",
              },
              json: {
                type: "boolean",
                description: "Output in structured JSON format.",
              },
            },
          },
        },
        {
          name: "testform_apply",
          description:
            "Reconciles declarative specifications into the immutable state ledger (testform.state) and backend providers.",
          inputSchema: {
            type: "object",
            properties: {
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
              target: {
                type: "string",
                description: "Target resource address to apply.",
              },
              autoApprove: {
                type: "boolean",
                description: "Skip interactive prompt confirmation.",
              },
            },
          },
        },
        {
          name: "testform_validate",
          description:
            "Validates Gherkin DSL syntax, main.yml schema rules, identity tags, and policy governance.",
          inputSchema: {
            type: "object",
            properties: {
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
              target: {
                type: "string",
                description: "Specific file or folder to validate.",
              },
              json: {
                type: "boolean",
                description: "Output validation diagnostics in JSON format.",
              },
            },
          },
        },
        {
          name: "testform_query",
          description:
            "Queries Testform resources (testcase, testrun, testplan, bug) by filter expression, tags, or fields.",
          inputSchema: {
            type: "object",
            properties: {
              scope: {
                type: "string",
                enum: ["testcase", "testrun", "testplan", "bug"],
                description: "Scope to query.",
              },
              filter: {
                type: "string",
                description: "Filter expression (e.g. 'priority=high', 'status=failed').",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
            required: ["scope"],
          },
        },
        {
          name: "testform_show",
          description:
            "Inspects the current state ledger (testform.state), tracked resources, serial, and outputs.",
          inputSchema: {
            type: "object",
            properties: {
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
              json: {
                type: "boolean",
                description: "Output structured JSON format.",
              },
            },
          },
        },
        {
          name: "testform_status",
          description:
            "Summarizes the current Testform workspace: files count, scenarios count, lock status, and scaffold directories.",
          inputSchema: {
            type: "object",
            properties: {
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
          },
        },
        {
          name: "testform_scaffold",
          description:
            "Creates a standardized Test-as-Code specification (.case.feature, .run.feature, .plan.feature, .bug.feature) with proper sequential tags and schema scaffolding.",
          inputSchema: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["testcase", "testrun", "testplan", "bug"],
                description: "Specification type to generate.",
              },
              name: {
                type: "string",
                description: "Base filename (e.g. 'auth_login', 'checkout_flow').",
              },
              title: {
                type: "string",
                description: "Human-readable title of the Feature.",
              },
              folder: {
                type: "string",
                description: "Optional relative subfolder.",
              },
              target: {
                type: "string",
                description: "For @bug: target failing testcase reference.",
              },
              scenarios: {
                type: "array",
                items: { type: "string" },
                description: "List of scenario titles.",
              },
              attachments: {
                type: "array",
                items: { type: "string" },
                description: "List of attachment files to link.",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
            required: ["type", "name", "title"],
          },
        },
        {
          name: "testform_report",
          description:
            "Generates modular QA reports (summaries, 2D bidimensional matrix, manual vs automated, traceability, coverage) in Markdown, JSON, CSV, HTML, Excel (.xlsx), or Word (.docx).",
          inputSchema: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: [...REPORT_TYPES],
                description: "Report type.",
              },
              format: {
                type: "string",
                enum: [...REPORT_FORMATS],
                description: "Export format.",
              },
              target: {
                type: "string",
                description: "Scope filter or suite reference.",
              },
              filter: {
                type: "string",
                description: "Filter expression (e.g. 'status=failed' or 'squad=payments').",
              },
              groupBy: {
                type: "string",
                description: "Primary grouping field (for bidimensional matrix).",
              },
              secondaryGroupBy: {
                type: "string",
                description: "Secondary grouping field (for bidimensional matrix).",
              },
              fields: {
                type: "string",
                description: "Comma-separated custom fields to include, or 'all'.",
              },
              source: {
                type: "string",
                enum: ["state", "files"],
                description: "Data source: 'state' (default) or 'files' (filesystem simulation).",
              },
              fromFiles: {
                type: "boolean",
                description: "Generate report directly from local .feature files.",
              },
              out: {
                type: "string",
                description: "Output file path.",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
          },
        },
        {
          name: "testform_import",
          description:
            "Imports execution results (JUnit XML, Playwright JSON, Cucumber JSON) into a .run.feature file or binds an existing remote issue to a local scenario.",
          inputSchema: {
            type: "object",
            properties: {
              results: {
                type: "string",
                description: "Path to execution results file (.xml or .json).",
              },
              target: {
                type: "string",
                description: "Destination .run.feature path to create or update.",
              },
              out: {
                type: "string",
                description: "Alias for target .run.feature path.",
              },
              autoCreateBugs: {
                type: "boolean",
                description: "Automatically create .bug.feature drafts for failed scenarios.",
              },
              address: {
                type: "string",
                description: "Scenario address when binding a remote issue instead of importing results.",
              },
              issueNumber: {
                type: "string",
                description: "Remote issue ID/number for the address.",
              },
              lock: {
                type: "boolean",
                description: "Acquire state lock during import (default true).",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
          },
        },
        {
          name: "testform_diff",
          description:
            "Displays human-readable differences between local .feature specifications and tracked state.",
          inputSchema: {
            type: "object",
            properties: {
              target: {
                type: "string",
                description: "Optional target resource or file to diff.",
              },
              refresh: {
                type: "boolean",
                description: "Refresh remote state before diffing (default true).",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
          },
        },
        {
          name: "testform_destroy",
          description:
            "Destroys remote-managed Testform resources according to configuration and updates state.",
          inputSchema: {
            type: "object",
            properties: {
              target: {
                type: "string",
                description: "Optional target resource address to destroy.",
              },
              autoApprove: {
                type: "boolean",
                description: "Skip confirmation prompt (default true).",
              },
              lock: {
                type: "boolean",
                description: "Acquire state lock (default true).",
              },
              parallelism: {
                type: "number",
                description: "Concurrent deletion limit passed as --parallelism <n>.",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
          },
        },
        {
          name: "testform_force_unlock",
          description:
            "Forcefully releases a stuck state lock by lockId.",
          inputSchema: {
            type: "object",
            properties: {
              lockId: {
                type: "string",
                description: "Lock ID to release.",
              },
              force: {
                type: "boolean",
                description: "Skip confirmation prompt (default true).",
              },
              statePath: {
                type: "string",
                description: "Optional path to state file.",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
            required: ["lockId"],
          },
        },
        {
          name: "testform_attach",
          description:
            "Attaches documents or screenshot evidence to a .feature file following Testform attachment governance rules.",
          inputSchema: {
            type: "object",
            properties: {
              filePath: {
                type: "string",
                description: "Path to the attachment or evidence file.",
              },
              targetFeatureFile: {
                type: "string",
                description: "Target .feature file.",
              },
              scenarioName: {
                type: "string",
                description: "Scenario title/tag. If omitted, attaches to Background (where permitted).",
              },
              copyToScaffold: {
                type: "boolean",
                description: "Copy to configured attachments folder (scaffold.attach).",
              },
              workspaceDir: {
                type: "string",
                description: "Root directory of the Testform project.",
              },
            },
            required: ["filePath", "targetFeatureFile"],
          },
        },
      ],
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case "testform_plan":
          return await handlePlanTool(planToolSchema.parse(args || {}));
        case "testform_apply":
          return await handleApplyTool(applyToolSchema.parse(args || {}));
        case "testform_validate":
          return await handleValidateTool(validateToolSchema.parse(args || {}));
        case "testform_query":
          return await handleQueryTool(queryToolSchema.parse(args || {}));
        case "testform_show":
          return await handleShowTool(showToolSchema.parse(args || {}));
        case "testform_status":
          return await handleStatusTool(statusToolSchema.parse(args || {}));
        case "testform_scaffold":
          return await handleScaffoldTool(scaffoldToolSchema.parse(args || {}));
        case "testform_report":
          return await handleReportTool(reportToolSchema.parse(args || {}));
        case "testform_attach":
          return await handleAttachTool(attachToolSchema.parse(args || {}));
        case "testform_import":
          return await handleImportTool(importToolSchema.parse(args || {}));
        case "testform_diff":
          return await handleDiffTool(diffToolSchema.parse(args || {}));
        case "testform_destroy":
          return await handleDestroyTool(destroyToolSchema.parse(args || {}));
        case "testform_force_unlock":
          return await handleForceUnlockTool(forceUnlockToolSchema.parse(args || {}));
        default:
          throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
      }
    } catch (err: any) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Error executing tool '${name}': ${err.message || String(err)}`,
          },
        ],
      };
    }
  });

  // 2. Resources Registration
  server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
      resources: [
        {
          uri: stateResourceUri,
          name: "Testform State Ledger",
          description: "Current testform.state ledger containing tracked resources, metadata, and lineage.",
          mimeType: "application/json",
        },
        {
          uri: schemaResourceUri,
          name: "Testform Project Schema & Config",
          description: "Configuration declared in main.yml including backend, providers, and scaffold directories.",
          mimeType: "application/json",
        },
        {
          uri: summaryResourceUri,
          name: "Testform Workspace Summary",
          description: "Live aggregate counts of testcases, testruns, testplans, and defects.",
          mimeType: "application/json",
        },
      ],
    };
  });

  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params;
    if (uri === stateResourceUri) {
      return { contents: [handleStateResource()] };
    }
    if (uri === schemaResourceUri) {
      return { contents: [handleSchemaResource()] };
    }
    if (uri === summaryResourceUri) {
      return { contents: [handleSummaryResource()] };
    }
    throw new McpError(ErrorCode.InvalidRequest, `Unknown resource URI: ${uri}`);
  });

  // 3. Prompts Registration
  server.setRequestHandler(ListPromptsRequestSchema, async () => {
    return {
      prompts: [
        {
          name: generateCasesPrompt.name,
          description: generateCasesPrompt.description,
          arguments: generateCasesPrompt.arguments,
        },
        {
          name: diagnoseBugPrompt.name,
          description: diagnoseBugPrompt.description,
          arguments: diagnoseBugPrompt.arguments,
        },
        {
          name: releasePlanPrompt.name,
          description: releasePlanPrompt.description,
          arguments: releasePlanPrompt.arguments,
        },
      ],
    };
  });

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;

    if (name === generateCasesPrompt.name) {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: generateCasesPrompt.render(args),
            },
          },
        ],
      };
    }

    if (name === diagnoseBugPrompt.name) {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: diagnoseBugPrompt.render(args),
            },
          },
        ],
      };
    }

    if (name === releasePlanPrompt.name) {
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: releasePlanPrompt.render(args),
            },
          },
        ],
      };
    }

    throw new McpError(ErrorCode.InvalidRequest, `Unknown prompt: ${name}`);
  });

  return server;
}
