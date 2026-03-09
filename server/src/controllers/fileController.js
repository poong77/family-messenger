exports.uploadFile = (req, res) => {
  if (!req.file) return res.status(400).json({ error: '파일이 없습니다' });

  const isImage = req.file.mimetype.startsWith('image/');
  const isVideo = req.file.mimetype.startsWith('video/');
  let type = 'FILE';
  if (isImage) type = 'IMAGE';
  else if (isVideo) type = 'VIDEO';

  // 한글 파일명 복원
  const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');

  res.json({
    fileUrl: `/uploads/${req.file.filename}`,
    fileName: originalName,
    fileSize: req.file.size,
    type,
  });
};
