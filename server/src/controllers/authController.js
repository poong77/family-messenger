const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const db = require('../db');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const makeToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' });

const makeUid = (id) => 'FM' + String(id).padStart(6, '0');

const safeUser = (user) => ({
  id: user.id,
  uid: user.uid,
  username: user.username,
  phone: user.phone,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
  settings: user.settings ? JSON.parse(user.settings) : {},
  birth_date: user.birth_date || null,
  birth_hour: user.birth_hour !== undefined ? user.birth_hour : null,
  mbti: user.mbti || null,
});

const joinFamilyRoom = (userId) => {
  let room = db.prepare("SELECT * FROM rooms WHERE name='가족 채팅방'").get();
  if (!room) {
    const r = db.prepare("INSERT INTO rooms (name, is_group, created_by) VALUES ('가족 채팅방', 1, ?)").run(userId);
    room = { id: r.lastInsertRowid };
  }
  const already = db.prepare('SELECT 1 FROM room_members WHERE user_id=? AND room_id=?').get(userId, room.id);
  if (!already) db.prepare('INSERT INTO room_members (user_id, room_id) VALUES (?, ?)').run(userId, room.id);
};

// 회원가입
exports.register = async (req, res) => {
  try {
    const { name, email, username, phone, password, inviteToken } = req.body;
    if (!name || !password)
      return res.status(400).json({ error: '이름과 비밀번호를 입력해주세요' });
    if (!email && !username && !phone)
      return res.status(400).json({ error: '이메일, 아이디, 전화번호 중 하나를 입력해주세요' });

    // 초대 코드 검증
    if (inviteToken) {
      const invite = db.prepare("SELECT * FROM invites WHERE token=? AND used=0 AND expires_at > datetime('now')").get(inviteToken);
      if (!invite) return res.status(400).json({ error: '유효하지 않거나 만료된 초대 코드입니다' });
    }

    // 중복 확인
    if (email) {
      const dup = db.prepare('SELECT id FROM users WHERE email=?').get(email);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 이메일입니다' });
    }
    if (username) {
      const dup = db.prepare('SELECT id FROM users WHERE username=?').get(username);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 아이디입니다' });
    }
    if (phone) {
      const dup = db.prepare('SELECT id FROM users WHERE phone=?').get(phone);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 전화번호입니다' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
    const role = userCount === 0 ? 'admin' : 'user';

    const result = db.prepare(
      'INSERT INTO users (name, email, username, phone, password, role) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name, email || null, username || null, phone || null, hashed, role);

    const uid = makeUid(result.lastInsertRowid);
    db.prepare('UPDATE users SET uid=? WHERE id=?').run(uid, result.lastInsertRowid);

    const user = db.prepare('SELECT * FROM users WHERE id=?').get(result.lastInsertRowid);

    if (inviteToken) {
      db.prepare('UPDATE invites SET used=1, used_by=? WHERE token=?').run(user.id, inviteToken);
    }
    joinFamilyRoom(user.id);

    res.status(201).json({ token: makeToken(user.id), user: safeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다' });
  }
};

// 로그인 (이메일 / 아이디 / 전화번호 / uid)
exports.login = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password)
      return res.status(400).json({ error: '아이디와 비밀번호를 입력해주세요' });

    const user = db.prepare(
      'SELECT * FROM users WHERE email=? OR username=? OR phone=? OR uid=?'
    ).get(identifier, identifier, identifier, identifier);

    if (!user) return res.status(401).json({ error: '아이디 또는 비밀번호가 틀렸습니다' });
    if (!user.password) return res.status(401).json({ error: '소셜 로그인 계정입니다. 구글로 로그인해주세요' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: '아이디 또는 비밀번호가 틀렸습니다' });

    res.json({ token: makeToken(user.id), user: safeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다' });
  }
};

// Google 로그인 (id_token credential 또는 access_token 방식)
exports.googleLogin = async (req, res) => {
  try {
    const { credential, accessToken, googleUserInfo } = req.body;
    if (!credential && !accessToken) return res.status(400).json({ error: 'Google 인증 정보가 없습니다' });

    let googleId, email, name, picture;

    if (credential && process.env.GOOGLE_CLIENT_ID) {
      // id_token 방식 (GoogleLogin 컴포넌트)
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      googleId = payload.sub;
      email = payload.email;
      name = payload.name;
      picture = payload.picture;
    } else if (googleUserInfo) {
      // access_token 방식 (useGoogleLogin 훅) - 클라이언트에서 userinfo를 가져와 전달
      googleId = googleUserInfo.sub;
      email = googleUserInfo.email;
      name = googleUserInfo.name;
      picture = googleUserInfo.picture;
    } else {
      return res.status(503).json({ error: 'Google 로그인 설정이 필요합니다' });
    }

    // 기존 구글 계정 확인
    let user = db.prepare('SELECT * FROM users WHERE google_id=?').get(googleId);

    // 이메일로 기존 계정 연동
    if (!user && email) {
      user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (user) {
        db.prepare('UPDATE users SET google_id=? WHERE id=?').run(googleId, user.id);
        user = db.prepare('SELECT * FROM users WHERE id=?').get(user.id);
      }
    }

    // 신규 생성
    if (!user) {
      const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
      const role = userCount === 0 ? 'admin' : 'user';
      const result = db.prepare(
        'INSERT INTO users (name, email, google_id, avatar, role) VALUES (?, ?, ?, ?, ?)'
      ).run(name, email || null, googleId, picture || null, role);
      const uid = makeUid(result.lastInsertRowid);
      db.prepare('UPDATE users SET uid=? WHERE id=?').run(uid, result.lastInsertRowid);
      user = db.prepare('SELECT * FROM users WHERE id=?').get(result.lastInsertRowid);
      joinFamilyRoom(user.id);
    }

    res.json({ token: makeToken(user.id), user: safeUser(user) });
  } catch (err) {
    console.error('Google login error:', err);
    res.status(401).json({ error: 'Google 인증에 실패했습니다' });
  }
};

exports.me = (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
  if (!user) return res.status(404).json({ error: '사용자를 찾을 수 없습니다' });
  res.json({ user: safeUser(user) });
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email, username, phone, password, avatar, settings, birth_date, birth_hour, mbti } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    if (!user) return res.status(404).json({ error: '사용자를 찾을 수 없습니다' });

    // 중복 체크
    if (email && email !== user.email) {
      const dup = db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(email, req.userId);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 이메일입니다' });
    }
    if (username && username !== user.username) {
      const dup = db.prepare('SELECT id FROM users WHERE username=? AND id!=?').get(username, req.userId);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 아이디입니다' });
    }
    if (phone && phone !== user.phone) {
      const dup = db.prepare('SELECT id FROM users WHERE phone=? AND id!=?').get(phone, req.userId);
      if (dup) return res.status(400).json({ error: '이미 사용 중인 전화번호입니다' });
    }

    let newPassword = user.password;
    if (password) newPassword = await bcrypt.hash(password, 10);

    db.prepare(`
      UPDATE users SET
        name=?, email=?, username=?, phone=?, password=?, avatar=?, settings=?,
        birth_date=?, birth_hour=?, mbti=?
      WHERE id=?
    `).run(
      name ?? user.name,
      email !== undefined ? email : user.email,
      username !== undefined ? username : user.username,
      phone !== undefined ? phone : user.phone,
      newPassword,
      avatar !== undefined ? avatar : user.avatar,
      settings !== undefined ? JSON.stringify(settings) : user.settings,
      birth_date !== undefined ? birth_date : user.birth_date,
      birth_hour !== undefined ? birth_hour : user.birth_hour,
      mbti !== undefined ? mbti : user.mbti,
      req.userId
    );

    const updated = db.prepare('SELECT * FROM users WHERE id=?').get(req.userId);
    res.json({ user: safeUser(updated) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '서버 오류가 발생했습니다' });
  }
};
