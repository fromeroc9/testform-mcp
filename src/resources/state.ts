import { getWorkspaceInfo, readStateFile } from "../utils/workspace.js";

export const stateResourceUri = "testform://state";

export function handleStateResource(workspaceDir?: string) {
  const ws = getWorkspaceInfo(workspaceDir);
  const state = readStateFile(ws.root);

  return {
    uri: stateResourceUri,
    mimeType: "application/json",
    text: JSON.stringify(
      state || {
        empty: true,
        message: "No testform.state file found in workspace. Run 'testform apply' to create one.",
      },
      null,
      2
    ),
  };
}
