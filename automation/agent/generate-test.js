const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });
const { loadFlowContext } = require('./flow-context');
const { buildSystemPrompt, buildUserPrompt } = require('./prompts');

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY in .env (see README or .env template).');
  process.exit(1);
}

async function generateTest(scenario) {
  if (!scenario) {
    console.error('❌ Please provide a scenario.');
    console.error('   Usage: node agent/generate-test.js "your scenario here"');
    process.exit(1);
  }

  console.log(`\n🤖 Generating test for: "${scenario}"\n`);

  // Load API flow context
  const flowContext = loadFlowContext();
  console.log(`✅ Loaded ${flowContext.endpoints.length} endpoints from openapi.yaml`);

  // Build prompts
  const systemPrompt = buildSystemPrompt(flowContext);
  const userPrompt = buildUserPrompt(scenario, flowContext);

  // Call Gemini
  console.log(`📡 Calling Gemini API...`);
  const genAI = new GoogleGenerativeAI(API_KEY);
  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    systemInstruction: systemPrompt,
  });

  const result = await model.generateContent(userPrompt);
  let generated = result.response.text();

  // Strip everything before the first require statement
  const codeStart = generated.indexOf("const { test, expect }");
  if (codeStart > 0) {
    generated = generated.slice(codeStart);
  }

  // Strip markdown code fences if Gemini wraps in ```javascript ... ```
  generated = generated
    .replace(/^```javascript\n?/, '')
    .replace(/^```js\n?/, '')
    .replace(/```$/, '')
    .trim();

  // Write to tests folder
  const words = scenario.toLowerCase().split(' ').slice(0, 4).join('-');
  const fileName = `gen-${words}.spec.js`;
  const outputPath = path.resolve(__dirname, '../tests/', fileName);

  fs.writeFileSync(outputPath, generated, 'utf8');

  console.log(`\n✅ Test generated successfully!`);
  console.log(`📄 File: automation/tests/${fileName}`);
  console.log(`\n▶️  Run it with:`);
  console.log(`   npx playwright test tests/${fileName}\n`);
}

const scenario = process.argv.slice(2).join(' ');
generateTest(scenario);
