// server.js
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
const cors = require('cors');

dotenv.config(); // Load environment variables from .env file

const app = express();
const port = 3000;

// Middleware
app.use(cors()); // Allow requests from our frontend
app.use(express.json()); // Allow the server to read JSON from requests

// Initialize the Google AI client with the API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Define the endpoint for chat
app.post('/chat', async (req, res) => {
    try {
        // We'll use a fast and capable model
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest"});

        // Get the chat history and the new message from the frontend
        const { history, message } = req.body;
        
        const chat = model.startChat({
            history: history,
        });

        // Start the streaming response
        const result = await chat.sendMessageStream(message);

        // Set headers for streaming
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Transfer-Encoding', 'chunked');

        // Send each chunk as it arrives
        for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            res.write(chunkText);
        }
        
        // End the response stream
        res.end();

    } catch (error) {
        console.error(error);
        res.status(500).send('Something went wrong with the AI call.');
    }
});

app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
});