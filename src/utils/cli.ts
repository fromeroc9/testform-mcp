import { execFile, spawn } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface CliExecutionResult {
  command: string;
  args: string[];
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  json?: any;
}

export function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\u001B\[[0-9;]*[a-zA-Z]/g, "");
}

/**
 * Resolves the Testform CLI command.
 * Precedence:
 * 1. TESTFORM_CLI_PATH environment variable
 * 2. Sibling repo `../testform/dist/index.js` (for local monorepo development)
 * 3. System PATH `testform`
 */
export function resolveTestformCli(): { command: string; baseArgs: string[] } {
  if (process.env.TESTFORM_CLI_PATH && fs.existsSync(process.env.TESTFORM_CLI_PATH)) {
    const custom = process.env.TESTFORM_CLI_PATH;
    if (custom.endsWith(".js") || custom.endsWith(".mjs")) {
      return { command: process.execPath, baseArgs: [custom] };
    }
    return { command: custom, baseArgs: [] };
  }

  // Check sibling testform repo dist/index.js
  const devSibling = path.resolve(process.cwd(), "..", "testform", "dist", "index.js");
  if (fs.existsSync(devSibling)) {
    return { command: process.execPath, baseArgs: [devSibling] };
  }

  // Default to global command
  return { command: "testform", baseArgs: [] };
}

/**
 * Executes a Testform CLI command inside a given workspace directory.
 */
export async function runTestformCommand(
  args: string[],
  cwd: string = process.cwd(),
  timeoutMs: number = 60000
): Promise<CliExecutionResult> {
  const resolved = resolveTestformCli();
  const fullArgs = [...resolved.baseArgs, ...args];
  const startTime = Date.now();

  try {
    const { stdout, stderr } = await execFileAsync(resolved.command, fullArgs, {
      cwd,
      timeout: timeoutMs,
      maxBuffer: 20 * 1024 * 1024,
      env: {
        ...process.env,
        FORCE_COLOR: "0",
        NO_COLOR: "1",
      },
    });

    const durationMs = Date.now() - startTime;
    const cleanStdout = stripAnsi(stdout || "");
    const cleanStderr = stripAnsi(stderr || "");

    let parsedJson: any = undefined;
    if (args.includes("--json") || args.includes("-json")) {
      try {
        parsedJson = JSON.parse(cleanStdout);
      } catch {
        // Fallback: search for first JSON object/array
        const jsonMatch = cleanStdout.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (jsonMatch) {
          try {
            parsedJson = JSON.parse(jsonMatch[1]);
          } catch {
            // ignore
          }
        }
      }
    }

    return {
      command: `${resolved.command} ${fullArgs.join(" ")}`,
      args,
      exitCode: 0,
      stdout: cleanStdout,
      stderr: cleanStderr,
      durationMs,
      json: parsedJson,
    };
  } catch (err: any) {
    const durationMs = Date.now() - startTime;
    const cleanStdout = stripAnsi(err.stdout || "");
    const cleanStderr = stripAnsi(err.stderr || err.message || "");

    let parsedJson: any = undefined;
    if (cleanStdout) {
      try {
        parsedJson = JSON.parse(cleanStdout);
      } catch {
        // ignore
      }
    }

    return {
      command: `${resolved.command} ${fullArgs.join(" ")}`,
      args,
      exitCode: typeof err.code === "number" ? err.code : 1,
      stdout: cleanStdout,
      stderr: cleanStderr,
      durationMs,
      json: parsedJson,
    };
  }
}
