import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const queryToolSchema = z.object({
  scope: z.enum(["testcase", "testrun", "testplan", "bug"]).describe("Resource scope to query."),
  filter: z.string().optional().describe("Filter expression (e.g. 'priority=high', 'status=failed', 'smoke')."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleQueryTool(params: z.infer<typeof queryToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = ["query", params.scope];

  if (params.filter) {
    args.push(params.filter);
  }
  args.push("--json");

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            scope: params.scope,
            filter: params.filter || null,
            results: result.json || result.stdout,
            exitCode: result.exitCode,
            stderr: result.stderr || undefined,
          },
          null,
          2
        ),
      },
    ],
  };
}
