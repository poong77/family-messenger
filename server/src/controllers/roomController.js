const db = require('../db');

exports.getRooms = (req, res) => {
  const rooms = db.prepare(`
    SELECT r.*,
      (SELECT m.content FROM messages m WHERE m.room_id = r.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
      (SELECT m.type FROM messages m WHERE m.room_id = r.id ORDER BY m.created_at DESC LIMIT 1) as last_message_type,
      (SELECT m.created_at FROM messages m WHERE m.room_id = r.id ORDER BY m.created_at DESC LIMIT 1) as last_message_at
    FROM rooms r
    INNER JOIN room_members rm ON rm.room_id = r.id
    WHERE rm.user_id = ?
    ORDER BY last_message_at DESC NULLS LAST
  `).all(req.userId);
  res.json({ rooms });
};

exports.createRoom = (req, res) => {
  const { name, memberIds = [] } = req.body;
  if (!name) return res.status(400).json({ error: '채팅방 이름을 입력해주세요' });

  const isGroup = memberIds.length > 1 ? 1 : 0;
  const result = db.prepare(
    'INSERT INTO rooms (name, is_group, created_by) VALUES (?, ?, ?)'
  ).run(name, isGroup, req.userId);
  const roomId = result.lastInsertRowid;

  const allMembers = [...new Set([req.userId, ...memberIds])];
  const insert = db.prepare('INSERT OR IGNORE INTO room_members (user_id, room_id) VALUES (?, ?)');
  allMembers.forEach(uid => insert.run(uid, roomId));

  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(roomId);
  res.status(201).json({ room });
};

exports.deleteRoom = (req, res) => {
  const { id } = req.params;
  const member = db.prepare(
    'SELECT 1 FROM room_members WHERE user_id=? AND room_id=?'
  ).get(req.userId, id);
  if (!member) return res.status(403).json({ error: '권한이 없습니다' });

  // 메시지, 멤버, 방 삭제
  db.prepare('DELETE FROM reactions WHERE message_id IN (SELECT id FROM messages WHERE room_id=?)').run(id);
  db.prepare('DELETE FROM messages WHERE room_id=?').run(id);
  db.prepare('DELETE FROM room_members WHERE room_id=?').run(id);
  db.prepare('DELETE FROM rooms WHERE id=?').run(id);
  res.json({ ok: true });
};

exports.getUsers = (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, avatar FROM users WHERE id != ?'
  ).all(req.userId);
  res.json({ users });
};
