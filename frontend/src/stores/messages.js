import { defineStore } from 'pinia'
import axios from 'axios'

export const useMessagesStore = defineStore('messages', {
    state: () => ({ messages: [], selectedId: null, loading: false, saving: false, error: null }),
    getters: {
        selectedMessage: (state) => state.messages.find((message) => message.id === state.selectedId) ?? state.messages[0] ?? null,
    },
    actions: {
        async fetchMessages() {
            this.loading = true
            this.error = null
            try {
                const response = await axios.get('/message-items')
                this.messages = response.data
                this.selectedId = this.selectedId ?? this.messages[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loading = false
            }
        },
        selectMessage(message) { this.selectedId = message.id },
        async createMessage(payload) {
            this.saving = true
            try {
                const response = await axios.post('/message-items', payload)
                this.messages = [response.data, ...this.messages]
                this.selectedId = response.data.id
                return response.data
            } finally { this.saving = false }
        },
        async updateMessage(message, payload) {
            this.saving = true
            try {
                const response = await axios.put(`/message-items/${message.id}`, payload)
                this.messages = this.messages.map((item) => item.id === message.id ? response.data : item)
                this.selectedId = response.data.id
                return response.data
            } finally { this.saving = false }
        },
        async deleteMessage(message) {
            this.saving = true
            try {
                await axios.delete(`/message-items/${message.id}`)
                this.messages = this.messages.filter((item) => item.id !== message.id)
                this.selectedId = this.messages[0]?.id ?? null
            } finally { this.saving = false }
        },
    },
})
