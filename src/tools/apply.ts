import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const applyToolSchema = z.object({
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
  target: z.string().optional().describe("Specific resource address or target to apply."),
  autoApprove: z.boolean().optional().default(true).describe("Skip interactive confirmation (recommended for AI agents)."),
});

export async function handleApplyTool(params: z.infer<typeof applyToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["apply"];

  if (params.autoApprove) {
    args.push("-auto-approve");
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
            success: result.exitCode === 0,
            stdout: result.stdout,
            stderr: result.stderr || undefined,
          },
          null,
          2
        ),
      },
    ],
  };
}
