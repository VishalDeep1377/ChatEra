const axios = require("axios");
const dotenv = require("dotenv");
const path = require("path");

// Load local .env file
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

async function verify() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  console.log("Using API Key:", apiKey ? `${apiKey.substring(0, 8)}...` : "MISSING");

  if (!apiKey) {
    console.error("Error: GOOGLE_GENERATIVE_AI_API_KEY is missing in .env.local");
    return;
  }

  try {
    console.log("\n--- Available Models (REST API) ---");
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const response = await axios.get(url);
    
    if (response.data && response.data.models) {
      console.log(`Found ${response.data.models.length} models:`);
      response.data.models.forEach((m: any) => {
        // filter for models that support generateContent
        if (m.supportedGenerationMethods.includes("generateContent")) {
            console.log(`- ${m.name.replace("models/", "")}`);
        }
      });
    } else {
      console.log("No models returned in REST response.");
    }
    
  } catch (error: any) {
    console.error("\n--- API ERROR ---");
    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Data:", JSON.stringify(error.response.data, null, 2));
    } else {
      console.error("Message:", error.message);
    }
  }
}

verify();
