require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');
const errorHandler = require('./middleware/errorHandler');


const app = express();
const PORT = process.env.PORT || 3002;
app.use(express.json());


app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);
app.use('/users', userRoutes);


app.get('/', (req, res) => res.json({ message: 'Profile Task Manager API is running.' }));


app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));


app.use(errorHandler);
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

module.exports = app;

