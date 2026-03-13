const mongoose = require('mongoose');

const battleSchema = new mongoose.Schema({
  player1: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  player2: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [{
    question: String,
    options: [String],
    correctAnswer: String
  }],
  player1Answers: [{
    questionIndex: Number,
    answer: String,
    isCorrect: Boolean,
    timeSpent: Number
  }],
  player2Answers: [{
    questionIndex: Number,
    answer: String,
    isCorrect: Boolean,
    timeSpent: Number
  }],
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'completed'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Battle', battleSchema);