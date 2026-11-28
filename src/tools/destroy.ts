import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const destroyToolSchema = z.object({
  target: z.string().optional().describe("Optional target resource address to destroy."),
  autoApprove: z.boolean().optional().default(true).describe("Skip interactive confirmation prompt."),
  lock: z.boolean().optional().default(true).describe("Acquire state lock during destroy."),
  parallelism: z.number().int().positive().optional().describe("Concurrent deletion limit passed as --parallelism <n>."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export function buildDestroyCliArgs(params: z.infer<typeof destroyToolSchema>): string[] {
  const args = ["destroy", "--input=false"];

  if (params.autoApprove !== false) {
    args.push("--auto-approve");
  }
  if (params.lock === false) {
    args.push("--lock=false");
  }
  if (typeof params.parallelism === "number" && Number.isFinite(params.parallelism) && params.parallelism > 0) {
    args.push("--parallelism", String(Math.floor(params.parallelism)));
  }
  if (params.target) {
    args.push("--target", params.target);
  }

  return args;
}

export async function handleDestroyTool(params: z.infer<typeof destroyToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = buildDestroyCliArgs(params);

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
