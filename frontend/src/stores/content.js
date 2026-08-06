import { defineStore } from 'pinia'
import axios from 'axios'

export const useContentStore = defineStore('content', {
    state: () => ({
        news: [],
        focus: [],
        videos: [],
        termsAndConditions: null,
        personalInformation: null,
        selectedNewsId: null,
        selectedFocusId: null,
        selectedVideoId: null,
        loading: false,
        loadingRequests: 0,
        saving: false,
        error: null,
    }),

    getters: {
        selectedNews: (state) => {
            return state.news.find((item) => item.id === state.selectedNewsId) ?? state.news[0] ?? null
        },
        selectedFocus: (state) => {
            return state.focus.find((item) => item.id === state.selectedFocusId) ?? state.focus[0] ?? null
        },
        selectedVideo: (state) => {
            return state.videos.find((item) => item.id === state.selectedVideoId) ?? state.videos[0] ?? null
        },
    },

    actions: {
        async fetchNews() {
            this.loadingRequests += 1
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/news-items')
                this.news = response.data
                this.selectedNewsId = this.selectedNewsId ?? this.news[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loadingRequests -= 1
                this.loading = this.loadingRequests > 0
            }
        },

        async fetchFocus() {
            this.loadingRequests += 1
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/focus-items')
                this.focus = response.data
                this.selectedFocusId = this.selectedFocusId ?? this.focus[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loadingRequests -= 1
                this.loading = this.loadingRequests > 0
            }
        },

        async fetchVideos() {
            this.loadingRequests += 1
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/video-items')
                this.videos = response.data
                this.selectedVideoId = this.selectedVideoId ?? this.videos[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loadingRequests -= 1
                this.loading = this.loadingRequests > 0
            }
        },

        async fetchTermsAndConditions() {
            const response = await axios.get('/terms-and-conditions')
            this.termsAndConditions = response.data
        },

        async fetchPersonalInformation() {
            const response = await axios.get('/personal-information')
            this.personalInformation = response.data
        },

        async updateTermsAndConditions(content) {
            this.saving = true

            try {
                const response = await axios.put('/terms-and-conditions', { content })
                this.termsAndConditions = response.data

                return response.data
            } finally {
                this.saving = false
            }
        },

        async updatePersonalInformation(content) {
            this.saving = true

            try {
                const response = await axios.put('/personal-information', { content })
                this.personalInformation = response.data

                return response.data
            } finally {
                this.saving = false
            }
        },

        selectNews(item) {
            this.selectedNewsId = item.id
        },

        selectFocus(item) {
            this.selectedFocusId = item.id
        },

        selectVideo(item) {
            this.selectedVideoId = item.id
        },

        async createNews(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/news-items', payload)
                this.news = [response.data, ...this.news]
                this.selectedNewsId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateNews(item, payload) {
            this.saving = true
            this.error = null

            try {
                payload.append('_method', 'PUT')
                const response = await axios.post(`/news-items/${item.id}`, payload)
                this.news = this.news.map((newsItem) => newsItem.id === item.id ? response.data : newsItem)
                this.selectedNewsId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteNews(item) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/news-items/${item.id}`)
                this.news = this.news.filter((newsItem) => newsItem.id !== item.id)
                this.selectedNewsId = this.news[0]?.id ?? null
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async createFocus(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/focus-items', payload)
                this.focus = [response.data, ...this.focus]
                this.selectedFocusId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateFocus(item, payload) {
            this.saving = true
            this.error = null

            try {
                payload.append('_method', 'PUT')
                const response = await axios.post(`/focus-items/${item.id}`, payload)
                this.focus = this.focus.map((focusItem) => focusItem.id === item.id ? response.data : focusItem)
                this.selectedFocusId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteFocus(item) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/focus-items/${item.id}`)
                this.focus = this.focus.filter((focusItem) => focusItem.id !== item.id)
                this.selectedFocusId = this.focus[0]?.id ?? null
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async createVideo(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/video-items', payload)
                this.videos = [...this.videos, response.data]
                this.selectedVideoId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteVideo(item) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/video-items/${item.id}`)
                this.videos = this.videos.filter((video) => video.id !== item.id)
                this.selectedVideoId = this.videos[0]?.id ?? null
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateVideo(item, payload) {
            this.saving = true
            this.error = null

            try {
                payload.append('_method', 'PUT')
                const response = await axios.post(`/video-items/${item.id}`, payload)
                this.videos = this.videos.map((video) => video.id === item.id ? response.data : video)
                this.selectedVideoId = response.data.id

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
