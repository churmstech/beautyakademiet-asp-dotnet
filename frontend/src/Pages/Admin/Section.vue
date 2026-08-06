<script setup>
import { computed } from 'vue'
import AppLayout from '../../Layouts/AppLayout.vue'
import ClinicsPanel from '../../components/ClinicsPanel.vue'
import ContentPanel from '../../components/ContentPanel.vue'
import MessagesPanel from '../../components/MessagesPanel.vue'
import ProductsPanel from '../../components/ProductsPanel.vue'
import SectionPanel from '../../components/SectionPanel.vue'
import SettingsPanel from '../../components/SettingsPanel.vue'
import TaxonomyPanel from '../../components/TaxonomyPanel.vue'
import UsersPanel from '../../components/UsersPanel.vue'

const props = defineProps({
    section: {
        type: String,
        required: true,
    },
})

const componentMap = {
    clinics: ClinicsPanel,
    content: ContentPanel,
    messages: MessagesPanel,
    products: ProductsPanel,
    settings: SettingsPanel,
    taxonomy: TaxonomyPanel,
    users: UsersPanel,
}

const activeComponent = computed(() => componentMap[props.section] ?? SectionPanel)
</script>

<template>
    <AppLayout :active-section="section">
        <component :is="activeComponent" :section="section" />
    </AppLayout>
</template>
