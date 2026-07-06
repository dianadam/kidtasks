import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import mongoose from 'mongoose';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://dianmuhammadadam87_db_user:adam8790.123@cluster0.kheemcm.mongodb.net/Tracker";
// Handle the specific case of an empty password to avoid MongoInvalidArgumentError
const fixedUri = MONGODB_URI.replace(':@', '@');

const maskedUri = fixedUri.replace(/:([^@]+)@/, ':****@');
console.log(`Connecting to MongoDB using URI: ${maskedUri}`);

mongoose.connect(fixedUri)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Define Schema
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true, enum: ['Homework', 'Chore', 'Reminder', 'PR', 'Tugas Rumah', 'Pengingat', 'Shalat'] },
  priority: { type: String, required: true, enum: ['Rendah', 'Sedang', 'Tinggi'], default: 'Sedang' },
  completed: { type: Boolean, default: false },
  createdAt: { type: Number, default: () => Date.now() },
  assignee: { type: String, default: 'Semua' },
  parentId: { type: String } // Associated Parent User ID
});

// We need to map `_id` to `id` for frontend compatibility.
taskSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
  }
});

const TaskModel = mongoose.model('Task', taskSchema);

const shalatLogSchema = new mongoose.Schema({
  child: { type: String, required: true },
  date: { type: String, required: true },
  prayer: { type: String, required: true },
  completed: { type: Boolean, default: false },
});

shalatLogSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
  }
});

const ShalatLogModel = mongoose.model('ShalatLog', shalatLogSchema);

const childConfigSchema = new mongoose.Schema({
  name: { type: String, required: true },
  religion: { type: String, default: 'Islam' },
  routines: [{ type: String }],
  parentId: { type: String } // Associated Parent User ID
});

childConfigSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
  }
});

const ChildConfigModel = mongoose.model('ChildConfig', childConfigSchema);

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['Admin', 'Orang Tua', 'Anak'] },
  childId: { type: String }, // Only for 'Anak'
  parentId: { type: String } // Only for 'Anak' - associated Parent User ID
});

userSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.password; // Don't expose password
  }
});

const UserModel = mongoose.model('User', userSchema);

// Parents Feedback/Suggestions Schema
const feedbackSchema = new mongoose.Schema({
  parentId: { type: String, required: true },
  childName: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['prestasi', 'opini'], default: 'opini' },
  createdAt: { type: Number, default: () => Date.now() }
});

feedbackSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret: any) {
    ret.id = ret._id;
    delete ret._id;
  }
});

const FeedbackModel = mongoose.model('Feedback', feedbackSchema);

// SystemState schema to track database initialization state and guarantee one-time execution of seeds
const systemStateSchema = new mongoose.Schema({
  seeded: { type: Boolean, default: false }
});

const SystemStateModel = mongoose.model('SystemState', systemStateSchema);

