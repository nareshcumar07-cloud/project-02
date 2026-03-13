const express = require('express');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/coins', authenticateToken, async (req, res) => {
  try {
    const topUsers = await User.find()
      .sort({ coins: -1 })
      .limit(20)
      .select('username avatar coins battleWins quizzesCompleted');

    res.json({ leaderboard: topUsers });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

router.get('/wins', authenticateToken, async (req, res) => {
  try {
    const topUsers = await User.find()
      .sort({ battleWins: -1 })
      .limit(20)
      .select('username avatar coins battleWins quizzesCompleted');

    res.json({ leaderboard: topUsers });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

router.get('/learners', authenticateToken, async (req, res) => {
  try {
    const topUsers = await User.find()
      .sort({ quizzesCompleted: -1 })
      .limit(20)
      .select('username avatar coins battleWins quizzesCompleted');

    res.json({ leaderboard: topUsers });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

module.exports = router;