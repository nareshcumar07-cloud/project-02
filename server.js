require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

const authRoutes = require('./routes/auth');
const quizRoutes = require('./routes/quiz');
const shopRoutes = require('./routes/shop');
const friendRoutes = require('./routes/friends');
const profileRoutes = require('./routes/profile');
const leaderboardRoutes = require('./routes/leaderboard');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGINS || '*',
    methods: ['GET', 'POST']
  }
});

const PORT = 8001;
const JWT_SECRET = process.env.JWT_SECRET || 'gamified-learning-secret-key-2026';

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGINS || '*' }));
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URL, {
  dbName: process.env.DB_NAME
})
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'gamified-learning-platform' });
});

// Socket.io for real-time features
const activeUsers = new Map();
const activeBattles = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('authenticate', (token) => {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.userId;
      activeUsers.set(decoded.userId, socket.id);
      console.log('User authenticated:', decoded.userId);
    } catch (error) {
      console.error('Socket authentication error:', error);
    }
  });

  socket.on('invite_to_house', ({ friendId, houseData }) => {
    const friendSocketId = activeUsers.get(friendId);
    if (friendSocketId) {
      io.to(friendSocketId).emit('house_invitation', {
        from: socket.userId,
        houseData
      });
    }
  });

  socket.on('start_battle', ({ opponentId, battleId }) => {
    const opponentSocketId = activeUsers.get(opponentId);
    if (opponentSocketId) {
      activeBattles.set(battleId, { player1: socket.id, player2: opponentSocketId });
      io.to(opponentSocketId).emit('battle_invitation', {
        from: socket.userId,
        battleId
      });
    }
  });

  socket.on('battle_answer', ({ battleId, answer, questionIndex }) => {
    const battle = activeBattles.get(battleId);
    if (battle) {
      const otherPlayer = battle.player1 === socket.id ? battle.player2 : battle.player1;
      io.to(otherPlayer).emit('opponent_answered', { questionIndex });
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      activeUsers.delete(socket.userId);
    }
    console.log('User disconnected:', socket.id);
  });
});

app.set('io', io);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});

module.exports = { app, io, JWT_SECRET };