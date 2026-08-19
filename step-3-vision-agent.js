// Import the GoogleGenAI class from Google's Gemini SDK.
// This is used to create a Gemini API client and communicate
// with Gemini models.
import { GoogleGenAI } from "@google/genai";

// Load environment variables from the `.env` file.
// This makes GEMINI_API_KEY available through process.env.
import "dotenv/config";

// Import Node.js's built-in filesystem module.
// We use it to read the image file from our local machine.
import fs from "node:fs";

// Create the Gemini client.
//
// The API key is taken from the GEMINI_API_KEY environment
// variable that was loaded from the `.env` file above.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Read the image file from the local filesystem.
//
// `readFileSync()` reads the file synchronously, meaning the
// program waits until the image has been completely read.
//
// `encoding: "base64"` tells Node.js to directly convert the
// binary image data into a Base64-encoded string.
//
// Base64 is used because the Gemini API expects the image data
// to be provided as a string when sending it inline.
//
// `imageData` therefore contains the Base64 representation
// of `demo2-image.jpg`.
const imageData = fs.readFileSync("demo-image.jpg", {
  encoding: "base64",
});


// Ask Gemini to analyze the image.
//
// `generateContent()` sends our request to the Gemini model.
//
// `model` specifies which Gemini model should process the request.
//
// `contents` contains two pieces of information:
//   1. A text instruction telling Gemini what to do.
//   2. The actual image data that Gemini should analyze.
const response = await ai.models.generateContent({
  model: "gemini-3.6-flash",
  contents: [
    {
      // Tell Gemini what we want it to do with the image.
      text: "Describe this image in detail.",
    },
    {
      // Provide the actual image to Gemini.
      inlineData: {
        // Tell Gemini that the provided data represents a JPEG image.
        mimeType: "image/jpeg",

        // The Base64-encoded image data that we read above.
        data: imageData,
      },
    },
  ],
});


// `response.text` contains Gemini's textual response.
//
// Print Gemini's description of the image to the terminal.
console.log(response.text);