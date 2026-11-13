export const releasePlanPrompt = {
  name: "create-regression-plan",
  description: "Prompt for orchestrating a release or sprint master test plan (.plan.feature) aggregating testrun suites.",
  arguments: [
    {
      name: "releaseVersion",
      description: "Target version or sprint name (e.g. 'v1.4.0', 'Sprint 24').",
      required: true,
    },
    {
      name: "includedSuites",
      description: "Comma-separated list or description of test runs / suites to include.",
      required: true,
    },
  ],
  render: (args: Record<string, string | undefined>) => {
    return `You are a QA Architect building a master Testform test plan (\`.plan.feature\`).

### Target Release:
${args.releaseVersion}

### Suites to Include:
${args.includedSuites}

### Instructions:
1. Start with \`@testplan\` and sequential tag \`@tp-01\`.
2. Feature title: Release Verification Plan - ${args.releaseVersion}.
3. Define metadata in \`Background:\` (\`* set release = "${args.releaseVersion}"\`).
4. In \`@testplan\`, attachments are only permitted in the \`Background:\` section.
5. Organize verification suites using \`Rule:\` blocks.`;
  },
};