// Initialize default admin and seed rich sample database if empty
mongoose.connection.once('open', async () => {
  try {
    const adminExists = await UserModel.findOne({ username: 'admin' });
    if (!adminExists) {
      await UserModel.create({
        username: 'admin',
        password: 'admin123',
        role: 'Admin'
      });
      console.log('Default admin created');
    }

    let state = await SystemStateModel.findOne();
    if (!state) {
      const userCount = await UserModel.countDocuments();
      // If there are already other users in the DB besides the admin, consider it already seeded/configured
      const hasOtherUsers = userCount > 1;
      state = await SystemStateModel.create({ seeded: hasOtherUsers });
    }

    // Run seeding strictly only once
    if (!state.seeded) {
      console.log('Seeding rich database sample data...');

      // 1. Seed Parent Users
      const parentBudi = await UserModel.create({
        username: 'budi',
        password: 'budi123',
        role: 'Orang Tua'
      });

      const parentSiti = await UserModel.create({
        username: 'siti',
        password: 'siti123',
        role: 'Orang Tua'
      });

      console.log('Sample parents created');

      // 2. Seed Children Configurations (ChildConfigModel)
      // Linked to parent Budi
      const configKenzi = await ChildConfigModel.create({
        name: 'Kenzi',
        religion: 'Islam',
        routines: ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'],
        parentId: parentBudi._id.toString()
      });

      const configHiro = await ChildConfigModel.create({
        name: 'Hiro',
        religion: 'Islam',
        routines: ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'],
        parentId: parentBudi._id.toString()
      });

      // Linked to parent Siti
      const configJiddaan = await ChildConfigModel.create({
        name: 'Jiddaan',
        religion: 'Islam',
        routines: ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'],
        parentId: parentSiti._id.toString()
      });

      console.log('Sample child configurations created');

      // 3. Seed Children User Logins
      await UserModel.create([
        {
          username: 'kenzi',
          password: 'kenzi123',
          role: 'Anak',
          childId: configKenzi._id.toString(),
          parentId: parentBudi._id.toString()
        },
        {
          username: 'hiro',
          password: 'hiro123',
          role: 'Anak',
          childId: configHiro._id.toString(),
          parentId: parentBudi._id.toString()
        },
        {
          username: 'jiddaan',
          password: 'jiddaan123',
          role: 'Anak',
          childId: configJiddaan._id.toString(),
          parentId: parentSiti._id.toString()
        }
      ]);

      console.log('Sample children login accounts created');

      // 4. Seed Tasks
      await TaskModel.create([
        {
          title: 'Mengerjakan PR Matematika Halaman 12',
          category: 'PR',
          priority: 'Tinggi',
          completed: false,
          assignee: 'Kenzi',
          parentId: parentBudi._id.toString()
        },
        {
          title: 'Merapikan Tempat Tidur Setelah Bangun',
          category: 'Tugas Rumah',
          priority: 'Sedang',
          completed: true,
          assignee: 'Hiro',
          parentId: parentBudi._id.toString()
        },
        {
          title: 'Menghafal Juz Amma Surat An-Naba',
          category: 'Pengingat',
          priority: 'Tinggi',
          completed: false,
          assignee: 'Kenzi',
          parentId: parentBudi._id.toString()
        },
        {
          title: 'Membantu Ibu Mencuci Piring',
          category: 'Tugas Rumah',
          priority: 'Rendah',
          completed: false,
          assignee: 'Jiddaan',
          parentId: parentSiti._id.toString()
        },
        {
          title: 'Membaca Buku Cerita 15 Menit',
          category: 'Pengingat',
          priority: 'Sedang',
          completed: false,
          assignee: 'Semua',
          parentId: parentBudi._id.toString()
        }
      ]);

      console.log('Sample tasks created');

      // 5. Seed Feedbacks
      await FeedbackModel.create([
        {
          parentId: parentBudi._id.toString(),
          childName: 'Kenzi',
          content: 'Hebat sekali hari ini shalat Subuh tepat waktu di masjid! Teruskan prestasimu ya Kenzi!',
          type: 'prestasi',
          createdAt: Date.now() - 3600000 * 2 // 2 hours ago
        },
        {
          parentId: parentBudi._id.toString(),
          childName: 'Kenzi',
          content: 'Tolong batasi bermain game dan luangkan waktu untuk membaca minimal 15 menit setelah makan malam.',
          type: 'opini',
          createdAt: Date.now() - 3600000 * 5 // 5 hours ago
        },
        {
          parentId: parentSiti._id.toString(),
          childName: 'Jiddaan',
          content: 'Terima kasih Jiddaan sudah rajin membantu Ibu membersihkan rumah dan mencuci piring hari ini!',
          type: 'prestasi',
          createdAt: Date.now() - 3600000 * 1 // 1 hour ago
        }
      ]);

      console.log('Sample feedbacks created');

      // 6. Seed Shalat Logs
      const todayStr = new Date().toISOString().split('T')[0];
      
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      const twoDaysAgoStr = twoDaysAgo.toISOString().split('T')[0];

      await ShalatLogModel.create([
        // Kenzi's Shalat logs
        { child: 'Kenzi', date: todayStr, prayer: 'Subuh', completed: true },
        { child: 'Kenzi', date: todayStr, prayer: 'Dzuhur', completed: true },
        { child: 'Kenzi', date: todayStr, prayer: 'Ashar', completed: false },
        { child: 'Kenzi', date: todayStr, prayer: 'Maghrib', completed: true },
        { child: 'Kenzi', date: yesterdayStr, prayer: 'Subuh', completed: true },
        { child: 'Kenzi', date: yesterdayStr, prayer: 'Dzuhur', completed: true },
        { child: 'Kenzi', date: yesterdayStr, prayer: 'Ashar', completed: true },
        { child: 'Kenzi', date: yesterdayStr, prayer: 'Maghrib', completed: true },
        { child: 'Kenzi', date: yesterdayStr, prayer: 'Isya', completed: true },
        { child: 'Kenzi', date: twoDaysAgoStr, prayer: 'Subuh', completed: true },
        { child: 'Kenzi', date: twoDaysAgoStr, prayer: 'Dzuhur', completed: true },
        { child: 'Kenzi', date: twoDaysAgoStr, prayer: 'Ashar', completed: true },
        { child: 'Kenzi', date: twoDaysAgoStr, prayer: 'Maghrib', completed: true },
        { child: 'Kenzi', date: twoDaysAgoStr, prayer: 'Isya', completed: false },

        // Hiro's Shalat logs
        { child: 'Hiro', date: todayStr, prayer: 'Subuh', completed: true },
        { child: 'Hiro', date: todayStr, prayer: 'Dzuhur', completed: false },
        { child: 'Hiro', date: todayStr, prayer: 'Ashar', completed: true },
        { child: 'Hiro', date: yesterdayStr, prayer: 'Subuh', completed: true },
        { child: 'Hiro', date: yesterdayStr, prayer: 'Dzuhur', completed: true },
        { child: 'Hiro', date: yesterdayStr, prayer: 'Ashar', completed: true },
        { child: 'Hiro', date: yesterdayStr, prayer: 'Maghrib', completed: true },
        { child: 'Hiro', date: yesterdayStr, prayer: 'Isya', completed: true },

        // Jiddaan's Shalat logs
        { child: 'Jiddaan', date: todayStr, prayer: 'Subuh', completed: true },
        { child: 'Jiddaan', date: todayStr, prayer: 'Dzuhur', completed: true },
        { child: 'Jiddaan', date: todayStr, prayer: 'Ashar', completed: true },
        { child: 'Jiddaan', date: todayStr, prayer: 'Maghrib', completed: true },
        { child: 'Jiddaan', date: todayStr, prayer: 'Isya', completed: true },
        { child: 'Jiddaan', date: yesterdayStr, prayer: 'Subuh', completed: true },
        { child: 'Jiddaan', date: yesterdayStr, prayer: 'Dzuhur', completed: true },
        { child: 'Jiddaan', date: yesterdayStr, prayer: 'Ashar', completed: true },
        { child: 'Jiddaan', date: yesterdayStr, prayer: 'Maghrib', completed: true },
        { child: 'Jiddaan', date: yesterdayStr, prayer: 'Isya', completed: true }
      ]);

      console.log('Sample shalat logs created successfully');
      state.seeded = true;
      await state.save();
      console.log('Seeding process finished!');
    }
  } catch (err) {
    console.error('Error during database seeding:', err);
  }
});

