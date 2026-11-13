import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { getWorkspaceInfo } from "../utils/workspace.js";

export const attachToolSchema = z.object({
  filePath: z.string().describe("Source file path of the attachment or evidence to attach (image, doc, log)."),
  targetFeatureFile: z.string().describe("Target .feature file (relative to workspace or absolute)."),
  scenarioName: z.string().optional().describe("Scenario name or identity tag to attach to. If omitted, attaches to Background."),
  copyToScaffold: z.boolean().optional().default(true).describe("Whether to copy the file into the configured attachments directory (scaffold.attach)."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleAttachTool(params: z.infer<typeof attachToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const featureFullPath = path.isAbsolute(params.targetFeatureFile)
    ? params.targetFeatureFile
    : path.join(ws.root, params.targetFeatureFile);

  if (!fs.existsSync(featureFullPath)) {
    throw new Error(`Target feature file not found: ${params.targetFeatureFile}`);
  }

  const sourceFullPath = path.isAbsolute(params.filePath)
    ? params.filePath
    : path.join(ws.root, params.filePath);

  if (!fs.existsSync(sourceFullPath)) {
    throw new Error(`Attachment file not found: ${params.filePath}`);
  }

  // Determine resource type from filename
  let resourceType: "testcase" | "testrun" | "testplan" | "bug" = "testcase";
  if (featureFullPath.endsWith(".case.feature")) resourceType = "testcase";
  else if (featureFullPath.endsWith(".run.feature")) resourceType = "testrun";
  else if (featureFullPath.endsWith(".plan.feature")) resourceType = "testplan";
  else if (featureFullPath.endsWith(".bug.feature")) resourceType = "bug";

  // Check governance rules
  const isScenarioTarget = Boolean(params.scenarioName);
  if (resourceType === "bug" && !isScenarioTarget) {
    throw new Error("Attachment Governance Violation: In @bug files, attachments are strictly forbidden in Background and must be placed inside a Scenario.");
  }
  if (resourceType === "testplan" && isScenarioTarget) {
    throw new Error("Attachment Governance Violation: In @testplan files, attachments are only allowed in Background.");
  }

  // Determine target attachment path
  let relativeAttachPath = "";
  if (params.copyToScaffold) {
    const attachDir = path.join(ws.root, ws.scaffoldDirectories.attach);
    if (!fs.existsSync(attachDir)) {
      fs.mkdirSync(attachDir, { recursive: true });
    }
    const ext = path.extname(sourceFullPath);
    const base = path.basename(sourceFullPath, ext);
    const destName = `${base}_${Date.now()}${ext}`;
    const destPath = path.join(attachDir, destName);
    fs.copyFileSync(sourceFullPath, destPath);
    relativeAttachPath = path.relative(ws.root, destPath).replace(/\\/g, "/");
  } else {
    relativeAttachPath = path.isAbsolute(params.filePath)
      ? path.relative(ws.root, sourceFullPath).replace(/\\/g, "/")
      : params.filePath.replace(/\\/g, "/");
  }

  // Inject into feature file
  const original = fs.readFileSync(featureFullPath, "utf-8");
  const lines = original.split("\n");
  const attachLine = `    * set attach = "${relativeAttachPath}"`;

  let modified = false;

  if (isScenarioTarget) {
    const targetQuery = params.scenarioName!.trim().toLowerCase();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (
        (line.trim().startsWith("Scenario:") || line.trim().startsWith("Scenario Outline:")) &&
        (line.toLowerCase().includes(targetQuery) || (i > 0 && lines[i - 1].toLowerCase().includes(targetQuery)))
      ) {
        // Insert after scenario declaration
        lines.splice(i + 1, 0, attachLine);
        modified = true;
        break;
      }
    }
  } else {
    // Insert into Background
    let bgIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith("Background:")) {
        bgIndex = i;
        break;
      }
    }

    if (bgIndex !== -1) {
      lines.splice(bgIndex + 1, 0, attachLine);
      modified = true;
    } else {
      // Create background under Feature
      let featIndex = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith("Feature:")) {
          featIndex = i;
          break;
        }
      }
      if (featIndex !== -1) {
        lines.splice(featIndex + 1, 0, "", "  Background:", attachLine);
        modified = true;
      }
    }
  }

  if (!modified) {
    throw new Error(`Could not locate insertion point for attachment in ${params.targetFeatureFile}`);
  }

  fs.writeFileSync(featureFullPath, lines.join("\n"), "utf-8");

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            success: true,
            resourceType,
            attachedTo: isScenarioTarget ? `Scenario: ${params.scenarioName}` : "Background",
            attachmentPath: relativeAttachPath,
            targetFile: path.relative(ws.root, featureFullPath).replace(/\\/g, "/"),
          },
          null,
          2
        ),
      },
    ],
  };
}
