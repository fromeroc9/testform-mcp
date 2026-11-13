export const diagnoseBugPrompt = {
  name: "diagnose-test-failure",
  description: "Prompt for analyzing testrun execution failures and generating linked Testform @bug specifications.",
  arguments: [
    {
      name: "failingTestrun",
      description: "Path or identity of the failing testrun (e.g. '@tr-01' or 'testruns/regression.run.feature').",
      required: true,
    },
    {
      name: "targetScenario",
      description: "Address of the failing test case (e.g. 'tests/login.case.feature.@tc-02').",
      required: true,
    },
    {
      name: "failureLog",
      description: "Execution logs, stack traces, or error output.",
      required: true,
    },
  ],
  render: (args: Record<string, string | undefined>) => {
    return `You are a QA Lead and Systems Debugger using Testform (Test-as-Code).
Analyze the failure below and create a linked defect specification in Testform format (\`.bug.feature\`).

### Failing Suite:
${args.failingTestrun}

### Target Failing Case:
${args.targetScenario}

### Failure Log:
${args.failureLog}

### Output Requirements:
1. Valid \`.bug.feature\` file beginning with \`@bug\`.
2. Scenario tagged with sequential tag \`@bg-01\`.
3. Include the explicit link: \`* set target = ${args.targetScenario}\`.
4. Include \`* set severity = high\` (or appropriate severity).
5. Include \`* set status = open\`.
6. Attachments (evidence/logs) must ONLY be placed inside the Scenario (prohibited in Background for bugs).
7. Describe Reproduction Steps clearly using \`Given\`, \`When\`, \`Then\`.`;
  },
};
