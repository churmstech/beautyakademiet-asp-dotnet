<script setup>
import { onMounted } from 'vue'
import { useDashboardStore } from '../stores/dashboard'
import CaretIcon from './CaretIcon.vue'

const dashboard = useDashboardStore()

const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-US')

const exportDashboard = () => {
    const rows = [
        ['Metric', 'Value'],
        ...dashboard.metrics.map((metric) => [metric.title, metric.value]),
        [],
        ['Clinic', 'Code', 'Members'],
        ...dashboard.clinics.map((clinic) => [clinic.name, clinic.code, clinic.members]),
        [],
        ['Product', 'SKU', 'Transactions'],
        ...dashboard.products.map((product) => [product.name, product.sku, product.transactions]),
    ]
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    link.download = 'dashboard.csv'
    link.click()
    URL.revokeObjectURL(link.href)
}

onMounted(() => dashboard.fetchDashboard())
</script>

<template>
    <div>
        <div class="dashboard-header">
            <h1>Dashboard</h1>

            <button class="dashboard-export" type="button" @click="exportDashboard">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        d="M12 3v11m0-11 4 4m-4-4-4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"
                        fill="none"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                    />
                </svg>
                <span>Export</span>
                <CaretIcon />
            </button>
        </div>

        <section class="dashboard-content-grid">
            <article class="dashboard-card dashboard-card--chart">
                <div class="dashboard-card__top">
                    <button class="dashboard-select dashboard-select--plain" type="button">
                        <span>{{ dashboard.chart.title }}</span>
                        <CaretIcon />
                    </button>

                    <div class="dashboard-date-filter">
                        <span>Date</span>
                        <button class="dashboard-select dashboard-select--date" type="button">
                            <span>{{ dashboard.chart.period }}</span>
                            <CaretIcon />
                        </button>
                    </div>
                </div>

                <div class="dashboard-chart-summary">
                    <p>This week</p>
                    <div>
                        <strong>{{ formatNumber(dashboard.chart.summary) }}</strong>
                        <span>{{ dashboard.chart.unit }}</span>
                    </div>
                </div>

                <div class="dashboard-chart">
                    <div class="dashboard-chart__y-axis">
                        <span v-for="tick in dashboard.chart.yAxisTicks" :key="tick">
                            {{ tick.toLocaleString('en-US') }}
                        </span>
                    </div>

                    <div class="dashboard-chart__plot">
                        <div class="dashboard-chart__grid">
                            <span v-for="line in 6" :key="line"></span>
                        </div>

                        <div class="dashboard-chart__bars">
                            <div v-for="item in dashboard.chart.values" :key="item.label" class="dashboard-chart__column">
                                <div
                                    class="dashboard-chart__bar"
                                    :style="{ height: `${(item.value / dashboard.chart.max) * 100}%` }"
                                ></div>
                                <span>{{ item.label }}</span>
                            </div>
                        </div>

                        <div class="dashboard-chart__legend">
                            <span></span>
                            <strong>Points</strong>
                        </div>
                    </div>
                </div>
            </article>

            <div class="dashboard-side-cards">
                <article v-for="card in dashboard.metrics" :key="card.title" class="dashboard-card dashboard-card--metric">
                    <h3>{{ card.title }}</h3>
                    <button class="dashboard-select dashboard-select--metric" type="button">
                        <span>{{ card.period }}</span>
                        <CaretIcon />
                    </button>
                    <div class="dashboard-metric-value">{{ formatNumber(card.value) }}</div>
                    <div v-if="card.stats" class="dashboard-metric-stats">
                        <div v-for="stat in card.stats" :key="stat.label">
                            <span>{{ stat.label }}:</span>
                            <strong>{{ stat.value }}</strong>
                        </div>
                    </div>
                </article>
            </div>
        </section>

        <section class="dashboard-tables">
            <article class="dashboard-table-card">
                <h2>Top 5 most popular clinics</h2>
                <div class="dashboard-table">
                    <div class="dashboard-table__head dashboard-table__row--clinics">
                        <span>Name</span>
                        <span>Members</span>
                    </div>
                    <div v-if="dashboard.loading" class="dashboard-table__row dashboard-table__row--clinics"><span>Loading clinics...</span><span></span></div>
                    <div v-else-if="!dashboard.clinics.length" class="dashboard-table__row dashboard-table__row--clinics"><span>No clinics found.</span><span></span></div>
                    <div v-for="clinic in dashboard.clinics" v-else :key="clinic.id" class="dashboard-table__row dashboard-table__row--clinics">
                        <div>
                            <strong>{{ clinic.name }}</strong>
                            <small>{{ clinic.code }}</small>
                        </div>
                        <span>{{ formatNumber(clinic.members) }}</span>
                    </div>
                </div>
            </article>

            <article class="dashboard-table-card">
                <h2>Top 5 most popular products</h2>
                <div class="dashboard-table">
                    <div class="dashboard-table__head dashboard-table__row--products">
                        <span>Name</span>
                        <span>SKU</span>
                        <span>Transactions</span>
                    </div>
                    <div v-if="dashboard.loading" class="dashboard-table__row dashboard-table__row--products"><span>Loading products...</span><span></span><span></span></div>
                    <div v-else-if="!dashboard.products.length" class="dashboard-table__row dashboard-table__row--products"><span>No products found.</span><span></span><span></span></div>
                    <div v-for="product in dashboard.products" v-else :key="product.sku" class="dashboard-table__row dashboard-table__row--products">
                        <div class="product-name">
                            <span class="product-thumb"></span>
                            <div>
                                <strong>{{ product.name }}</strong>
                                <small>{{ product.detail }}</small>
                            </div>
                        </div>
                        <span>{{ product.sku }}</span>
                        <span>{{ formatNumber(product.transactions) }}</span>
                    </div>
                </div>
            </article>
        </section>
    </div>
</template>
