import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const validateToolSchema = z.object({
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
  target: z.string().optional().describe("Specific file or target to validate (e.g. 'tests/login.case.feature')."),
  json: z.boolean().optional().default(true).describe("Output diagnostics in JSON format."),
});

export async function handleValidateTool(params: z.infer<typeof validateToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["validate"];

  if (params.json) {
    args.push("--json");
  }
  if (params.target) {
    args.push(params.target);
  }

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            valid: result.exitCode === 0,
            exitCode: result.exitCode,
            diagnostics: result.json || result.stdout,
            stderr: result.stderr || undefined,
          },
          null,
          2
        ),
      },
    ],
  };
}
