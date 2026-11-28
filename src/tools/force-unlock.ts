import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const forceUnlockToolSchema = z.object({
  lockId: z.string().min(1).describe("Lock ID to forcefully release from testform state."),
  force: z.boolean().optional().default(true).describe("Skip confirmation prompt."),
  statePath: z.string().optional().describe("Optional custom path to state file."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleForceUnlockTool(params: z.infer<typeof forceUnlockToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["force-unlock", params.lockId];

  if (params.force !== false) {
    args.push("--force");
  }
  if (params.statePath) {
    args.push("--state", params.statePath);
  }

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            command: result.command,
            lockId: params.lockId,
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
