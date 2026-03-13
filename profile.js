const express = require('express');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const quizzesCompleted = await Quiz.countDocuments({ userId: req.userId });
    const totalCoinsEarned = await Quiz.aggregate([
      { $match: { userId: user._id } },
      { $group: { _id: null, total: { $sum: '$coinsEarned' } } }
    ]);

    res.json({
      user: {
        ...user.toObject(),
        stats: {
          quizzesCompleted,
          totalCoinsEarned: totalCoinsEarned[0]?.total || 0
        }
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/update', authenticateToken, async (req, res) => {
  try {
    const { avatar, skillLevel } = req.body;
    
    const updateData = {};
    if (avatar) updateData.avatar = avatar;
    if (skillLevel) updateData.skillLevel = skillLevel;

    const user = await User.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true }
    ).select('-password');

    res.json({ message: 'Profile updated', user });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const dailyQuizzes = await Quiz.aggregate([
      { 
        $match: { 
          userId: user._id,
          completedAt: { $gte: last7Days }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
          coins: { $sum: '$coinsEarned' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const monthlyQuizzes = await Quiz.aggregate([
      { 
        $match: { 
          userId: user._id,
          completedAt: { $gte: last30Days }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
          coins: { $sum: '$coinsEarned' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      daily: dailyQuizzes,
      monthly: monthlyQuizzes
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;