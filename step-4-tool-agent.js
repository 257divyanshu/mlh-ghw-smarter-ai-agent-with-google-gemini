// Import GoogleGenAI to communicate with Gemini.
// Import Type because we need to describe the data types expected by our tool's parameters.
import { GoogleGenAI, Type } from "@google/genai";

// Load environment variables from the .env file.
// This makes GEMINI_API_KEY available through process.env.
import "dotenv/config";

// Import Node.js's Promise-based readline API.
// We use this to accept questions from the terminal.
import readline from "node:readline/promises";

// Get the terminal's standard input and output streams.
// `input` = keyboard input
// `output` = terminal output
import { stdin as input, stdout as output } from "node:process";


// Create the Gemini API client.
//
// The API key is read from GEMINI_API_KEY in the .env file.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// Create a terminal interface so that we can continuously read questions from the user.
const rl = readline.createInterface({
  input,
  output,
});


// Our JavaScript tool
//
// This is an ordinary JavaScript function written by us.
// Gemini itself does NOT execute this function.
//
// Gemini can decide that this function is useful, and our application will execute it on Gemini's behalf.
function getWeather(location) {
  // This is our hard-coded weather data.
  //
  // In a real application, this could instead come from a weather API or database.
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

  // Convert the requested location to lowercase so that
  // "London", "LONDON", and "london" all work.
  //
  // Look up that city in our weatherData object.
  const result = weatherData[location.toLowerCase()];

  // If we don't have weather data for the requested location, return a message instead of returning undefined.
  if (!result) {
    return {
      location,
      message: "Weather data is not available for this location.",
    };
  }

  // Return the location along with its weather information.
  //
  // `...result` spreads the temperature and condition
  // properties into this returned object.
  return {
    location,
    ...result,
  };
}


// Tell Gemini about the tool
//
// IMPORTANT:
//
// We are NOT giving Gemini the JavaScript function itself.
//
// We are giving Gemini a description/schema of the function:
// - its name
// - what it does
// - what arguments it accepts
// - what type those arguments should have
//
// Gemini uses this information to decide whether it should request the use of this tool.
const weatherTool = {
  name: "getWeather",
  description: "Get the current weather for a location.",
  parameters: {
    // The function expects an object as its parameters.
    type: Type.OBJECT,

    properties: {
      // The object has a `location` property.
      location: {
        type: Type.STRING,
        description: "The city to get weather information for.",
      },
    },

    // Gemini must provide the location when requesting this tool.
    required: ["location"],
  },
};


// Display instructions when the program starts.
console.log("🤖 Gemini Tool Agent");
console.log("Ask me something. Type 'exit' to quit.\n");


// Keep accepting questions until the user types "exit".
while (true) {

  // Wait for the user to enter a question.
  const userQuestion = await rl.question("You: ");

  // Allow the user to terminate the program.
  if (userQuestion.toLowerCase() === "exit") {
    console.log("\n👋 Goodbye!");
    break;
  }

  try {

    // Ask Gemini the user's question.
    //
    // We also provide Gemini with the description/schema of our `getWeather` tool.
    //
    // Gemini now has two possible choices:
    //
    // 1. Answer the user directly.
    // 2. Request that our application execute `getWeather`.
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userQuestion,
      config: {
        tools: [
          {
            // Make the weather tool available to Gemini.
            functionDeclarations: [weatherTool],
          },
        ],
      },
    });


    // Gemini may return a function call if it decides that the user's question requires our tool.
    //
    // `functionCalls` contains the tool/function calls requested by Gemini.
    //
    // `[0]` takes the first function call.
    //
    // `?.` safely handles the case where Gemini didn't request any function call.
    const functionCall = response.functionCalls?.[0];


    // If Gemini doesn't need a tool, just print its answer.
    //
    // For example, if the user asks:
    // "What is JavaScript?"
    //
    // Gemini can answer directly without using getWeather.
    if (!functionCall) {
      console.log(`\n🤖 Gemini: ${response.text}\n`);
      continue;
    }


    // Gemini decided that the weather tool is needed.
    //
    // Print the function call so we can see what Gemini requested.
    console.log("\n🔧 Gemini decided to use a tool:");
    console.log(functionCall);


    // Our application executes the tool.
    //
    // Gemini requested a location through: `functionCall.args.location`
    //
    // We pass that location to our actual JavaScript function.
    const toolResult = getWeather(functionCall.args.location);


    // Display the result returned by our JavaScript function.
    console.log("\n🌤️ Tool result:");
    console.log(toolResult);


    // Preserve Gemini's original response metadata.
    //
    // This contains the model's response that included its request to call our function.
    const modelContent = response.candidates[0].content;


    // Now we send the tool result BACK to Gemini.
    //
    // Gemini already knows the user's original question and had requested the weather tool.
    //
    // We now give Gemini the actual result produced by our JavaScript function so that Gemini can formulate the final natural-language answer for the user.
    const finalResponse = await ai.models.generateContent({
      model: "gemini-3.6-flash",

      contents: [

        // Give Gemini the original user question again.
        {
          role: "user",
          parts: [
            {
              text: userQuestion,
            },
          ],
        },


        // Include Gemini's previous response containing the function-call request.
        modelContent,


        // Provide the actual result returned by our tool.
        //
        // This tells Gemini:
        // "You asked me to call getWeather. Here is the result."
        {
          role: "user",
          parts: [
            {
              functionResponse: {
                name: functionCall.name,
                response: toolResult,
              },
            },
          ],
        },
      ],

      // Keep the tool available in this second Gemini request.
      config: {
        tools: [
          {
            functionDeclarations: [weatherTool],
          },
        ],
      },
    });


    // `finalResponse.text` contains Gemini's final user-friendly answer based on the tool result.
    console.log(`\n🤖 Gemini: ${finalResponse.text}\n`);

  } catch (error) {

    // If anything goes wrong, display the error
    // instead of crashing the application.
    console.error("\n❌ Something went wrong:");
    console.error(error.message);
    console.log();
  }
}


// Close the terminal interface when the program exits.
rl.close();