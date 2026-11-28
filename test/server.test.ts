import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { createTestformMcpServer } from "../src/server.js";
import { getWorkspaceInfo } from "../src/utils/workspace.js";
import { handleScaffoldTool } from "../src/tools/scaffold.js";
import { handleAttachTool } from "../src/tools/attach.js";
import { handleStatusTool } from "../src/tools/status.js";
import { handleStateResource } from "../src/resources/state.js";
import { handleSchemaResource } from "../src/resources/schema.js";
import { handleSummaryResource } from "../src/resources/summary.js";
import { generateCasesPrompt } from "../src/prompts/generate-cases.js";
import { diagnoseBugPrompt } from "../src/prompts/diagnose-bug.js";
import { buildReportCliArgs, reportToolSchema } from "../src/tools/report.js";
import { buildImportCliArgs, importToolSchema } from "../src/tools/import.js";
import { diffToolSchema } from "../src/tools/diff.js";
import { buildDestroyCliArgs, destroyToolSchema } from "../src/tools/destroy.js";
import { forceUnlockToolSchema } from "../src/tools/force-unlock.js";

describe("Testform MCP Server", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "testform-mcp-test-"));
  });

  afterEach(() => {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  });

  it("should instantiate server with tools, resources and prompts capabilities", () => {
    const server = createTestformMcpServer();
    expect(server).toBeDefined();
  });

  it("should detect workspace config and scaffold directories", () => {
    const mainYml = `
backend "local" {}
scaffold {
  testcase = "mis_casos"
  testrun  = "mis_corridas"
  bug      = "mis_defectos"
  attach   = "mis_evidencias"
}
`;
    fs.writeFileSync(path.join(tmpDir, "main.yml"), mainYml, "utf-8");

    const info = getWorkspaceInfo(tmpDir);
    expect(info.root).toBe(tmpDir);
    expect(info.configName).toBe("main.yml");
    expect(info.scaffoldDirectories.testcase).toBe("mis_casos");
    expect(info.scaffoldDirectories.attach).toBe("mis_evidencias");
  });

  it("should scaffold testcase, testrun, testplan and bug with sequential tags", async () => {
    // 1. Scaffold Testcase
    const caseRes = await handleScaffoldTool({
      type: "testcase",
      name: "auth_login",
      title: "Inicio de sesión",
      workspaceDir: tmpDir,
      scenarios: ["Login exitoso", "Login credenciales inválidas"],
    });

    const parsedCase = JSON.parse(caseRes.content[0].text);
    expect(parsedCase.success).toBe(true);
    expect(parsedCase.identityTag).toBe("@tc-01");
    expect(fs.existsSync(parsedCase.filePath)).toBe(true);
    expect(parsedCase.content).toContain("@testcase");
    expect(parsedCase.content).toContain("@tc-01");
    expect(parsedCase.content).toContain("@tc-02");

    // 2. Scaffold Bug
    const bugRes = await handleScaffoldTool({
      type: "bug",
      name: "login_timeout",
      title: "Error 504 en login",
      target: "tests/auth_login.case.feature.@tc-02",
      workspaceDir: tmpDir,
    });

    const parsedBug = JSON.parse(bugRes.content[0].text);
    expect(parsedBug.success).toBe(true);
    expect(parsedBug.identityTag).toBe("@bg-01");
    expect(parsedBug.content).toContain("@bug");
    expect(parsedBug.content).toContain("* set target = tests/auth_login.case.feature.@tc-02");
    expect(parsedBug.content).toContain("* set status = open");
  });

  it("should enforce attachment governance rules", async () => {
    // Scaffold a bug file
    const bugRes = await handleScaffoldTool({
      type: "bug",
      name: "ui_crash",
      title: "Crash en checkout",
      workspaceDir: tmpDir,
    });
    const parsedBug = JSON.parse(bugRes.content[0].text);

    // Create a dummy image
    const dummyImg = path.join(tmpDir, "screenshot.png");
    fs.writeFileSync(dummyImg, "fake png content", "utf-8");

    // Attaching to Background in @bug should be forbidden
    await expect(
      handleAttachTool({
        filePath: dummyImg,
        targetFeatureFile: parsedBug.filePath,
        workspaceDir: tmpDir,
      })
    ).rejects.toThrow(/Attachment Governance Violation/);

    // Attaching to Scenario in @bug should succeed
    const attachOk = await handleAttachTool({
      filePath: dummyImg,
      targetFeatureFile: parsedBug.filePath,
      scenarioName: "Crash en checkout",
      workspaceDir: tmpDir,
    });

    const parsedAttach = JSON.parse(attachOk.content[0].text);
    expect(parsedAttach.success).toBe(true);
    expect(parsedAttach.attachedTo).toContain("Scenario: Crash en checkout");

    const updatedBugContent = fs.readFileSync(parsedBug.filePath, "utf-8");
    expect(updatedBugContent).toContain("* set attach = ");
  });

  it("should inspect status and render resources", async () => {
    const statusRes = await handleStatusTool({ workspaceDir: tmpDir });
    const statusParsed = JSON.parse(statusRes.content[0].text);
    expect(statusParsed.workspace).toBe(tmpDir);

    const stateRes = handleStateResource(tmpDir);
    expect(stateRes.uri).toBe("testform://state");

    const schemaRes = handleSchemaResource(tmpDir);
    expect(schemaRes.uri).toBe("testform://schema");

    const summaryRes = handleSummaryResource(tmpDir);
    expect(summaryRes.uri).toBe("testform://summary");
  });

  it("should render prompts properly", () => {
    const renderedCase = generateCasesPrompt.render({
      story: "As a customer I want to add items to cart",
      featureTitle: "Cart Management",
    });
    expect(renderedCase).toContain("@testcase");
    expect(renderedCase).toContain("Cart Management");

    const renderedBug = diagnoseBugPrompt.render({
      failingTestrun: "@tr-01",
      targetScenario: "tests/cart.case.feature.@tc-01",
      failureLog: "AssertionError: expected 2 items but got 1",
    });
    expect(renderedBug).toContain("@bug");
    expect(renderedBug).toContain("tests/cart.case.feature.@tc-01");
  });

  it("should validate CLI-parity tool schemas and argument builders", () => {
    const reportParsed = reportToolSchema.parse({
      type: "bidimensional",
      format: "xlsx",
      groupBy: "squad",
      secondaryGroupBy: "status",
      fields: "priority,owner",
      filter: "status=failed",
      fromFiles: true,
      out: "reports/matrix.xlsx",
    });
    expect(buildReportCliArgs(reportParsed)).toEqual([
      "report",
      "bidimensional",
      "--format",
      "xlsx",
      "--filter",
      "status=failed",
      "--group-by",
      "squad",
      "--secondary-group-by",
      "status",
      "--fields",
      "priority,owner",
      "--from-files",
      "--out",
      "reports/matrix.xlsx",
    ]);

    const importResultsParsed = importToolSchema.parse({
      results: "playwright-report/results.json",
      target: "tests/runs/sprint1.run.feature",
      autoCreateBugs: true,
      lock: false,
    });
    expect(buildImportCliArgs(importResultsParsed)).toEqual([
      "import",
      "--results",
      "playwright-report/results.json",
      "--target",
      "tests/runs/sprint1.run.feature",
      "--auto-create-bugs",
      "--lock=false",
    ]);

    const importIssueParsed = importToolSchema.parse({
      address: "testcase.login.@tc-01",
      issueNumber: "42",
    });
    expect(buildImportCliArgs(importIssueParsed)).toEqual(["import", "testcase.login.@tc-01", "42"]);
    expect(() => buildImportCliArgs(importToolSchema.parse({}))).toThrow(/Either 'results'/);

    expect(diffToolSchema.parse({ refresh: false }).refresh).toBe(false);
    const destroyParsed = destroyToolSchema.parse({
      autoApprove: true,
      parallelism: 5,
      target: "testcase.auth.case.feature.@tc-01",
    });
    expect(destroyParsed.autoApprove).toBe(true);
    expect(buildDestroyCliArgs(destroyParsed)).toEqual([
      "destroy",
      "--input=false",
      "--auto-approve",
      "--parallelism",
      "5",
      "--target",
      "testcase.auth.case.feature.@tc-01",
    ]);
    expect(forceUnlockToolSchema.parse({ lockId: "lock-123" }).force).toBe(true);
  });
});
