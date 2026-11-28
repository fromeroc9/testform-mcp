import { z } from "zod";
import { runTestformCommand } from "../utils/cli.js";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const importToolSchema = z.object({
  results: z
    .string()
    .optional()
    .describe("Path to test execution results file (JUnit XML, Playwright JSON, or Cucumber JSON)."),
  target: z
    .string()
    .optional()
    .describe("Destination .run.feature file to create or update when importing results."),
  out: z
    .string()
    .optional()
    .describe("Alias for target destination .run.feature file."),
  autoCreateBugs: z
    .boolean()
    .optional()
    .default(false)
    .describe("Automatically scaffold .bug.feature drafts for failed scenarios."),
  address: z
    .string()
    .optional()
    .describe("Scenario resource address when binding an existing remote issue (alternative to results)."),
  issueNumber: z
    .string()
    .optional()
    .describe("Remote issue ID/number to import into state for the given address."),
  lock: z
    .boolean()
    .optional()
    .default(true)
    .describe("Acquire state lock during import."),
  workspaceDir: z
    .string()
    .optional()
    .describe("Directory of the Testform project. Defaults to current working directory."),
});

export function buildImportCliArgs(params: z.infer<typeof importToolSchema>): string[] {
  const args = ["import"];

  if (params.address && params.issueNumber) {
    args.push(params.address, params.issueNumber);
  } else if (params.results) {
    args.push("--results", params.results);
    if (params.target) args.push("--target", params.target);
    if (params.out) args.push("--out", params.out);
    if (params.autoCreateBugs) args.push("--auto-create-bugs");
  } else {
    throw new Error("Either 'results' or both 'address' and 'issueNumber' must be provided.");
  }

  if (params.lock === false) {
    args.push("--lock=false");
  }

  return args;
}

export async function handleImportTool(params: z.infer<typeof importToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const args = buildImportCliArgs(params);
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
