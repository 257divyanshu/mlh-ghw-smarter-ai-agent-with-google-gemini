# MLH GHW — Smarter AI Agent with Google Gemini

An AI agent built as part of Major League Hacking (MLH) Global Hack Week — Agents Track, and later extended to explore iterative tool calling and tool chaining with Google Gemini.

This project started with the "Building Smarter AI Agents with Google Gemini" exercise, where I explored the fundamentals of building AI agents with the Gemini API. After completing the original implementation, I extended the tool-calling agent to support multi-step tool execution.

## What I Built

The project demonstrates a progression from a basic Gemini API request to an interactive AI agent with vision and tool-calling capabilities.

### Original progression

* **Step 1 — Gemini API Request**

  * Makes a basic request to a Gemini model.
  * Sends a prompt and prints the model's response.

* **Step 2 — Interactive Chat Agent**

  * Adds terminal-based user interaction.
  * Maintains conversation context within a chat session.

* **Step 3 — Vision Agent**

  * Sends an image along with a text prompt.
  * Uses Gemini's multimodal capabilities to analyze the image.

* **Step 4 — Tool-Calling Agent**

  * Defines an application-provided `getWeather()` tool.
  * Allows Gemini to decide when the tool is needed.
  * Executes the tool in application code and returns the result to Gemini.

### My extension

I extended `step-4-tool-agent.js` to support **iterative tool calling and tool chaining**.

The agent can now:

* Call `getWeather()` to obtain weather information.
* Use the result of `getWeather()` as input for `getClothingAdvice()`.
* Continue making tool calls until Gemini has enough information to answer the user.
* Maintain conversation history across multiple user turns.

## Tool Chaining

The original tool-calling flow was essentially:

```text
User
 ↓
Gemini
 ↓
getWeather()
 ↓
Tool Result
 ↓
Gemini
 ↓
Final Response
```

The extension allows the agent to perform multiple tool calls:

```text
User
 ↓
Gemini
 ↓
getWeather()
 ↓
Weather Result
 ↓
Gemini
 ↓
getClothingAdvice()
 ↓
Clothing Advice
 ↓
Gemini
 ↓
Final Response
```

The important part is that the application does **not** hard-code the sequence of tool calls.

Gemini receives the result of one tool and can decide that another tool is required.

### Example

```text
You: What's the weather in London and what should I wear?

→ getWeather("London")

Tool result:
{
  location: "London",
  temperature: 18,
  condition: "Cloudy"
}

→ getClothingAdvice(18, "Cloudy")

Tool result:
{
  advice: "Wear a light jacket or sweater."
}

🤖 Gemini:
The weather in London is 18°C and cloudy.
You should wear a light jacket or sweater.
```

## How Tool Chaining Works

The agent uses an iterative tool-calling loop:

1. Send the user's request to Gemini along with the available tool definitions.
2. Check whether Gemini requested a tool.
3. Execute the requested JavaScript function in the application.
4. Add the tool result to the conversation.
5. Send the updated conversation back to Gemini.
6. If Gemini requests another tool, repeat the process.
7. When Gemini no longer requests a tool, return its final response to the user.

This creates a **reason → act → observe → reason → act** workflow.

## Tools

| Tool                  | Purpose                                                             |
| --------------------- | ------------------------------------------------------------------- |
| `getWeather()`        | Returns weather information for a supported city                    |
| `getClothingAdvice()` | Provides clothing advice based on temperature and weather condition |

Both tools return structured results so they can be passed back to Gemini reliably.

## Conversation History

The application maintains the conversation in a `contents` array.

Instead of creating a new conversation for every user question, new messages and tool interactions are appended to the existing history.

This allows the agent to answer follow-up questions using previous context, such as:

```text
You: What's the weather in London and what should I wear?

🤖 Gemini: The weather in London is 18°C and cloudy.
You should wear a light jacket or sweater.

You: Which city did I ask about first?

🤖 Gemini: You asked about London first.
```

## Tech Stack

* JavaScript
* Node.js
* Google Gemini API

## Project Structure

```text
mlh-ghw-smarter-ai-agent-with-google-gemini/
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── step-1-gemini.js
├── step-2-chat-agent.js
├── step-3-vision-agent.js
└── step-4-tool-agent.js
```

### Files

| File                     | Purpose                                                 |
| ------------------------ | ------------------------------------------------------- |
| `step-1-gemini.js`       | Makes a basic request to the Gemini API                 |
| `step-2-chat-agent.js`   | Adds terminal interaction and conversational context    |
| `step-3-vision-agent.js` | Adds image understanding                                |
| `step-4-tool-agent.js`   | Implements tool calling and the tool-chaining extension |

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/257divyanshu/mlh-ghw-smarter-ai-agent-with-google-gemini.git
cd mlh-ghw-smarter-ai-agent-with-google-gemini
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the API key

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_api_key_here
```

### 4. Run the examples

#### Step 1 — Gemini API Request

```bash
node step-1-gemini.js
```

#### Step 2 — Interactive Chat Agent

```bash
node step-2-chat-agent.js
```

#### Step 3 — Vision Agent

```bash
node step-3-vision-agent.js
```

#### Step 4 — Tool-Calling Agent + Tool Chaining

```bash
node step-4-tool-agent.js
```

## What I Learned

Through the original GHW exercise and the extension, I explored:

- Defining structured tool parameters with schemas
- Implementing iterative tool calling
- Building multi-step tool chains
- Passing the output of one tool into another tool
- Designing tools with structured, predictable outputs
- Separating model-driven decision making from tool execution logic

The extension was intentionally kept small. The goal was to go beyond the original single-tool example and understand how multi-step tool use works in an AI agent.

## Acknowledgement

This project was originally built as part of Major League Hacking (MLH) Global Hack Week — Agents Track.

The original exercise provided the foundation for this project. The iterative tool-calling and tool-chaining extension was added afterward as a personal exploration of how an AI agent can perform multi-step actions using application-defined tools.
