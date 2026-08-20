// Along with GoogleGenAI, import Type to describe the data types expected by our tool parameters.
import { GoogleGenAI, Type } from "@google/genai";

import "dotenv/config";

// Import Node.js's Promise-based readline API.
import readline from "node:readline/promises";

// Get the terminal's standard input and output streams.
import { stdin as input, stdout as output } from "node:process";


// Create the Gemini API client.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// Create a terminal interface for accepting user questions.
const rl = readline.createInterface({
  input,
  output,
});


// Gemini does not execute this function.
// Gemini can request it, and our application executes it.
function getWeather(location) {
  const weatherData = {
    lagos: {
      temperature: 30,
      condition: "Sunny",
    },
    london: {
      temperature: 18,
      condition: "Cloudy",
    },
    "new york": {
      temperature: 24,
      condition: "Partly cloudy",
    },
  };

  const result = weatherData[location.toLowerCase()];

  if (!result) {
    return {
      location,
      message: "Weather data is not available for this location.",
    };
  }

  return {
    location,
    ...result,
  };
}


// This tool uses weather information to provide clothing advice.
function getClothingAdvice(temperature, condition) {
  if (temperature < 10) {
    return {
      advice: "Wear warm clothes like a jacket or sweater.",
    };
  }

  if (temperature < 20) {
    return {
      advice: "Wear a light jacket or sweater.",
    };
  }

  if (temperature > 30) {
    return {
      advice: "Wear light, breathable clothes.",
    };
  }

  if (condition.toLowerCase().includes("rain")) {
    return {
      advice: "Carry an umbrella and wear water-resistant clothes.",
    };
  }

  return {
    advice: "Light, comfortable clothing should be fine.",
  };
}


// Describe getWeather to Gemini so it knows when and how to request it.
const weatherTool = {
  name: "getWeather",
  description: "Get the current weather for a location.",
  parameters: {
    type: Type.OBJECT,

    properties: {
      location: {
        type: Type.STRING,
        description: "The city to get weather information for.",
      },
    },

    required: ["location"],
  },
};


// Describe getClothingAdvice to Gemini so it knows when and how to request it.
const clothingAdviceTool = {
  name: "getClothingAdvice",
  description: "Give clothing advice based on temperature and weather condition.",
  parameters: {
    type: Type.OBJECT,

    properties: {
      temperature: {
        type: Type.NUMBER,
        description: "The current temperature in Celsius.",
      },
      condition: {
        type: Type.STRING,
        description: "The current weather condition.",
      },
    },

    required: ["temperature", "condition"],
  },
};


// Keep both tools available to Gemini.
const tools = [
  {
    functionDeclarations: [weatherTool, clothingAdviceTool],
  },
];


console.log("🤖 Gemini Tool Agent");
console.log("Ask me something. Type 'exit' to quit.\n");

let contents = [];

// Keep accepting questions until the user types "exit".
while (true) {
  const userQuestion = await rl.question("You: ");

  if (userQuestion.toLowerCase() === "exit") {
    console.log("\n👋 Goodbye!");
    break;
  }

  try {
    // `contents` keeps track of everything that has happened during this particular tool-calling process.
    contents.push({
        role: "user",
        parts: [{ text: userQuestion }],
      })

    // Keep asking Gemini for the next action until it no longer requests any tools.
    while (true) {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          tools,
        },
      });

      const functionCalls = response.functionCalls;
      // console.log("\n LOG🗒️ functionCalls:");
      // console.log(functionCalls);

      // No tool call means Gemini has produced its final answer.
      if (!functionCalls?.length) {
        console.log(`\n🤖 Gemini: ${response.text}\n`);
        break;
      }

      // console.log("\n LOG🗒️ response.candidates[0].content:");
      // console.log(response.candidates[0].content);

      // Preserve Gemini's response because it contains the tool-call request.
      contents.push(response.candidates[0].content);

      const functionResponses = [];

      // Gemini can request one or more tools in a single response.
      for (const functionCall of functionCalls) {
        console.log("\n🔧 Gemini decided to use a tool:");
        console.log(functionCall);

        let toolResult;

        // Execute the JavaScript function corresponding to
        // the tool requested by Gemini.
        if (functionCall.name === "getWeather") {
          toolResult = getWeather(functionCall.args.location);

          console.log("\n🌤️ Tool result:");
          console.log(toolResult);
        } else if (functionCall.name === "getClothingAdvice") {
          toolResult = getClothingAdvice(
            functionCall.args.temperature,
            functionCall.args.condition
          );

          console.log("\n👕 Tool result:");
          console.log(toolResult);
        }

        // Store the tool result so Gemini can use it in its next response.
        functionResponses.push({
          functionResponse: {
            name: functionCall.name,
            response: toolResult,
          },
        });
      }

      // Send the tool results back to Gemini.
      //
      // Gemini can now either:
      // 1. Give the final answer, or
      // 2. Request another tool.
      //
      // If it requests another tool, the while loop runs again.
      contents.push({
        role: "user",
        parts: functionResponses,
      });
    }
  } catch (error) {
    console.error("\n❌ Something went wrong:");
    console.error(error.message);
    console.log();
  }
}

rl.close();