const Anthropic = require('@anthropic-ai/sdk');
const cron = require('node-cron');
const db = require('../db');

let ioInstance = null;
exports.setIo = (io) => { ioInstance = io; };

const getOrCreateSajuRoom = () => {
  let room = db.prepare("SELECT * FROM rooms WHERE name='가족 사주방'").get();
  if (!room) {
    const r = db.prepare("INSERT INTO rooms (name, is_group) VALUES ('가족 사주방', 1)").run();
    room = { id: r.lastInsertRowid };
  }
  // ensure all users are members
  const users = db.prepare('SELECT id FROM users').all();
  users.forEach(u => {
    db.prepare('INSERT OR IGNORE INTO room_members (user_id, room_id) VALUES (?, ?)').run(u.id, room.id);
  });
  return db.prepare("SELECT * FROM rooms WHERE name='가족 사주방'").get();
};

const postMessage = (roomId, content) => {
  const sender = db.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").get() || db.prepare("SELECT id FROM users LIMIT 1").get();
  if (!sender) return;
  const result = db.prepare(
    'INSERT INTO messages (content, type, sender_id, room_id) VALUES (?, ?, ?, ?)'
  ).run(content, 'TEXT', sender.id, roomId);
  const msg = db.prepare(`
    SELECT m.*, u.name as sender_name, u.avatar as sender_avatar
    FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?
  `).get(result.lastInsertRowid);
  if (ioInstance) ioInstance.to(`room_${roomId}`).emit('new_message', msg);
};

const runAnalysis = async () => {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('[사주] ANTHROPIC_API_KEY 미설정, 분석 건너뜀');
    return;
  }
  const members = db.prepare(
    'SELECT id, name, birth_date, birth_hour, mbti FROM users WHERE birth_date IS NOT NULL'
  ).all();
  if (members.length === 0) {
    console.log('[사주] 생년월일 입력한 가족이 없음');
    return;
  }
  const room = getOrCreateSajuRoom();
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  const memberDesc = members.map(m => {
    const hour = m.birth_hour >= 0 ? `${m.birth_hour}시생` : '시간 미상';
    const mbti = m.mbti ? ` / MBTI: ${m.mbti}` : '';
    return `- ${m.name}: ${m.birth_date} ${hour}${mbti}`;
  }).join('\n');

  const prompt = `당신은 한국 전통 사주팔자 전문가입니다. 아래 가족 구성원들의 생년월일시를 바탕으로 오늘의 가족 사주 분석을 해주세요.

오늘: ${today}

가족 구성원:
${memberDesc}

다음 형식으로 작성해주세요 (이모지 활용, 따뜻한 가족 톤):

🔮 **오늘의 가족 운세**
(전체적인 오늘 기운 2-3문장)

⚠️ **오늘 가족 간 조심할 점**
(구성원 쌍마다 한 줄씩: "○○ ↔ ○○: 한 줄 조언")

${members.some(m => m.mbti) ? `💡 **MBTI 기반 오늘의 조언**
(MBTI가 있는 구성원 간 상호작용 조언 한 줄씩)` : ''}

✨ **오늘의 가족 행운 키워드**
(색상, 숫자, 방향 등 짧게)`;

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = response.content[0].text;
    postMessage(room.id, `📅 ${today}\n\n${text}`);
    console.log('[사주] 분석 완료 및 게시됨');
  } catch (err) {
    console.error('[사주] 분석 오류:', err.message);
  }
};

exports.triggerAnalysis = async (req, res) => {
  res.json({ ok: true, message: '사주 분석을 시작합니다...' });
  runAnalysis().catch(console.error);
};

exports.getRoomInfo = (req, res) => {
  const room = getOrCreateSajuRoom();
  res.json({ room });
};

// 매일 오전 7시 자동 분석
exports.startScheduler = () => {
  cron.schedule('0 7 * * *', () => {
    console.log('[사주] 매일 자동 분석 시작');
    runAnalysis().catch(console.error);
  }, { timezone: 'Asia/Seoul' });
  console.log('[사주] 스케줄러 등록됨 (매일 오전 7시)');
};
