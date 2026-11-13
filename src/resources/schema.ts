import { getWorkspaceInfo } from "../utils/workspace.js";

export const schemaResourceUri = "testform://schema";

export function handleSchemaResource(workspaceDir?: string) {
  const ws = getWorkspaceInfo(workspaceDir);

  return {
    uri: schemaResourceUri,
    mimeType: "application/json",
    text: JSON.stringify(
      {
        workspace: ws.root,
        configFile: ws.configName || null,
        scaffold: ws.scaffoldDirectories,
        configuration: ws.config || null,
      },
      null,
      2
    ),
  };
}
