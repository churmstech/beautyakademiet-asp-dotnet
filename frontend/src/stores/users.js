import { defineStore } from 'pinia'
import axios from 'axios'

export const useUsersStore = defineStore('users', {
    state: () => ({
        users: [],
        selectedUserId: null,
        loading: false,
        saving: false,
        error: null,
    }),

    getters: {
        selectedUser: (state) => {
            return state.users.find((user) => user.id === state.selectedUserId) ?? state.users[0] ?? null
        },
    },

    actions: {
        async fetchUsers() {
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/users')
                this.users = response.data
                this.selectedUserId = this.selectedUserId ?? this.users[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loading = false
            }
        },

        selectUser(user) {
            this.selectedUserId = user.id
        },

        async createUser(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/users', payload)
                this.users = [response.data, ...this.users]
                this.selectedUserId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateUser(user, payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.put(`/users/${user.id}`, payload)
                this.users = this.users.map((item) => item.id === user.id ? response.data : item)
                this.selectedUserId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteUser(user) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/users/${user.id}`)
                this.users = this.users.filter((item) => item.id !== user.id)
                this.selectedUserId = this.users[0]?.id ?? null
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async addEarnedPoints(user, items) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post(`/users/${user.id}/earned-points`, { items })
                this.users = this.users.map((item) => item.id === user.id ? response.data : item)
                this.selectedUserId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async redeemPoints(user, items) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post(`/users/${user.id}/used-points`, { items })
                this.users = this.users.map((item) => item.id === user.id ? response.data : item)
                this.selectedUserId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },
    },
})
