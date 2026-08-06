import { defineStore } from 'pinia'
import axios from 'axios'

export const useProductsStore = defineStore('products', {
    state: () => ({
        products: [],
        selectedProductId: null,
        orderedCategories: [],
        loading: false,
        saving: false,
        error: null,
    }),

    getters: {
        selectedProduct: (state) => {
            return state.products.find((product) => product.id === state.selectedProductId) ?? state.products[0] ?? null
        },
        categories: (state) => {
            return [...new Set(state.products.map((product) => product.category).filter(Boolean))].sort()
        },
    },

    actions: {
        async fetchProducts() {
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/products')
                this.products = response.data
                this.selectedProductId = this.selectedProductId ?? this.products[0]?.id ?? null
                this.syncOrderedCategories()
            } catch (error) {
                this.error = error
            } finally {
                this.loading = false
            }
        },

        selectProduct(product) {
            this.selectedProductId = product.id
        },

        syncOrderedCategories() {
            const categories = this.categories
            this.orderedCategories = [
                ...this.orderedCategories.filter((category) => categories.includes(category)),
                ...categories.filter((category) => !this.orderedCategories.includes(category)),
            ]
        },

        applyProductOrder(orderedProducts) {
            const orderedIds = orderedProducts.map((product) => product.id)
            const remaining = this.products.filter((product) => !orderedIds.includes(product.id))

            this.products = [...orderedProducts, ...remaining]
        },

        applyCategoryOrder(orderedCategories) {
            this.orderedCategories = orderedCategories
            const categoryIndex = new Map(orderedCategories.map((category, index) => [category, index]))

            this.products = [...this.products].sort((a, b) => {
                const first = categoryIndex.get(a.category) ?? orderedCategories.length
                const second = categoryIndex.get(b.category) ?? orderedCategories.length

                if (first !== second) {
                    return first - second
                }

                return a.name.localeCompare(b.name)
            })
        },

        async createProduct(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/products', payload)
                this.products = [response.data, ...this.products]
                this.selectedProductId = response.data.id
                this.syncOrderedCategories()

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateProduct(product, payload) {
            this.saving = true
            this.error = null

            try {
                payload.append('_method', 'PUT')
                const response = await axios.post(`/products/${product.id}`, payload)
                this.products = this.products.map((item) => item.id === product.id ? response.data : item)
                this.selectedProductId = response.data.id
                this.syncOrderedCategories()

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteProduct(product) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/products/${product.id}`)
                this.products = this.products.filter((item) => item.id !== product.id)
                this.selectedProductId = this.products[0]?.id ?? null
                this.syncOrderedCategories()
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },
    },
})
