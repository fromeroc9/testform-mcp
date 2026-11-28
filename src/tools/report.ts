import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const REPORT_TYPES = [
  "testcase-summary",
  "testrun-summary",
  "testrun-detailed",
  "testplan-summary",
  "defects",
  "bidimensional",
  "manual-vs-automated",
  "planned-vs-unplanned",
  "traceability",
  "coverage",
  "test-case-activity",
  "raw",
] as const;

export const REPORT_FORMATS = ["md", "json", "csv", "html", "xlsx", "docx"] as const;

export const reportToolSchema = z.object({
  type: z
    .enum(REPORT_TYPES)
    .default("testcase-summary")
    .describe("Type of QA report to generate."),
  format: z
    .enum(REPORT_FORMATS)
    .default("md")
    .describe("Output format for the report."),
  target: z
    .string()
    .optional()
    .describe("Optional target to scope the report (e.g. '@tr-01' or a specific testrun file)."),
  filter: z
    .string()
    .optional()
    .describe("Optional filter expression (e.g. 'status=failed' or 'squad=payments')."),
  groupBy: z
    .string()
    .optional()
    .describe("Primary grouping dimension (especially for 'bidimensional' matrix, e.g. 'module', 'squad')."),
  secondaryGroupBy: z
    .string()
    .optional()
    .describe("Secondary grouping dimension for 2D matrix (e.g. 'status', 'priority')."),
  fields: z
    .string()
    .optional()
    .describe("Comma-separated custom fields to include as extra columns, or 'all'."),
  source: z
    .enum(["state", "files"])
    .optional()
    .describe("Report data source: 'state' (default) or 'files' (filesystem simulation)."),
  fromFiles: z
    .boolean()
    .optional()
    .describe("Generate report directly from local .feature files without requiring applied state."),
  out: z
    .string()
    .optional()
    .describe("Optional destination file path for the generated report."),
  workspaceDir: z
    .string()
    .optional()
    .describe("Directory of the Testform project. Defaults to current working directory."),
});

export function buildReportCliArgs(params: z.infer<typeof reportToolSchema>): string[] {
  const args = ["report", params.type, "--format", params.format];

  if (params.target) {
    args.push("--target", params.target);
  }
  if (params.filter) {
    args.push("--filter", params.filter);
  }
  if (params.groupBy) {
    args.push("--group-by", params.groupBy);
  }
  if (params.secondaryGroupBy) {
    args.push("--secondary-group-by", params.secondaryGroupBy);
  }
  if (params.fields) {
    args.push("--fields", params.fields);
  }
  if (params.fromFiles || params.source === "files") {
    args.push("--from-files");
  } else if (params.source === "state") {
    args.push("--source", "state");
  }
  if (params.out) {
    args.push("--out", params.out);
  }

  return args;
}

export async function handleReportTool(params: z.infer<typeof reportToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = buildReportCliArgs(params);

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            command: result.command,
            reportType: params.type,
            format: params.format,
            success: result.exitCode === 0,
            stdout: result.stdout,
            stderr: result.stderr || undefined,
            outFile: params.out || null,
          },
          null,
          2
        ),
      },
    ],
  };
}
