const express = require('express');
const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { query } = req.query;
    
    const users = await User.find({
      $and: [
        { _id: { $ne: req.userId } },
        {
          $or: [
            { username: { $regex: query, $options: 'i' } },
            { email: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    }).select('username email avatar coins battleWins').limit(10);

    res.json({ users });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

router.post('/request', authenticateToken, async (req, res) => {
  try {
    const { receiverId } = req.body;

    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: req.userId, receiver: receiverId },
        { sender: receiverId, receiver: req.userId }
      ]
    });

    if (existingRequest) {
      return res.status(400).json({ error: 'Friend request already exists' });
    }

    const friendRequest = new FriendRequest({
      sender: req.userId,
      receiver: receiverId
    });

    await friendRequest.save();

    res.json({ message: 'Friend request sent successfully' });
  } catch (error) {
    console.error('Friend request error:', error);
    res.status(500).json({ error: 'Failed to send friend request' });
  }
});

router.get('/requests', authenticateToken, async (req, res) => {
  try {
    const requests = await FriendRequest.find({
      receiver: req.userId,
      status: 'pending'
    }).populate('sender', 'username email avatar');

    res.json({ requests });
  } catch (error) {
    console.error('Fetch requests error:', error);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

router.post('/accept/:requestId', authenticateToken, async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (request.receiver.toString() !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    request.status = 'accepted';
    await request.save();

    await User.findByIdAndUpdate(request.sender, {
      $addToSet: { friends: request.receiver }
    });

    await User.findByIdAndUpdate(request.receiver, {
      $addToSet: { friends: request.sender }
    });

    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    console.error('Accept request error:', error);
    res.status(500).json({ error: 'Failed to accept request' });
  }
});

router.get('/list', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate('friends', 'username email avatar coins battleWins');
    
    res.json({ friends: user.friends });
  } catch (error) {
    console.error('Friends list error:', error);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
});

router.get('/house/:friendId', authenticateToken, async (req, res) => {
  try {
    const { friendId } = req.params;
    
    const friend = await User.findById(friendId).select('username avatar houseType houseItems coins battleWins');
    if (!friend) {
      return res.status(404).json({ error: 'Friend not found' });
    }

    res.json({ house: friend });
  } catch (error) {
    console.error('Friend house error:', error);
    res.status(500).json({ error: 'Failed to fetch friend house' });
  }
});

module.exports = router;