// API Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await UserModel.findOne({ username, password });
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const { parentId, role } = req.query;
    const query: any = { role: { $ne: 'Admin' } };
    if (parentId) {
      query.parentId = parentId;
    }
    if (role) {
      query.role = role;
    }
    const users = await UserModel.find(query);
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { username } = req.body;
    
    // Check if the username already exists
    const existingUser = await UserModel.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: `Username "${username}" sudah digunakan. Silakan pilih username lain.` });
    }

    // Parent security check: can only create user of role 'Anak' for their own children configurations
    if (req.body.role === 'Anak' && req.body.parentId && req.body.childId) {
      const associatedChild = await ChildConfigModel.findOne({ 
        _id: req.body.childId, 
        parentId: req.body.parentId 
      });
      if (!associatedChild) {
        return res.status(403).json({ error: 'Unauthorized: Orang tua hanya bisa membuat user login untuk anaknya yang terasosiasi.' });
      }
    }
    const user = new UserModel(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create user' });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    await UserModel.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete user' });
  }
});

app.get('/api/children', async (req, res) => {
  try {
    const { parentId, childId, name } = req.query;
    const query: any = {};
    if (parentId) query.parentId = parentId;
    if (childId) query._id = childId;
    if (name) query.name = name;
    
    const children = await ChildConfigModel.find(query);
    res.json(children);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch children' });
  }
});

