import { defineStore } from 'pinia'
import axios from 'axios'

export const useSettingsStore = defineStore('settings', {
    state: () => ({ settings: null, discountGroups: [], loading: false, saving: false, error: null }),
    actions: {
        async fetchSettings() {
            this.loading = true
            try {
                const response = await axios.get('/settings-data')
                this.settings = response.data.settings
                this.discountGroups = response.data.discount_groups
            } catch (error) { this.error = error } finally { this.loading = false }
        },
        async updatePercentage(value) {
            this.saving = true
            try {
                const response = await axios.put('/settings-data', { points_back_percentage: value })
                this.settings = response.data
            } finally { this.saving = false }
        },
        async createGroup(payload) {
            this.saving = true
            try {
                const response = await axios.post('/discount-groups', payload)
                this.discountGroups.push(response.data)
                return response.data
            } finally { this.saving = false }
        },
        async updateGroup(group, payload) {
            this.saving = true
            try {
                const response = await axios.put(`/discount-groups/${group.id}`, payload)
                this.discountGroups = this.discountGroups.map((item) => item.id === group.id ? response.data : item)
                return response.data
            } finally { this.saving = false }
        },
        async deleteGroup(group) {
            this.saving = true
            try {
                await axios.delete(`/discount-groups/${group.id}`)
                this.discountGroups = this.discountGroups.filter((item) => item.id !== group.id)
            } finally { this.saving = false }
        },
    },
})
