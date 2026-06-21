const express = require('express')
const router = express.Router()


const OpenAI =require( "openai");



const { Agent, Runner } = require("@openai/agents");


const openai = new OpenAI({
    apiKey: "AIzaSyBalWbwfWn2SwO7vK8BVi144HyW-cN0NeA",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
});


const tools = [
    {
      type: "function",
      function: {
        name: "get_weather",
        description: "Get current temperature for a given location.",
        parameters: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "City or country e.g. Bogotá, Colombia",
            },
          },
          required: ["location"],
        },
      },
    },
  ];

const getWeather = async (location) => {
    // Call a weather API to get the current temperature for the given location
    // For demonstration purposes, we'll return a hardcoded value
    return `The current temperature in ${location} is 25°C.`;
}

router.post('/ask', async(req, res) => {

    try {
        
let messages=[
        {   role: "system",
            content: "You are a helpful assistant. If the user asks for any weather then call the get_weather tool function." 
        },
        {
            role: "user",
            content: req.body.message,
        },
    ]

let toolCallsEnded = false;
let response;
while(!toolCallsEnded)
{
 response = await openai.chat.completions.create({
    model: "gemini-2.5-flash",
    tools: tools,
    messages:messages ,
});

console.log("Initial response from OpenAI:", response);

const message = response.choices[0].message;

if (message.tool_calls) {
   for (const toolCall of message.tool_calls) {

    if (toolCall.function.name === "get_weather") {
       messages.push(message);

      const args = JSON.parse(toolCall.function.arguments);

      const weatherInfo = await getWeather(args.location);

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: weatherInfo,
      });
    }
    

  }
}
else{
  toolCallsEnded=true
}
}
// const finalResponse = await openai.chat.completions.create({
//     model: "gemini-2.5-flash",
//     tools: tools,
//     messages:messages ,
// });
// console.log("Final response from OpenAI:", finalResponse);

res.send(response.choices[0].message);


    } catch (error) {
        res.status(500).send("An error occurred while processing your request.");
        console.error(error.message);
    }




})

router.post("/ask2", async(req, res) => {




const weatherAgent = new Agent({
  name: "Weather Assistant",
  instructions: "You are a weather assistant.",
  model: "gemini-2.5-flash",
  tools: [
    {
      name: "get_weather",
      description: "Get weather for a location",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string" }
        },
        required: ["location"]
      },
      execute: async ({ location }) => {
        return `The temperature in ${location} is 25°C`;
      }
    }
  ]
});

const runner = new Runner({openai:openai});

const result = await runner.run(
  weatherAgent,
    req.body.message
);

console.log(result.finalOutput);


return res.json({
  response: result.finalOutput
});

        })

        

module.exports = router






