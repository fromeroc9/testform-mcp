import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const reportToolSchema = z.object({
  type: z
    .enum([
      "testcase-summary",
      "testrun-summary",
      "testrun-detailed",
      "testplan-summary",
      "defects",
      "traceability",
      "coverage",
      "raw",
    ])
    .default("testcase-summary")
    .describe("Type of QA report to generate."),
  format: z.enum(["md", "json", "csv", "html", "xlsx", "docx"]).default("md").describe("Output format for the report."),
  target: z.string().optional().describe("Optional target to scope the report (e.g. '@tr-01' or a specific testrun file)."),
  out: z.string().optional().describe("Optional destination file path for the generated report."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleReportTool(params: z.infer<typeof reportToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["report", params.type, "--format", params.format];

  if (params.target) {
    args.push("--target", params.target);
  }
  if (params.out) {
    args.push("--out", params.out);
  }

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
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
