const router = require('express').Router();
const saju = require('../controllers/sajuController');
const auth = require('../middleware/authMiddleware');

router.get('/room', auth, saju.getRoomInfo);
router.post('/trigger', auth, saju.triggerAnalysis);

module.exports = router;