app.post('/api/children', async (req, res) => {
  try {
    const child = new ChildConfigModel(req.body);
    await child.save();
    res.status(201).json(child);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create child' });
  }
});

// Feedback API routes
app.get('/api/feedbacks', async (req, res) => {
  try {
    const { parentId, childName } = req.query;
    const query: any = {};
    if (parentId) query.parentId = parentId;
    if (childName) query.childName = childName;
    
    const feedbacks = await FeedbackModel.find(query).sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch feedbacks' });
  }
});

app.post('/api/feedbacks', async (req, res) => {
  try {
    const feedback = new FeedbackModel(req.body);
    await feedback.save();
    res.status(201).json(feedback);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create feedback' });
  }
});

app.delete('/api/feedbacks/:id', async (req, res) => {
  try {
    await FeedbackModel.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete feedback' });
  }
});

app.put('/api/children/:id', async (req, res) => {
  try {
    const oldChild = await ChildConfigModel.findById(req.params.id);
    const child = await ChildConfigModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    if (oldChild && child && oldChild.name !== child.name) {
      await TaskModel.updateMany({ assignee: oldChild.name }, { assignee: child.name });
      await ShalatLogModel.updateMany({ child: oldChild.name }, { child: child.name });
    }
    
    res.json(child);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update child' });
  }
});

app.delete('/api/children/:id', async (req, res) => {
  try {
    const childId = req.params.id;
    await ChildConfigModel.findByIdAndDelete(childId);
    // Delete any login user associated with this child
    await UserModel.deleteMany({ childId });
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete child' });
  }
});

app.get('/api/shalat-logs', async (req, res) => {
  try {
    const { date, child } = req.query;
    const query: any = {};
    if (date) query.date = date;
    if (child) query.child = child;
    const logs = await ShalatLogModel.find(query);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch shalat logs' });
  }
});

app.post('/api/shalat-logs', async (req, res) => {
  try {
    const log = new ShalatLogModel({
      child: req.body.child,
      date: req.body.date,
      prayer: req.body.prayer,
      completed: req.body.completed || false,
    });
    await log.save();
    res.status(201).json(log);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Failed to create shalat log' });
  }
});

app.put('/api/shalat-logs/:id', async (req, res) => {
  try {
    const log = await ShalatLogModel.findByIdAndUpdate(
      req.params.id,
      { $set: { completed: req.body.completed } },
      { new: true }
    );
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }
    res.json(log);
  } catch (error) {
    res.status(400).json({ error: 'Failed to update shalat log' });
  }
});

