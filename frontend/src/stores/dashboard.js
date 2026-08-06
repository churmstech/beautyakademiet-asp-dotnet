import { defineStore } from 'pinia'
import axios from 'axios'

export const useDashboardStore = defineStore('dashboard', {
    state: () => ({
        user: {
            name: 'Jacob Brown',
            role: 'Administrator',
        },
        navigation: [
            { label: 'Dashboard', section: 'dashboard', href: '/' },
            { label: 'Content', section: 'content', href: '/content' },
            { label: 'Products', section: 'products', href: '/products' },
            { label: 'Clinics', section: 'clinics', href: '/clinics' },
            { label: 'Users', section: 'users', href: '/users' },
            { label: 'Messages', section: 'messages', href: '/messages' },
            { label: 'Taxonomy', section: 'taxonomy', href: '/taxonomy' },
            { label: 'Settings', section: 'settings', href: '/settings' },
        ],
        loading: false,
        error: null,
        chart: {
            title: 'Total redemption points - Collected',
            period: '-',
            summary: 0,
            unit: 'pts',
            max: 1000,
            yAxisTicks: [1000, 750, 500, 250, 0],
            values: [],
        },
        metrics: [],
        clinics: [],
        products: [],
        sectionCards: {
            content: { title: 'Content', count: 24, description: 'Manage articles, lessons, banners, and academy media.' },
            products: { title: 'Products', count: 128, description: 'Review product catalog data, SKUs, prices, and transaction activity.' },
            clinics: { title: 'Clinics', count: 42, description: 'Track partner clinic profiles, member totals, and public listings.' },
            users: { title: 'Users', count: 15808, description: 'Monitor administrators, members, subscriptions, and account status.' },
            messages: { title: 'Messages', count: 316, description: 'Organize platform notifications, direct messages, and support replies.' },
            taxonomy: { title: 'Taxonomy', count: 18, description: 'Maintain categories, tags, skin concerns, and product attributes.' },
            settings: { title: 'Settings', count: 9, description: 'Configure platform defaults, integrations, permissions, and reports.' },
        },
    }),
    getters: {
        sectionMeta: (state) => (section) => state.sectionCards[section] ?? state.sectionCards.content,
    },
    actions: {
        async fetchDashboard() {
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/dashboard-data')
                this.chart = response.data.chart
                this.metrics = response.data.metrics
                this.clinics = response.data.clinics
                this.products = response.data.products
            } catch (error) {
                this.error = error
            } finally {
                this.loading = false
            }
        },
    },
})
