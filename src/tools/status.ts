import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { getWorkspaceInfo, readStateFile } from "../utils/workspace.js";
import { scanWorkspaceFeatureFiles } from "../utils/parser.js";

export const statusToolSchema = z.object({
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleStatusTool(params: z.infer<typeof statusToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const state = readStateFile(ws.root);
  const featureFiles = scanWorkspaceFeatureFiles(ws.root);

  const cases = featureFiles.filter((f) => f.type === "testcase");
  const runs = featureFiles.filter((f) => f.type === "testrun");
  const plans = featureFiles.filter((f) => f.type === "testplan");
  const bugs = featureFiles.filter((f) => f.type === "bug");

  const totalScenarios = cases.reduce((acc, c) => acc + c.scenarios.length, 0);

  // Check state reconciliation status
  const isInitialized = ws.hasState || Boolean(ws.configPath);
  const lockFilePath = path.join(ws.root, ".testform.lock.hcl");
  const hasLockFile = fs.existsSync(lockFilePath);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            workspace: ws.root,
            isInitialized,
            configFile: ws.configName || null,
            hasLockFile,
            hasState: ws.hasState,
            stateSerial: state?.serial ?? null,
            stateResourcesCount: Array.isArray(state?.resources) ? state.resources.length : 0,
            scaffoldDirectories: ws.scaffoldDirectories,
            summary: {
              testcaseFiles: cases.length,
              totalTestcaseScenarios: totalScenarios,
              testrunFiles: runs.length,
              testplanFiles: plans.length,
              bugFiles: bugs.length,
            },
            files: featureFiles.map((f) => ({
              path: f.relativePath,
              type: f.type,
              title: f.featureTitle || null,
              identity: f.identityTag || null,
              scenariosCount: f.scenarios.length,
            })),
          },
          null,
          2
        ),
      },
    ],
  };
}
