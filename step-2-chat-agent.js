// Import GoogleGenAI — the main class provided by Google's Gemini SDK.
// We use it to create a client that can communicate with Gemini.
import { GoogleGenAI } from "@google/genai";

// Automatically load variables from the `.env` file into `process.env`.
// This is where our GEMINI_API_KEY is stored.
import "dotenv/config";

// Import Node.js's readline API for taking input from the terminal.
// `/promises` gives us a Promise-based version, so we can use `await`.
import readline from "node:readline/promises";

// Get Node.js's standard input and output streams.
// `stdin` = keyboard input
// `stdout` = terminal output
import { stdin as input, stdout as output } from "node:process";


// Create the Gemini API client.
//
// The API key is taken from the environment variable GEMINI_API_KEY, which was loaded from `.env` above.
//
// `ai` is now our entry point for interacting with Gemini.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// Create a chat session with Gemini.
//
// Unlike step 1, where every request was independent, a chat session maintains the conversation history.
//
// This means Gemini can use previous messages when answering subsequent questions in the SAME chat session.
const chat = ai.chats.create({
  // Specify which Gemini model should handle the conversation.
  model: "gemini-2.5-flash",

  // `config` contains configuration for this chat session.
  config: {

    // `systemInstruction` defines Gemini's overall behavior/personality.
    //
    // This is different from the user's individual questions.
    // It tells Gemini HOW it should respond throughout the conversation.
    systemInstruction: `
      You are a friendly AI mentor helping beginner developers.

      Keep your answers concise and easy to understand.
      Explain technical concepts using simple examples.
    `,
  },
});


// Create an interface for interacting with the user through the terminal.
//
// `input` tells readline where to get input from (keyboard).
// `output` tells readline where to display output (terminal).
const rl = readline.createInterface({
  input,
  output,
});


// Display some instructions when the program starts.
console.log("🤖 Gemini AI Agent");
console.log("Type 'exit' anytime to quit.\n");


// Keep asking the user questions until they type "exit".
//
// `while (true)` creates an infinite loop.
// The loop is manually stopped using `break` when the user types "exit".
while (true) {

  // Wait for the user to enter a question in the terminal.
  //
  // `await` pauses execution until the user presses Enter.
  // The entered text is stored in `question`.
  const question = await rl.question("You: ");


  // Check whether the user wants to quit.
  //
  // `toLowerCase()` makes this case-insensitive: "exit", "EXIT", "Exit", etc. all work.
  if (question.toLowerCase() === "exit") {
    console.log("\n👋 Goodbye!");

    // Stop the while loop.
    break;
  }


  try {

    // Send the user's question to the existing chat session.
    //
    // IMPORTANT:
    // We are using `chat.sendMessage()` instead of `ai.models.generateContent()` from step 1.
    //
    // Because this is a CHAT session, Gemini keeps track of the previous messages in this conversation.
    const response = await chat.sendMessage({
      message: question,
    });


    // `response.text` contains Gemini's generated answer.
    // Print that answer to the terminal.
    console.log(`\n🤖 Gemini: ${response.text}\n`);

  } catch (error) {

    // If something goes wrong while communicating with Gemini, prevent the entire program from crashing.
    //
    // Instead, display an error message and allow the user to continue asking questions.
    console.error("\n❌ Something went wrong:");
    console.error(error.message);
    console.log();
  }
}


// Once the user exits the loop, close the readline interface because we no longer need to accept terminal input.
rl.close();