const express = require('express');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const shopItems = [
  { id: 'bed', name: 'Bed', price: 50, category: 'furniture' },
  { id: 'desk', name: 'Study Table', price: 40, category: 'furniture' },
  { id: 'gaming-pc', name: 'Gaming PC', price: 100, category: 'electronics' },
  { id: 'plant', name: 'Plant', price: 20, category: 'decoration' },
  { id: 'lamp', name: 'Lamp', price: 30, category: 'decoration' },
  { id: 'bookshelf', name: 'Bookshelf', price: 60, category: 'furniture' },
  { id: 'chair', name: 'Chair', price: 35, category: 'furniture' },
  { id: 'rug', name: 'Rug', price: 25, category: 'decoration' },
  { id: 'painting', name: 'Painting', price: 45, category: 'decoration' },
  { id: 'guitar', name: 'Guitar', price: 80, category: 'entertainment' }
];

router.get('/items', authenticateToken, (req, res) => {
  res.json({ items: shopItems });
});

router.post('/purchase', authenticateToken, async (req, res) => {
  try {
    const { itemId } = req.body;
    
    const item = shopItems.find(i => i.id === itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.coins < item.price) {
      return res.status(400).json({ error: 'Insufficient coins' });
    }

    const hasItem = user.houseItems.some(i => i.itemId === itemId);
    if (hasItem) {
      return res.status(400).json({ error: 'Item already purchased' });
    }

    user.coins -= item.price;
    user.houseItems.push({
      itemId: item.id,
      name: item.name,
      position: { x: 50, y: 50 }
    });
    await user.save();

    res.json({
      message: 'Item purchased successfully',
      item: { itemId: item.id, name: item.name },
      remainingCoins: user.coins
    });
  } catch (error) {
    console.error('Purchase error:', error);
    res.status(500).json({ error: 'Failed to purchase item' });
  }
});

router.post('/update-position', authenticateToken, async (req, res) => {
  try {
    const { itemId, x, y } = req.body;
    
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const item = user.houseItems.find(i => i.itemId === itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found in house' });
    }

    item.position = { x, y };
    await user.save();

    res.json({ message: 'Item position updated' });
  } catch (error) {
    console.error('Position update error:', error);
    res.status(500).json({ error: 'Failed to update position' });
  }
});

module.exports = router;