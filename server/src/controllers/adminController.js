const crypto = require('crypto');
const db = require('../db');

exports.getUsers = (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, avatar, role, created_at FROM users ORDER BY created_at'
  ).all();
  res.json({ users });
};

exports.deleteUser = (req, res) => {
  const { id } = req.params;
  if (parseInt(id) === req.userId)
    return res.status(400).json({ error: '자신의 계정은 삭제할 수 없습니다' });
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
};

exports.setRole = (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!['user', 'admin'].includes(role))
    return res.status(400).json({ error: '유효하지 않은 역할입니다' });
  db.prepare('UPDATE users SET role=? WHERE id=?').run(role, id);
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id=?').get(id);
  res.json({ user });
};

exports.createInvite = (req, res) => {
  const token = crypto.randomBytes(16).toString('hex');
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7일
  db.prepare(
    "INSERT INTO invites (token, created_by, expires_at) VALUES (?, ?, ?)"
  ).run(token, req.userId, expires);
  const inviteUrl = `${process.env.CLIENT_URL}/register?invite=${token}`;
  res.json({ token, inviteUrl, expiresAt: expires });
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, email, username, phone, role, birth_date, birth_hour, mbti, password } = req.body;

  // Check uniqueness (exclude self)
  if (email) {
    const existing = db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(email, id);
    if (existing) return res.status(400).json({ error: '이미 사용 중인 이메일입니다' });
  }
  if (username) {
    const existing = db.prepare('SELECT id FROM users WHERE username=? AND id!=?').get(username, id);
    if (existing) return res.status(400).json({ error: '이미 사용 중인 아이디입니다' });
  }
  if (phone) {
    const existing = db.prepare('SELECT id FROM users WHERE phone=? AND id!=?').get(phone, id);
    if (existing) return res.status(400).json({ error: '이미 사용 중인 전화번호입니다' });
  }

  let hashedPassword = null;
  if (password) {
    const bcrypt = require('bcryptjs');
    hashedPassword = await bcrypt.hash(password, 10);
  }

  const current = db.prepare('SELECT * FROM users WHERE id=?').get(id);
  if (!current) return res.status(404).json({ error: '사용자를 찾을 수 없습니다' });

  db.prepare(`
    UPDATE users SET
      name=?, email=?, username=?, phone=?, role=?,
      birth_date=?, birth_hour=?, mbti=?
      ${hashedPassword ? ', password=?' : ''}
    WHERE id=?
  `).run(
    name ?? current.name,
    email ?? current.email,
    username ?? current.username,
    phone ?? current.phone,
    role ?? current.role,
    birth_date !== undefined ? birth_date : current.birth_date,
    birth_hour !== undefined ? birth_hour : current.birth_hour,
    mbti !== undefined ? mbti : current.mbti,
    ...(hashedPassword ? [hashedPassword] : []),
    id
  );

  const user = db.prepare(
    'SELECT id, name, email, username, phone, role, avatar, uid, birth_date, birth_hour, mbti, created_at FROM users WHERE id=?'
  ).get(id);
  res.json({ user });
};

exports.getInvites = (req, res) => {
  const invites = db.prepare(`
    SELECT i.*, u.name as creator_name, uu.name as used_by_name
    FROM invites i
    JOIN users u ON u.id = i.created_by
    LEFT JOIN users uu ON uu.id = i.used_by
    ORDER BY i.created_at DESC
    LIMIT 20
  `).all();
  res.json({ invites });
};
