<script setup>
import { useDashboardStore } from '../stores/dashboard'

defineProps({
    activeSection: {
        type: String,
        required: true,
    },
})

const dashboard = useDashboardStore()
</script>

<template>
    <div class="dashboard-page">
        <header class="dashboard-topbar">
            <div class="dashboard-brand">
                <span>Beauty</span>
                <strong>Akademiet</strong>
            </div>
        </header>

        <div class="dashboard-shell">
            <aside class="dashboard-sidebar">
                <section class="dashboard-profile">
                    <h2>{{ dashboard.user.name }}</h2>
                    <p>{{ dashboard.user.role }}</p>
                </section>

                <nav class="dashboard-nav">
                    <a
                        v-for="item in dashboard.navigation"
                        :key="item.section"
                        :href="item.href"
                        class="dashboard-nav__item"
                        :class="{ 'is-active': item.section === activeSection }"
                    >
                        {{ item.label }}
                    </a>
                </nav>

                <a href="#" class="dashboard-logout">Log out</a>
            </aside>

            <main class="dashboard-main">
                <slot />
            </main>
        </div>
    </div>
</template>
