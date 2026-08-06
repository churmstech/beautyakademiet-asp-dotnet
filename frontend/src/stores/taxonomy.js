import { defineStore } from 'pinia'
import axios from 'axios'

export const useTaxonomyStore = defineStore('taxonomy', {
    state: () => ({ categories: [], loading: false, saving: false, error: null }),
    actions: {
        async fetchCategories() {
            this.loading = true
            this.error = null
            try {
                const response = await axios.get('/product-categories')
                this.categories = response.data
            } catch (error) {
                this.error = error
            } finally { this.loading = false }
        },
        async createCategory(name) {
            this.saving = true
            try {
                const response = await axios.post('/product-categories', { name })
                this.categories.push(response.data)
                return response.data
            } finally { this.saving = false }
        },
        async updateCategory(category, name) {
            this.saving = true
            try {
                const response = await axios.put(`/product-categories/${category.id}`, { name })
                this.categories = this.categories.map((item) => item.id === category.id ? response.data : item)
                return response.data
            } finally { this.saving = false }
        },
        async deleteCategory(category) {
            this.saving = true
            try {
                await axios.delete(`/product-categories/${category.id}`)
                this.categories = this.categories.filter((item) => item.id !== category.id)
            } finally { this.saving = false }
        },
    },
})
