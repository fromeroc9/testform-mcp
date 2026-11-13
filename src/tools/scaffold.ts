import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import { getWorkspaceInfo } from "../utils/workspace.js";
import { scanWorkspaceFeatureFiles } from "../utils/parser.js";

export const scaffoldToolSchema = z.object({
  type: z.enum(["testcase", "testrun", "testplan", "bug"]).describe("Type of Testform specification to scaffold."),
  name: z.string().describe("Base name for the file (e.g. 'auth_login', 'checkout_flow', 'release_v1')."),
  title: z.string().describe("Feature title for the specification."),
  folder: z.string().optional().describe("Optional subfolder relative to the scaffold directory."),
  target: z.string().optional().describe("For @bug type: target failing testcase reference (e.g. 'tests/login.case.feature.@tc-01')."),
  scenarios: z.array(z.string()).optional().describe("List of scenario titles to include in the scaffold."),
  attachments: z.array(z.string()).optional().describe("List of attachment file paths to link via `* set attach = ...`."),
  workspaceDir: z.string().optional().describe("Directory of the Testform project. Defaults to current working directory."),
});

export async function handleScaffoldTool(params: z.infer<typeof scaffoldToolSchema>) {
  const ws = getWorkspaceInfo(params.workspaceDir);
  const baseDir = ws.scaffoldDirectories[params.type] || "tests";
  const targetDir = params.folder ? path.join(ws.root, baseDir, params.folder) : path.join(ws.root, baseDir);

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Calculate next sequential identity tag
  const allFiles = scanWorkspaceFeatureFiles(ws.root);
  const prefixMap = { testcase: "tc", testrun: "tr", testplan: "tp", bug: "bg" } as const;
  const targetPrefix = prefixMap[params.type];

  let highestNum = 0;
  for (const f of allFiles) {
    if (f.identityTag) {
      const m = f.identityTag.match(new RegExp(`^@${targetPrefix}-(\\d+)$`, "i"));
      if (m) highestNum = Math.max(highestNum, parseInt(m[1], 10));
    }
    for (const sc of f.scenarios) {
      if (sc.identityTag) {
        const m = sc.identityTag.match(new RegExp(`^@${targetPrefix}-(\\d+)$`, "i"));
        if (m) highestNum = Math.max(highestNum, parseInt(m[1], 10));
      }
    }
  }

  const nextTag = `@${targetPrefix}-${String(highestNum + 1).padStart(2, "0")}`;
  const extMap = {
    testcase: ".case.feature",
    testrun: ".run.feature",
    testplan: ".plan.feature",
    bug: ".bug.feature",
  };
  const cleanName = params.name.replace(/\.(case|run|plan|bug)?\.feature$/i, "");
  const fileName = `${cleanName}${extMap[params.type]}`;
  const filePath = path.join(targetDir, fileName);

  if (fs.existsSync(filePath)) {
    throw new Error(`File already exists at: ${filePath}`);
  }

  let content = "";
  if (params.type === "testcase") {
    content = `@testcase\nFeature: ${params.title}\n\n`;
    if (params.attachments && params.attachments.length > 0) {
      content += `  Background:\n`;
      for (const att of params.attachments) {
        content += `    * set attach = "${att}"\n`;
      }
      content += `\n`;
    }

    const scenariosList = params.scenarios && params.scenarios.length > 0 ? params.scenarios : ["Validación de flujo principal"];
    scenariosList.forEach((scName, idx) => {
      const scTag = `@tc-${String(highestNum + 1 + idx).padStart(2, "0")}`;
      content += `  ${scTag}\n  Scenario: ${scName}\n    Given el sistema se encuentra en estado inicial\n    When el usuario realiza la acción esperada\n    Then el resultado concuerda con la especificación\n\n`;
    });
  } else if (params.type === "testrun") {
    content = `@testrun ${nextTag}\nFeature: ${params.title}\n\n`;
    content += `  Background:\n    * set environment = "staging"\n`;
    if (params.attachments && params.attachments.length > 0) {
      for (const att of params.attachments) {
        content += `    * set attach = "${att}"\n`;
      }
    }
    content += `\n`;

    const scenariosList = params.scenarios && params.scenarios.length > 0 ? params.scenarios : ["Suite de verificación"];
    scenariosList.forEach((scName) => {
      content += `  Scenario: ${scName}\n    * set status = pending\n\n`;
    });
  } else if (params.type === "testplan") {
    content = `@testplan ${nextTag}\nFeature: ${params.title}\n\n`;
    content += `  Background:\n    * set release = "1.0.0"\n`;
    if (params.attachments && params.attachments.length > 0) {
      for (const att of params.attachments) {
        content += `    * set attach = "${att}"\n`;
      }
    }
    content += `\n  Rule: Suite de Regresión\n    Scenario: Cobertura de funcionalidades críticas\n\n`;
  } else if (params.type === "bug") {
    content = `@bug\nFeature: ${params.title}\n\n`;
    content += `  ${nextTag}\n  Scenario: ${params.title}\n`;
    if (params.target) {
      content += `    * set target = ${params.target}\n`;
    }
    content += `    * set severity = high\n    * set status = open\n`;
    if (params.attachments && params.attachments.length > 0) {
      for (const att of params.attachments) {
        content += `    * set attach = "${att}"\n`;
      }
    }
    content += `\n`;
  }

  fs.writeFileSync(filePath, content, "utf-8");
  const relPath = path.relative(ws.root, filePath).replace(/\\/g, "/");

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            success: true,
            type: params.type,
            filePath,
            relativePath: relPath,
            identityTag: nextTag,
            content,
          },
          null,
          2
        ),
      },
    ],
  };
}
