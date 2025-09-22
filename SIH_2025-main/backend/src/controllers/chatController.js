const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini client using API key from environment
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }
  return new GoogleGenerativeAI(apiKey);
}

// POST /api/chat
// Body: { messages: [{ role: 'user'|'assistant'|'system', content: string }], model?: string }
exports.createChatCompletion = async (req, res) => {
  try {
    const { messages = [], model = 'gemini-1.5-flash' } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'messages must be a non-empty array' });
    }

    const genAI = getGeminiClient();
    const geminiModel = genAI.getGenerativeModel({ model });

    // Convert OpenAI-like role/content into a single prompt for Gemini
    const systemParts = messages
      .filter(m => m.role === 'system' && typeof m.content === 'string')
      .map(m => m.content)
      .join('\n');

    const conversationParts = messages
      .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `${systemParts ? systemParts + '\n\n' : ''}${conversationParts}`.trim();

    const result = await geminiModel.generateContent(prompt);
    const text = result?.response?.text?.() || '';

    return res.status(200).json({
      reply: text,
      model,
    });
  } catch (error) {
    console.error('Gemini chat error:', error);
    const status = error?.response?.status || 500;
    return res.status(status).json({ message: 'Failed to get response from Gemini', error: error?.message || String(error) });
  }
};


