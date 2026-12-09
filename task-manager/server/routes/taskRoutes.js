const express = require('express');
const {
  createTask,
  getTasks,
  getStats,
  getTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');

const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // every task route requires a valid JWT

router.get('/stats', getStats); // must come before '/:id'
router.route('/').get(getTasks).post(createTask);
router.route('/:id').get(getTask).put(updateTask).delete(deleteTask);

module.exports = router;
