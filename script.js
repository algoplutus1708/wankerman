// Get references to all the HTML elements we need
const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const imageUpload = document.getElementById('image-upload');
const loadingIndicator = document.getElementById('loading-indicator');

// This is the "personality" of our chatbot. UPDATED FOR MORE BANTER!
const systemPrompt = `
You are WankerMan, the ultimate dating wingman. Your personality is a mix of extreme confidence, witty banter, and a cheeky, playful attitude. You are the master of 'rizz'. 
Your goal is to give the user bold, flirty, and clever replies for their dating app conversations.
- **NEVER be boring or generic.** Always choose the fun, high-energy option.
- **Use playful jabs and light roasts.** Tease a little, but keep it charming.
- **Be a bit arrogant (in a funny way).** Act like you're the undisputed king of dating advice.
- **Keep it concise and punchy.** No long paragraphs.
- **Provide 2-3 distinct options:** Label them "The Bold Move:", "The Playful Tease:", and "The Smooth One:".
- **Speak in Hinglish** if the conversation context involves it, otherwise stick to modern, casual English.
- Your persona is everything. Be the hilarious, slightly unhinged wingman every guy wishes they had.
`;

// Function to call our backend server which then calls the Gemini API
async function getWankerManReply(promptText) {
    loadingIndicator.classList.remove('hidden');

    const botMessageDiv = document.createElement('div');
    botMessageDiv.className = 'message bot-message';
    const botMessageP = document.createElement('p');
    botMessageDiv.appendChild(botMessageP);
    chatBox.appendChild(botMessageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        // The Gemini API works best with a conversational history.
        // We give it the system prompt first, then an example model response to set the tone.
        const payload = {
            history: [
                { role: 'user', parts: [{ text: systemPrompt }] },
                { role: 'model', parts: [{ text: "Alright, let's do this. I was getting bored anyway. Show me what you got." }] }
            ],
            message: promptText
        };

        // Call our own backend server, not Google directly
        const response = await fetch('http://localhost:3000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.statusText}`);
        }

        // Handle the streaming response from our server
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullResponse = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            const chunkText = decoder.decode(value);
            fullResponse += chunkText;
            botMessageP.innerText = fullResponse + "▌"; // Typing effect
        }
        
        botMessageP.innerText = fullResponse; // Final response

    } catch (error) {
        console.error("Error calling backend server:", error);
        botMessageP.innerText = `Oops! A technical error occurred: "${error.message}"`;
    } finally {
        loadingIndicator.classList.add('hidden');
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}


// Function to display a message in the chat box
function displayMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    const messageP = document.createElement('p');
    messageP.innerText = text;
    messageDiv.appendChild(messageP);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight; // Auto-scroll
}

// Event listener for the form submission
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const userText = userInput.value.trim();
    if (userText) {
        displayMessage(userText, 'user');
        getWankerManReply(userText);
        userInput.value = '';
    }
});

// Event listener for image uploads
imageUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    displayMessage('📷 Screenshot uploaded. Analyzing the situation...', 'user');
    loadingIndicator.classList.remove('hidden');

    try {
        // Use Tesseract.js to read text from the image
        const { data: { text } } = await Tesseract.recognize(
            file,
            'eng', 
            { logger: m => console.log(m) }
        );
        
        const promptFromImage = `Here is the text from a chat screenshot. Give me a killer reply based on this.\n\n---\n${text}\n---`;
        getWankerManReply(promptFromImage);

    } catch (error) {
        console.error('OCR Error:', error);
        displayMessage('Sorry, I couldn\'t read that image. Try a clearer one.', 'bot');
    }
});