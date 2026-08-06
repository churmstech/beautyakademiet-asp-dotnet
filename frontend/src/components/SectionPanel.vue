<script setup>
import { computed } from 'vue'
import { useDashboardStore } from '../stores/dashboard'

const props = defineProps({
    section: {
        type: String,
        required: true,
    },
})

const dashboard = useDashboardStore()
const meta = computed(() => dashboard.sectionMeta(props.section))
</script>

<template>
    <section class="section-panel">
        <div class="section-panel__header">
            <h1>{{ meta.title }}</h1>
            <span>{{ meta.count.toLocaleString('en-US') }}</span>
        </div>
        <p>{{ meta.description }}</p>

        <div class="section-grid">
            <article v-for="index in 6" :key="index" class="section-card">
                <strong>{{ meta.title }} item {{ index }}</strong>
                <span>Route content</span>
            </article>
        </div>
    </section>
</template>
