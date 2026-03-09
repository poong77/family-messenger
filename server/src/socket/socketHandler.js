const jwt = require('jsonwebtoken');
const db = require('../db');

const setupSocket = (io) => {
  // 소켓 연결 시 JWT 인증
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('인증 토큰이 없습니다'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('유효하지 않은 토큰입니다'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ 연결: userId=${socket.userId}`);

    // 채팅방 입장 → 이전 메시지 전송
    socket.on('join_room', ({ roomId }) => {
      // 권한 확인
      const member = db.prepare(
        'SELECT 1 FROM room_members WHERE user_id = ? AND room_id = ?'
      ).get(socket.userId, roomId);
      if (!member) return;

      socket.join(`room_${roomId}`);

      const messages = db.prepare(`
        SELECT m.*, u.name as sender_name, u.avatar as sender_avatar
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        WHERE m.room_id = ?
        ORDER BY m.created_at DESC
        LIMIT 100
      `).all(roomId).reverse();

      socket.emit('room_history', messages);
    });

    // 메시지 전송
    socket.on('send_message', ({ roomId, content, type = 'TEXT', fileUrl, fileName, fileSize }) => {
      const member = db.prepare(
        'SELECT 1 FROM room_members WHERE user_id = ? AND room_id = ?'
      ).get(socket.userId, roomId);
      if (!member) return;

      const result = db.prepare(`
        INSERT INTO messages (content, type, file_url, file_name, file_size, sender_id, room_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(content, type, fileUrl || null, fileName || null, fileSize || null, socket.userId, roomId);

      const message = db.prepare(`
        SELECT m.*, u.name as sender_name, u.avatar as sender_avatar
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        WHERE m.id = ?
      `).get(result.lastInsertRowid);

      io.to(`room_${roomId}`).emit('new_message', message);
    });

    // 입력 중 표시
    socket.on('typing', ({ roomId, isTyping }) => {
      const user = db.prepare('SELECT name FROM users WHERE id = ?').get(socket.userId);
      socket.to(`room_${roomId}`).emit('user_typing', {
        userId: socket.userId,
        userName: user?.name,
        isTyping,
      });
    });

    // 이모지 반응 토글
    socket.on('toggle_reaction', ({ messageId, emoji }) => {
      // 메시지가 속한 방 확인 & 권한 체크
      const msg = db.prepare('SELECT room_id FROM messages WHERE id = ?').get(messageId);
      if (!msg) return;
      const member = db.prepare(
        'SELECT 1 FROM room_members WHERE user_id = ? AND room_id = ?'
      ).get(socket.userId, msg.room_id);
      if (!member) return;

      // 이미 있으면 삭제, 없으면 추가 (토글)
      const existing = db.prepare(
        'SELECT id FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?'
      ).get(messageId, socket.userId, emoji);

      if (existing) {
        db.prepare('DELETE FROM reactions WHERE id = ?').run(existing.id);
      } else {
        db.prepare(
          'INSERT OR IGNORE INTO reactions (message_id, user_id, emoji) VALUES (?, ?, ?)'
        ).run(messageId, socket.userId, emoji);
      }

      // 해당 메시지의 전체 반응 조회해서 브로드캐스트
      const reactions = db.prepare(`
        SELECT emoji, COUNT(*) as count, GROUP_CONCAT(u.name) as users
        FROM reactions r
        JOIN users u ON u.id = r.user_id
        WHERE r.message_id = ?
        GROUP BY emoji
      `).all(messageId);

      io.to(`room_${msg.room_id}`).emit('reaction_update', { messageId, reactions });
    });

    socket.on('disconnect', () => {
      console.log(`❌ 연결 해제: userId=${socket.userId}`);
    });
  });
};

module.exports = setupSocket;
