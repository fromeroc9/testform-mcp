import { getWorkspaceInfo, readStateFile } from "../utils/workspace.js";
import { scanWorkspaceFeatureFiles } from "../utils/parser.js";

export const summaryResourceUri = "testform://summary";

export function handleSummaryResource(workspaceDir?: string) {
  const ws = getWorkspaceInfo(workspaceDir);
  const state = readStateFile(ws.root);
  const files = scanWorkspaceFeatureFiles(ws.root);

  const cases = files.filter((f) => f.type === "testcase");
  const runs = files.filter((f) => f.type === "testrun");
  const plans = files.filter((f) => f.type === "testplan");
  const bugs = files.filter((f) => f.type === "bug");

  const totalScenarios = cases.reduce((acc, c) => acc + c.scenarios.length, 0);

  return {
    uri: summaryResourceUri,
    mimeType: "application/json",
    text: JSON.stringify(
      {
        workspace: ws.root,
        hasState: ws.hasState,
        stateSerial: state?.serial ?? null,
        counts: {
          testcaseFiles: cases.length,
          totalTestcaseScenarios: totalScenarios,
          testrunFiles: runs.length,
          testplanFiles: plans.length,
          bugFiles: bugs.length,
        },
        scaffold: ws.scaffoldDirectories,
      },
      null,
      2
    ),
  };
}
