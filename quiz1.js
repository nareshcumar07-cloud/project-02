const express = require('express');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const { generateQuiz } = require('../utils/aiQuiz');

const router = express.Router();

router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { topic } = req.body;
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const questions = await generateQuiz(topic, user.skillLevel);

    const quiz = new Quiz({
      userId: user._id,
      topic,
      difficulty: user.skillLevel,
      questions: questions.map(q => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer
      }))
    });

    await quiz.save();

    const questionsForUser = questions.map(q => ({
      question: q.question,
      options: q.options
    }));

    res.json({
      quizId: quiz._id,
      questions: questionsForUser,
      topic,
      difficulty: user.skillLevel
    });
  } catch (error) {
    console.error('Quiz generation error:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

router.post('/submit/:quizId', authenticateToken, async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    let correctCount = 0;
    quiz.questions.forEach((question, index) => {
      const userAnswer = answers[index];
      question.userAnswer = userAnswer;
      question.isCorrect = userAnswer === question.correctAnswer;
      if (question.isCorrect) correctCount++;
    });

    quiz.score = correctCount;
    const coinsEarned = correctCount * 10;
    quiz.coinsEarned = coinsEarned;
    await quiz.save();

    const user = await User.findById(req.userId);
    user.coins += coinsEarned;
    user.quizzesCompleted += 1;
    await user.save();

    res.json({
      score: correctCount,
      totalQuestions: quiz.questions.length,
      coinsEarned,
      totalCoins: user.coins,
      results: quiz.questions.map(q => ({
        question: q.question,
        correctAnswer: q.correctAnswer,
        userAnswer: q.userAnswer,
        isCorrect: q.isCorrect
      }))
    });
  } catch (error) {
    console.error('Quiz submission error:', error);
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
});

router.get('/history', authenticateToken, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ userId: req.userId })
      .sort({ completedAt: -1 })
      .limit(10);
    
    res.json({ quizzes });
  } catch (error) {
    console.error('Quiz history error:', error);
    res.status(500).json({ error: 'Failed to fetch quiz history' });
  }
});

module.exports = router;