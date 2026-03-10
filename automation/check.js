const { GoogleGenerativeAI } = require("@google/generative-ai");

const API_KEY = "AIzaSyD5MUnTDnoeZqdeX768tfqgyRB3tyPPEPA"; // Replace with your key
const genAI = new GoogleGenerativeAI(API_KEY);

async function listAllModels() {
  try {
    // We use the base URL for the API to get the model list directly
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
    );
    
    const data = await response.json();

    console.log("--- Available Models ---");
    if (data.models) {
      data.models.forEach((model) => {
        // Filter for models that can actually generate text/code
        if (model.supportedGenerationMethods.includes("generateContent")) {
          console.log(`> Name: ${model.name}`);
          console.log(`  Tokens: ${model.inputTokenLimit} (Input) / ${model.outputTokenLimit} (Output)`);
          console.log("------------------------");
        }
      });
    } else {
      console.log("No models found. Check your API key permissions.");
      console.log(data); // Log error message if any
    }
  } catch (error) {
    console.error("Error fetching models:", error);
  }
}

listAllModels();