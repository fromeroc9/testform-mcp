import * as fs from "node:fs";
import * as path from "node:path";

export interface ParsedGherkinSummary {
  filePath: string;
  relativePath: string;
  type: "testcase" | "testrun" | "testplan" | "bug" | "unknown";
  featureTitle?: string;
  identityTag?: string;
  tags: string[];
  scenarios: {
    name: string;
    identityTag?: string;
    tags: string[];
    line: number;
    status?: string;
    target?: string;
    attachments: string[];
  }[];
  attachments: string[];
}

export function scanWorkspaceFeatureFiles(workspaceRoot: string): ParsedGherkinSummary[] {
  const results: ParsedGherkinSummary[] = [];

  function traverse(dir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "dist") {
        continue;
      }
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        traverse(full);
      } else if (entry.isFile() && entry.name.endsWith(".feature")) {
        const parsed = parseFeatureFile(full, workspaceRoot);
        if (parsed) results.push(parsed);
      }
    }
  }

  traverse(workspaceRoot);
  return results;
}

export function parseFeatureFile(filePath: string, rootDir: string): ParsedGherkinSummary | null {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, "/");
    const lines = content.split("\n");

    let type: ParsedGherkinSummary["type"] = "unknown";
    if (filePath.endsWith(".case.feature")) type = "testcase";
    else if (filePath.endsWith(".run.feature")) type = "testrun";
    else if (filePath.endsWith(".plan.feature")) type = "testplan";
    else if (filePath.endsWith(".bug.feature")) type = "bug";

    let featureTitle: string | undefined = undefined;
    let identityTag: string | undefined = undefined;
    const featureTags: string[] = [];
    const scenarios: ParsedGherkinSummary["scenarios"] = [];
    const rootAttachments: string[] = [];

    let currentScenario: (typeof scenarios)[0] | null = null;
    let inBackground = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith("#")) continue;

      // Extract tags
      if (line.startsWith("@")) {
        const lineTags = line
          .split(/\s+/)
          .filter((t) => t.startsWith("@"))
          .map((t) => t.slice(1));

        if (!featureTitle && scenarios.length === 0 && !currentScenario) {
          featureTags.push(...lineTags);
          for (const t of lineTags) {
            if (/^(tc|tr|tp|bg)-\d+$/i.test(t)) {
              identityTag = `@${t}`;
            }
          }
        } else if (currentScenario) {
          currentScenario.tags.push(...lineTags);
          for (const t of lineTags) {
            if (/^(tc|tr|tp|bg)-\d+$/i.test(t)) {
              currentScenario.identityTag = `@${t}`;
            }
          }
        }
        continue;
      }

      // Feature title
      if (line.startsWith("Feature:")) {
        featureTitle = line.replace(/^Feature:\s*/i, "").trim();
        continue;
      }

      // Background
      if (line.startsWith("Background:")) {
        inBackground = true;
        currentScenario = null;
        continue;
      }

      // Scenario
      if (line.startsWith("Scenario:") || line.startsWith("Scenario Outline:")) {
        inBackground = false;
        const name = line.replace(/^Scenario(\s+Outline)?:\s*/i, "").trim();
        currentScenario = {
          name,
          tags: [],
          line: i + 1,
          attachments: [],
        };
        scenarios.push(currentScenario);
        continue;
      }

      // Attachment matching
      const attachMatch = line.match(/\*\s*(?:set|field)\s+attach(?:ment)?\s*=\s*["']?([^"']+)["']?/i);
      if (attachMatch) {
        const val = attachMatch[1].trim();
        if (inBackground) {
          rootAttachments.push(val);
        } else if (currentScenario) {
          currentScenario.attachments.push(val);
        }
      }

      // Status marker in testrun
      const statusMatch = line.match(/\*\s*(?:set|mark)\s+status\s*=\s*([a-zA-Z_]+)/i);
      if (statusMatch && currentScenario) {
        currentScenario.status = statusMatch[1].toLowerCase();
      }

      // Target marker in bug
      const targetMatch = line.match(/\*\s*(?:set|mark)\s+target\s*=\s*([^\s]+)/i);
      if (targetMatch && currentScenario) {
        currentScenario.target = targetMatch[1];
      }
    }

    return {
      filePath,
      relativePath,
      type,
      featureTitle,
      identityTag,
      tags: featureTags,
      scenarios,
      attachments: rootAttachments,
    };
  } catch {
    return null;
  }
}
