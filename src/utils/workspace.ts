import * as fs from "node:fs";
import * as path from "node:path";
import * as YAML from "yaml";

export interface TestformWorkspaceInfo {
  root: string;
  configPath?: string;
  configName?: string;
  statePath?: string;
  hasState: boolean;
  config?: any;
  scaffoldDirectories: {
    testcase: string;
    testrun: string;
    testplan: string;
    bug: string;
    attach: string;
  };
}

/**
 * Searches upward from startDir for a Testform project root (indicated by main.yml, testform.yml, or testform.state).
 */
export function findWorkspaceRoot(startDir: string = process.cwd()): string {
  let curr = path.resolve(startDir);
  while (true) {
    if (
      fs.existsSync(path.join(curr, "main.yml")) ||
      fs.existsSync(path.join(curr, "main.yaml")) ||
      fs.existsSync(path.join(curr, "testform.yml")) ||
      fs.existsSync(path.join(curr, "testform.yaml")) ||
      fs.existsSync(path.join(curr, "testform.state"))
    ) {
      return curr;
    }
    const parent = path.dirname(curr);
    if (parent === curr) {
      break;
    }
    curr = parent;
  }
  return startDir;
}

/**
 * Detects and reads the workspace configuration.
 */
export function getWorkspaceInfo(workspaceDir?: string): TestformWorkspaceInfo {
  const root = findWorkspaceRoot(workspaceDir || process.cwd());

  const possibleConfigs = ["main.yml", "main.yaml", "testform.yml", "testform.yaml"];
  let configPath: string | undefined = undefined;
  let configName: string | undefined = undefined;
  let parsedConfig: any = undefined;

  let rawContent = "";
  for (const name of possibleConfigs) {
    const full = path.join(root, name);
    if (fs.existsSync(full)) {
      configPath = full;
      configName = name;
      try {
        rawContent = fs.readFileSync(full, "utf-8");
        parsedConfig = YAML.parse(rawContent);
      } catch (e) {
        console.error(`Warning: Failed to parse ${name}:`, e);
      }
      break;
    }
  }

  const statePath = path.join(root, "testform.state");
  const hasState = fs.existsSync(statePath);

  // Extract scaffold configuration with fallback to standard defaults (supports YAML and HCL-style scaffold block)
  const scaffold = parsedConfig?.scaffold || parsedConfig?.testform?.scaffold || {};

  // If HCL-style block: scaffold { testcase = "..." }
  let hclScaffold: Record<string, string> = {};
  if (rawContent) {
    const blockMatch = rawContent.match(/scaffold\s*\{([^}]+)\}/i);
    if (blockMatch) {
      const inside = blockMatch[1];
      const lines = inside.split("\n");
      for (const line of lines) {
        const m = line.match(/^\s*([a-zA-Z0-9_-]+)\s*=\s*["']?([^"'\s]+)["']?/);
        if (m) {
          hclScaffold[m[1]] = m[2];
        }
      }
    }
  }

  const scaffoldDirectories = {
    testcase: scaffold.testcase || hclScaffold.testcase || "tests",
    testrun: scaffold.testrun || hclScaffold.testrun || "testruns",
    testplan: scaffold.testplan || hclScaffold.testplan || "testplans",
    bug: scaffold.bug || hclScaffold.bug || "bugs",
    attach: scaffold.attach || hclScaffold.attach || "attachments",
  };

  return {
    root,
    configPath,
    configName,
    statePath: hasState ? statePath : undefined,
    hasState,
    config: parsedConfig,
    scaffoldDirectories,
  };
}

/**
 * Reads and parses the current testform.state JSON file if present.
 */
export function readStateFile(workspaceDir?: string): any | null {
  const info = getWorkspaceInfo(workspaceDir);
  if (!info.statePath || !fs.existsSync(info.statePath)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(info.statePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
