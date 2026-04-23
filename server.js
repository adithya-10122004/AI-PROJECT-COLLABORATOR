import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Determine URI depending on whether it's local or cluster.
// For now we will structure it so the 69e9eb8845f2a78f0e74fede can be the database name if connecting to localhost
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/69e9eb8845f2a78f0e74fede';

mongoose.connect(mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

// Schemas & Models
const UserSchema = new mongoose.Schema({
  username: String,
  role: { type: String, default: 'admin' }
});
const User = mongoose.model('User', UserSchema);

const ProjectSchema = new mongoose.Schema({
  title: String,
  deadline: String,
  status: { type: String, default: 'In Progress' }
});
const Project = mongoose.model('Project', ProjectSchema);

const TaskSchema = new mongoose.Schema({
  projectId: String, // String representation of ObjectId or custom id
  text: String,
  completed: { type: Boolean, default: false }
});
const Task = mongoose.model('Task', TaskSchema);

const TeamSchema = new mongoose.Schema({
  name: String,
  status: String
});
const Team = mongoose.model('Team', TeamSchema);

// Auth Route
app.post('/api/auth/login', async (req, res) => {
  const { username } = req.body;
  
  let user = await User.findOne({ username });
  if (!user) {
    user = new User({ username });
    await user.save();
  }

  const token = jwt.sign(
    { id: user._id, user: username, role: user.role }, 
    process.env.JWT_SECRET || 'fallback-secret', 
    { expiresIn: '24h' }
  );
  
  res.json({ token, username });
});

// Seed Initial Data if Empty
async function seedData() {
  const pCount = await Project.countDocuments();
  if (pCount === 0) {
    const p1 = new Project({ title: 'AI Recommendation Engine', deadline: '2026-05-10' });
    const p2 = new Project({ title: 'Dashboard Redesign', deadline: '2026-04-30' });
    await Promise.all([p1.save(), p2.save()]);

    const t1 = new Task({ projectId: p1._id.toString(), text: 'Setup API structure', completed: true });
    const t2 = new Task({ projectId: p1._id.toString(), text: 'Train new LLM wrapper', completed: false });
    const t3 = new Task({ projectId: p2._id.toString(), text: 'Design tokens', completed: true });
    await Promise.all([t1.save(), t2.save(), t3.save()]);

    const m1 = new Team({ name: 'Sarah (AI Bot)', status: 'ai' });
    const m2 = new Team({ name: 'Alex Johnson', status: 'online' });
    await Promise.all([m1.save(), m2.save()]);
  }
}
seedData();

// App Routes
app.get('/api/data', async (req, res) => {
  try {
    const projects = await Project.find();
    const tasks = await Task.find();
    const team = await Team.find();
    res.json({ projects, tasks, team });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Task
app.patch('/api/tasks/:id', async (req, res) => {
  await Task.findByIdAndUpdate(req.params.id, { completed: req.body.completed });
  res.json({ success: true });
});

// Add Task
app.post('/api/tasks', async (req, res) => {
  const task = new Task(req.body);
  await task.save();
  res.json(task);
});

// Add Project
app.post('/api/projects', async (req, res) => {
  const project = new Project(req.body);
  await project.save();
  res.json(project);
});

// Add Team Member
app.post('/api/team', async (req, res) => {
  const member = new Team(req.body);
  await member.save();
  res.json(member);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
