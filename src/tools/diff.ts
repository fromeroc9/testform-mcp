import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const diffToolSchema = z.object({
  target: z.string().optional().describe("Optional target resource or file to diff against state."),
  refresh: z.boolean().optional().default(true).describe("Refresh remote provider state before diffing."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleDiffTool(params: z.infer<typeof diffToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["diff"];

  if (params.refresh === false) {
    args.push("--refresh=false");
  }
  if (params.target) {
    args.push("--target", params.target);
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
