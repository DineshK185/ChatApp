// index.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" } // open for demo; lock this down in production
});

const PORT = process.env.PORT || 3000;
const rooms = {}; // in-memory storage: { roomId: [message, ...] }

// Socket.io connections
io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('join', ({ roomId, userId, userName }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.userId = userId;
    socket.userName = userName;
    console.log(`${userName} joined room ${roomId}`);

    // send history to the joining client
    socket.emit('history', rooms[roomId] || []);
  });

  socket.on('message', (data) => {
    if (!data || !data.roomId) return;
    const msg = {
      id: Date.now().toString() + Math.random().toString(36).slice(2,7),
      text: data.text,
      senderId: data.senderId,
      senderName: data.senderName,
      timestamp: Date.now()
    };
    rooms[data.roomId] = rooms[data.roomId] || [];
    rooms[data.roomId].push(msg);

    // broadcast to everyone in the room
    io.to(data.roomId).emit('message', msg);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// simple endpoints (health + optional fetch history)
app.get('/', (req, res) => res.send('Chat server running'));
app.get('/rooms/:roomId/messages', (req, res) => {
  res.json(rooms[req.params.roomId] || []);
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
