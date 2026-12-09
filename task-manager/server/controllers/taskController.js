const mongoose = require('mongoose');
const Task = require('../models/Task');

const ALLOWED = ['title', 'description', 'status', 'priority', 'deadline'];
const pick = (body) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// All queries are scoped to the logged-in user (req.user._id),
// so one user can never read or change another user's tasks.

// POST /api/tasks
exports.createTask = async (req, res, next) => {
  try {
    const task = await Task.create({ ...pick(req.body), user: req.user._id });
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const SORT_FIELDS = ['deadline', 'priority', 'createdAt', 'title'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/tasks
// Query params (all optional):
//   status=todo|in-progress|done     priority=low|medium|high
//   search=text  (matches title or description, case-insensitive)
//   sortBy=deadline|priority|createdAt|title   order=asc|desc
exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, search, sortBy = 'deadline', order } = req.query;

    if (status && !STATUSES.includes(status))
      return res.status(400).json({ message: 'Invalid status filter' });
    if (priority && !PRIORITIES.includes(priority))
      return res.status(400).json({ message: 'Invalid priority filter' });
    if (!SORT_FIELDS.includes(sortBy))
      return res.status(400).json({ message: 'Invalid sort field' });
    if (order && !['asc', 'desc'].includes(order))
      return res.status(400).json({ message: 'Invalid sort order' });

    // Always scoped to the logged-in user.
    const match = { user: req.user._id };
    if (status) match.status = status;
    if (priority) match.priority = priority;
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
      match.$or = [{ title: rx }, { description: rx }];
    }

    // Sensible default direction per field.
    const dir = (order || (sortBy === 'priority' || sortBy === 'createdAt' ? 'desc' : 'asc')) === 'asc' ? 1 : -1;

    // Priority is text, so rank it (low < medium < high) to sort properly.
    // Tasks without a deadline always go last, whichever direction is chosen.
    const sortStage = {
      deadline: { noDeadline: 1, deadline: dir, createdAt: -1 },
      priority: { priorityRank: dir, createdAt: -1 },
      createdAt: { createdAt: dir },
      title: { titleLower: dir },
    }[sortBy];

    const tasks = await Task.aggregate([
      { $match: match },
      {
        $addFields: {
          priorityRank: { $indexOfArray: [PRIORITIES, '$priority'] },
          noDeadline: { $cond: [{ $eq: [{ $ifNull: ['$deadline', null] }, null] }, 1, 0] },
          titleLower: { $toLower: '$title' },
        },
      },
      { $sort: { ...sortStage, _id: 1 } },
      { $project: { priorityRank: 0, noDeadline: 0, titleLower: 0 } },
    ]);

    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/stats  ->  { total, todo, 'in-progress', done }
exports.getStats = async (req, res, next) => {
  try {
    const rows = await Task.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const stats = { total: 0, todo: 0, 'in-progress': 0, done: 0 };
    rows.forEach((r) => {
      stats[r._id] = r.count;
      stats.total += r.count;
    });
    res.json(stats);
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/:id
exports.getTask = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    next(err);
  }
};

// PUT /api/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};
