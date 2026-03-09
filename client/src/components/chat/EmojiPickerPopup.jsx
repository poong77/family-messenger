import React, { useRef, useEffect } from 'react'
import Picker from '@emoji-mart/react'
import data from '@emoji-mart/data'

export default function EmojiPickerPopup({ onSelect, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div ref={ref} className="absolute bottom-14 left-0 z-50 shadow-xl rounded-xl overflow-hidden">
      <Picker
        data={data}
        onEmojiSelect={(emoji) => {
          onSelect(emoji.native)
          onClose()
        }}
        locale="ko"
        theme="light"
        previewPosition="none"
      />
    </div>
  )
}
