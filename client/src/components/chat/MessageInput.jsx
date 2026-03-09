import React, { useState, useRef, useCallback } from 'react'
import { Smile, Paperclip, Send } from 'lucide-react'
import api from '../../services/api'
import EmojiPickerPopup from './EmojiPickerPopup'
import useSettingsStore from '../../store/settingsStore'
import { compressImage } from '../../utils/imageCompressor'

export default function MessageInput({ onSend, onTyping }) {
  const [text, setText] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const typingTimer = useRef(null)
  const { getTheme } = useSettingsStore()
  const theme = getTheme()

  const handleTextChange = (e) => {
    setText(e.target.value)
    // 텍스트에 맞게 높이 자동 조절
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
    onTyping(true)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => onTyping(false), 1500)
  }

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) return
    onSend(trimmed, 'TEXT')
    setText('')
    onTyping(false)
    clearTimeout(typingTimer.current)
  }, [text, onSend, onTyping])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      let fileToUpload = file
      if (file.type.startsWith('image/')) {
        fileToUpload = await compressImage(file)
      }
      formData.append('file', fileToUpload)
      const res = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const { fileUrl, fileName, fileSize, type } = res.data
      onSend(null, type, fileUrl, fileName, fileSize)
    } catch {
      alert('파일 업로드에 실패했습니다.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="relative border-t border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 safe-bottom flex-shrink-0">
      {showEmoji && (
        <EmojiPickerPopup
          onSelect={(emoji) => setText(prev => prev + emoji)}
          onClose={() => setShowEmoji(false)}
        />
      )}

      <div className="flex items-end gap-2">
        <button onClick={() => setShowEmoji(v => !v)}
          className="text-gray-400 hover:text-yellow-500 transition-colors flex-shrink-0 p-1 mb-0.5">
          <Smile size={22} />
        </button>

        <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
          className="text-gray-400 hover:text-blue-500 transition-colors flex-shrink-0 p-1 mb-0.5 disabled:opacity-40">
          <Paperclip size={22} />
        </button>
        <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />

        <textarea
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder="메시지 입력..."
          rows={1}
          className="flex-1 resize-none border border-gray-200 dark:border-slate-600 dark:bg-slate-700 dark:text-gray-100 dark:placeholder-gray-400 rounded-2xl px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-all"
          style={{ '--tw-ring-color': theme.primary, maxHeight: '120px', overflowY: 'auto' }}
        />

        <button onClick={handleSend} disabled={!text.trim() || uploading}
          className="text-white rounded-full p-2 transition-colors flex-shrink-0 disabled:opacity-40 shadow-md"
          style={{ background: theme.primary }}>
          <Send size={18} />
        </button>
      </div>

      {uploading && <p className="text-xs mt-1 text-center" style={{ color: theme.primary }}>파일 업로드 중...</p>}
    </div>
  )
}
