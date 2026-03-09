const router = require('express').Router();
const room = require('../controllers/roomController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', room.getRooms);
router.post('/', room.createRoom);
router.delete('/:id', room.deleteRoom);
router.get('/users', room.getUsers);

module.exports = router;