app.get('/api/tasks', async (req, res) => {
  try {
    const { userId, role, parentId, childId } = req.query;
    
    if (!role) {
      return res.json([]);
    }
    
    if (role === 'Admin') {
      const tasks = await TaskModel.find().sort({ createdAt: -1 });
      return res.json(tasks);
    }
    
    if (role === 'Orang Tua') {
      const children = await ChildConfigModel.find({ parentId: userId as string });
      const childNames = children.map(c => c.name);
      
      const tasks = await TaskModel.find({
        $or: [
          { parentId: userId as string },
          { assignee: { $in: childNames } }
        ]
      }).sort({ createdAt: -1 });
      return res.json(tasks);
    }
    
    if (role === 'Anak') {
      if (!childId) return res.json([]);
      const childConf = await ChildConfigModel.findById(childId as string);
      if (!childConf) {
        return res.json([]);
      }
      
      const tasks = await TaskModel.find({
        $or: [
          { assignee: childConf.name },
          { assignee: 'Semua', parentId: childConf.parentId }
        ]
      }).sort({ createdAt: -1 });
      return res.json(tasks);
    }
    
    res.json([]);
  } catch (error) {
    console.error('Failed to fetch tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/api/tasks', async (req, res) => {
  try {
    const task = new TaskModel({
      title: req.body.title,
      category: req.body.category,
      priority: req.body.priority || 'Sedang',
      completed: req.body.completed || false,
      assignee: req.body.assignee || 'Semua',
      parentId: req.body.parentId
    });
    await task.save();
    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Failed to create task' });
  }
});

app.post('/api/generate-soal', async (req, res) => {
  try {
    const { level, assignee, parentId } = req.body;
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `Buat 3 soal atau tugas sederhana untuk anak tingkat ${level} (Sekolah Dasar / Menengah Pertama / Menengah Atas). Format output HANYA JSON array of strings. Contoh: ["Soal 1", "Soal 2", "Soal 3"]. Gunakan bahasa Indonesia. HANYA OUTPUT ARRAY JSON TANPA MARKDOWN.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });
    
    const text = response.text || '[]';
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const questions = JSON.parse(cleanText);
    
    const tasks = await Promise.all(questions.map(async (q: string) => {
      const task = new TaskModel({
        title: q,
        category: 'PR',
        priority: 'Sedang',
        completed: false,
        assignee: assignee || 'Semua',
        parentId: parentId
      });
      return await task.save();
    }));
    
    res.json(tasks);
  } catch (error) {
    console.error('Failed to generate soal:', error);
    res.status(500).json({ error: 'Gagal membuat soal' });
  }
});

app.put('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { completed, userId, role, childId } = req.body;
    
    const task = await TaskModel.findById(id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Authorization Check
    let isAuthorized = false;
    if (role === 'Admin') {
      isAuthorized = true;
    } else if (role === 'Orang Tua') {
      if (task.parentId === userId) {
        isAuthorized = true;
      } else {
        const childConf = await ChildConfigModel.findOne({ name: task.assignee, parentId: userId as string });
        if (childConf || task.assignee === 'Semua') {
          isAuthorized = true;
        }
      }
    } else if (role === 'Anak') {
      if (childId) {
        const childConf = await ChildConfigModel.findById(childId);
        if (childConf) {
          if (task.assignee === childConf.name) {
            isAuthorized = true;
          } else if (task.assignee === 'Semua' && task.parentId === childConf.parentId) {
            isAuthorized = true;
          }
        }
      }
    }
    
    if (!isAuthorized) {
      return res.status(403).json({ error: 'Akses ditolak. Anda tidak berwenang memperbarui tugas ini.' });
    }
    
    task.completed = completed;
    await task.save();
    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Failed to update task' });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role } = req.query;
    
    const task = await TaskModel.findById(id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Authorization Check: Only Admin or Parent of the child can delete
    let isAuthorized = false;
    if (role === 'Admin') {
      isAuthorized = true;
    } else if (role === 'Orang Tua') {
      if (task.parentId === (userId as string)) {
        isAuthorized = true;
      } else {
        const childConf = await ChildConfigModel.findOne({ name: task.assignee, parentId: userId as string });
        if (childConf || task.assignee === 'Semua') {
          isAuthorized = true;
        }
      }
    }
    
    if (!isAuthorized) {
      return res.status(403).json({ error: 'Akses ditolak. Anda tidak berwenang menghapus tugas ini.' });
    }
    
    await TaskModel.findByIdAndDelete(id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: 'Failed to delete task' });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
