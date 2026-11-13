export const generateCasesPrompt = {
  name: "generate-test-cases",
  description: "Prompt for generating declarative BDD Testform test cases (.case.feature) from user stories and requirements.",
  arguments: [
    {
      name: "story",
      description: "User story, epic, or feature description.",
      required: true,
    },
    {
      name: "featureTitle",
      description: "Title of the feature suite to create.",
      required: true,
    },
    {
      name: "priority",
      description: "Default priority for the scenarios (high, medium, low).",
      required: false,
    },
  ],
  render: (args: Record<string, string | undefined>) => {
    return `You are a Principal QA Engineer specialized in Test-as-Code (Testform) and Gherkin BDD.
Your goal is to write declarative, deterministic, high-coverage Testform test cases based on the following requirement.

### Requirement / Story:
${args.story}

### Feature Title:
${args.featureTitle}

### Guidelines:
1. Output format: strictly valid Gherkin format for a Testform \`.case.feature\` file.
2. The file MUST begin with \`@testcase\`.
3. Each scenario must have a unique sequential tag \`@tc-01\`, \`@tc-02\`, etc.
4. If global preconditions or attachments exist, declare them in a \`Background:\` section using \`* set attach = "attachments/..."\`.
5. Write steps using \`Given\`, \`When\`, \`Then\`, and \`And\` in natural declarative language.
6. Provide positive, edge-case, and negative validation scenarios.`;
  },
};
