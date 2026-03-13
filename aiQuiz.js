require('dotenv').config();
const { LlmChat, UserMessage } = require('emergentintegrations/llm/chat');

const EMERGENT_LLM_KEY = process.env.EMERGENT_LLM_KEY;

async function generateQuiz(topic, difficulty) {
  try {
    const chat = new LlmChat({
      api_key: EMERGENT_LLM_KEY,
      session_id: `quiz-${Date.now()}`,
      system_message: 'You are an expert quiz generator. Generate educational quiz questions in valid JSON format only.'
    });

    chat.with_model('openai', 'gpt-4o');

    const prompt = `Generate 5 multiple choice questions about "${topic}" with ${difficulty} difficulty level.

Return ONLY a valid JSON array with this exact structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A"
  }
]

Rules:
- ${difficulty === 'beginner' ? 'Keep questions simple and straightforward' : ''}
- ${difficulty === 'intermediate' ? 'Include moderate complexity' : ''}
- ${difficulty === 'expert' ? 'Make questions challenging and detailed' : ''}
- Return ONLY the JSON array, no additional text
- Ensure correctAnswer matches exactly one of the options`;

    const userMessage = new UserMessage({ text: prompt });
    const response = await chat.send_message(userMessage);

    let questions;
    try {
      const jsonMatch = response.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      } else {
        questions = JSON.parse(response);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', response);
      throw new Error('Invalid response format from AI');
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('No questions generated');
    }

    return questions.slice(0, 5);
  } catch (error) {
    console.error('Quiz generation error:', error);
    throw error;
  }
}

module.exports = { generateQuiz };