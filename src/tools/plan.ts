import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const planToolSchema = z.object({
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
  target: z.string().optional().describe("Specific resource address or file to plan (e.g. 'tests/login.case.feature' or 'tests/login.case.feature.@tc-01')."),
  detailedExitCode: z.boolean().optional().default(false).describe("Return detailed exit code (0: no changes, 2: changes present, 1: error)."),
  json: z.boolean().optional().default(true).describe("Output plan execution result in structured JSON format."),
});

export async function handlePlanTool(params: z.infer<typeof planToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["plan"];

  if (params.json) {
    args.push("--json");
  }
  if (params.detailedExitCode) {
    args.push("-detailed-exitcode");
  }
  if (params.target) {
    args.push("--target", params.target);
  }
  args.push("--input=false");

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            command: result.command,
            exitCode: result.exitCode,
            durationMs: result.durationMs,
            success: result.exitCode === 0 || (params.detailedExitCode && result.exitCode === 2),
            hasChanges: result.exitCode === 2,
            summary: result.json || result.stdout,
            stderr: result.stderr || undefined,
          },
          null,
          2
        ),
      },
    ],
  };
}
