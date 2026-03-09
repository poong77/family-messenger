import { create } from 'zustand'
import api from '../services/api'

const useChatStore = create((set, get) => ({
  rooms: [],
  currentRoom: null,
  messages: [],
  typingUsers: {},

  fetchRooms: async () => {
    try {
      const res = await api.get('/rooms')
      set({ rooms: res.data.rooms })
    } catch (err) {
      console.error('채팅방 목록 로드 실패:', err)
    }
  },

  setCurrentRoom: (room) => {
    set({ currentRoom: room, messages: [] })
  },

  setMessages: (messages) => {
    set({ messages })
  },

  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message],
      // 채팅방 목록의 마지막 메시지 업데이트
      rooms: state.rooms.map((r) =>
        r.id === message.room_id
          ? { ...r, last_message: message.content || `[${message.type}]`, last_message_at: message.created_at }
          : r
      ),
    }))
  },

  updateReactions: (messageId, reactions) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, reactions } : m
      ),
    }))
  },

  setTypingUser: (userId, userName, isTyping) => {
    set((state) => {
      const typingUsers = { ...state.typingUsers }
      if (isTyping) {
        typingUsers[userId] = userName
      } else {
        delete typingUsers[userId]
      }
      return { typingUsers }
    })
  },

  createRoom: async (name, memberIds) => {
    try {
      const res = await api.post('/rooms', { name, memberIds })
      const room = res.data.room
      set((state) => ({ rooms: [room, ...state.rooms] }))
      return room
    } catch (err) {
      console.error('채팅방 생성 실패:', err)
      return null
    }
  },
}))

export default useChatStore
