import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo, readStateFile } from "../utils/workspace.js";

export const showToolSchema = z.object({
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
  json: z.boolean().optional().default(true).describe("Output state in structured JSON format."),
});

export async function handleShowTool(params: z.infer<typeof showToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);

  // If json is requested and state file exists directly on disk, read it directly for speed
  if (params.json && ws.hasState) {
    const stateData = readStateFile(ws.root);
    if (stateData) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                workspace: ws.root,
                source: "testform.state",
                serial: stateData.serial,
                lineage: stateData.lineage,
                testform_version: stateData.testform_version,
                resourcesCount: Array.isArray(stateData.resources) ? stateData.resources.length : 0,
                resources: stateData.resources || [],
                outputs: stateData.outputs || {},
              },
              null,
              2
            ),
          },
        ],
      };
    }
  }

  const args = ["show"];
  if (params.json) {
    args.push("--json");
  }

  const result = await runTestformCommand(args, ws.root);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            state: result.json || result.stdout,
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
