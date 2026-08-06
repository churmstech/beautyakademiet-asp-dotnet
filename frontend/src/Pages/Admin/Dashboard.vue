<script setup>
import AppLayout from '../../Layouts/AppLayout.vue'
import DashboardOverview from '../../components/DashboardOverview.vue'

const activeComponent = DashboardOverview
</script>

<template>
    <AppLayout active-section="dashboard">
        <component :is="activeComponent" />
    </AppLayout>
</template>
