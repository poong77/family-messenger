import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import useAuthStore from '../store/authStore'
import useChatStore from '../store/chatStore'

let socketInstance = null

export function getSocket() {
  return socketInstance
}

export function useSocket() {
  const token = useAuthStore((s) => s.token)
  const { setMessages, addMessage, setTypingUser, updateReactions } = useChatStore()
  const initialized = useRef(false)

  useEffect(() => {
    if (!token || initialized.current) return
    initialized.current = true

    // Vite 프록시를 통해 같은 origin으로 연결 (외부 접속 자동 대응)
    socketInstance = io({
      auth: { token },
      transports: ['websocket', 'polling'],
    })

    socketInstance.on('connect', () => {
      console.log('소켓 연결됨')
    })

    socketInstance.on('room_history', (messages) => {
      setMessages(messages)
    })

    socketInstance.on('new_message', (message) => {
      addMessage(message)
    })

    socketInstance.on('user_typing', ({ userId, userName, isTyping }) => {
      setTypingUser(userId, userName, isTyping)
    })

    socketInstance.on('reaction_update', ({ messageId, reactions }) => {
      updateReactions(messageId, reactions)
    })

    socketInstance.on('connect_error', (err) => {
      console.error('소켓 연결 오류:', err.message)
    })

    return () => {
      if (socketInstance) {
        socketInstance.disconnect()
        socketInstance = null
        initialized.current = false
      }
    }
  }, [token])

  const joinRoom = (roomId) => {
    socketInstance?.emit('join_room', { roomId })
  }

  const sendMessage = (roomId, content, type = 'TEXT', fileUrl, fileName, fileSize) => {
    socketInstance?.emit('send_message', { roomId, content, type, fileUrl, fileName, fileSize })
  }

  const sendTyping = (roomId, isTyping) => {
    socketInstance?.emit('typing', { roomId, isTyping })
  }

  const toggleReaction = (messageId, emoji) => {
    socketInstance?.emit('toggle_reaction', { messageId, emoji })
  }

  return { joinRoom, sendMessage, sendTyping, toggleReaction }
}
