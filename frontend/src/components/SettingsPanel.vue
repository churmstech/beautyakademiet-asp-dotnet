<script setup>
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { useSettingsStore } from '../stores/settings'

const store = useSettingsStore()
const percentage = ref(10)
const products = ref([])
const modalOpen = ref(false)
const editingGroup = ref(null)
const openMenuId = ref(null)
const search = ref('')
const formError = ref('')
const form = ref({ name: '', pointing_back: 10, product_ids: [] })

const filteredProducts = computed(() => {
    const query = search.value.trim().toLowerCase()
    return query ? products.value.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(query)) : products.value
})

const loadData = async () => {
    await Promise.all([store.fetchSettings(), axios.get('/products').then((response) => { products.value = response.data })])
    percentage.value = Number(store.settings?.points_back_percentage ?? 10)
}

const savePercentage = async () => {
    try { await store.updatePercentage(Number(percentage.value)) }
    catch (error) { formError.value = error.response?.data?.message ?? 'Unable to save settings.' }
}

const openAdd = () => {
    editingGroup.value = null
    form.value = { name: '', pointing_back: Number(store.settings?.points_back_percentage ?? 10), product_ids: [] }
    search.value = ''
    formError.value = ''
    modalOpen.value = true
}

const openEdit = (group) => {
    editingGroup.value = group
    form.value = { name: group.name, pointing_back: Number(group.pointing_back), product_ids: group.products.map((product) => product.id) }
    search.value = ''
    formError.value = ''
    openMenuId.value = null
    modalOpen.value = true
}

const saveGroup = async () => {
    try {
        if (editingGroup.value) await store.updateGroup(editingGroup.value, form.value)
        else await store.createGroup(form.value)
        modalOpen.value = false
    } catch (error) {
        formError.value = Object.values(error.response?.data?.errors ?? {})[0]?.[0] ?? error.response?.data?.message ?? 'Unable to save discount group.'
    }
}

const deleteGroup = async (group) => {
    openMenuId.value = null
    if (window.confirm(`Delete ${group.name}?`)) await store.deleteGroup(group)
}

onMounted(loadData)
</script>

<template>
    <section class="section-panel section-panel--settings">
        <div class="settings-percentage">
            <label><span>Points back percentage</span><input v-model.number="percentage" type="number" min="0" max="100" step="0.01" /></label>
            <button type="button" class="products-action-button" :disabled="store.saving" @click="savePercentage">{{ store.saving ? 'Saving...' : 'Save' }}</button>
        </div>

        <div class="settings-divider"></div>

        <div class="discount-heading">
            <h1>Discount groups</h1>
            <button type="button" class="products-action-button discount-heading__add" @click="openAdd"><span>Add discount group</span><svg viewBox="0 0 24 24"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg></button>
        </div>

        <div class="discount-table">
            <div class="discount-table__head"><span>Name</span><span>Number of products</span><span>Pointing back</span><span></span></div>
            <div v-if="store.loading" class="discount-table__empty">Loading discount groups...</div>
            <div v-else-if="!store.discountGroups.length" class="discount-table__empty">No discount groups found.</div>
            <div v-for="group in store.discountGroups" v-else :key="group.id" class="discount-table__row">
                <strong>{{ group.name }}</strong>
                <span>{{ group.products.length }}</span>
                <span>{{ Number(group.pointing_back) }}%</span>
                <div class="discount-table__menu-wrap">
                    <button type="button" class="discount-table__menu-button" aria-label="Discount group actions" @click="openMenuId = openMenuId === group.id ? null : group.id">⋮</button>
                    <div v-if="openMenuId === group.id" class="discount-table__menu">
                        <button type="button" @click="openEdit(group)">Edit</button>
                        <button type="button" @click="deleteGroup(group)">Delete</button>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="modalOpen" class="discount-modal" role="dialog" aria-modal="true" aria-labelledby="discount-modal-title">
            <button type="button" class="discount-modal__backdrop" aria-label="Close discount group modal" @click="modalOpen = false"></button>
            <form class="discount-modal__panel" @submit.prevent="saveGroup">
                <div class="discount-modal__header">
                    <h2 id="discount-modal-title">{{ editingGroup ? 'Edit discount group' : 'Add discount group' }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close" @click="modalOpen = false"><svg viewBox="0 0 24 24"><path d="M6 6l12 12"></path><path d="M18 6 6 18"></path></svg></button>
                </div>
                <div class="discount-modal__fields">
                    <label><span>Title</span><input v-model="form.name" required type="text" placeholder="Title" /></label>
                    <label><span>Points back percentage</span><input v-model.number="form.pointing_back" required type="number" min="0" max="100" step="0.01" placeholder="Percentage" /></label>
                </div>
                <label class="discount-modal__search">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="m16 16 4 4"></path></svg>
                    <input v-model="search" type="search" placeholder="Search by product name or SKU to add" />
                </label>
                <div class="discount-products">
                    <div class="discount-products__head"><span>Name</span><span>SKU</span><span>Price (Points)</span></div>
                    <label v-for="product in filteredProducts" :key="product.id" class="discount-products__row">
                        <div><input v-model="form.product_ids" type="checkbox" :value="product.id" /><span class="product-thumb"></span><strong>{{ product.name }}</strong></div>
                        <span>{{ product.sku }}</span><span>{{ Math.round(Number(product.price)) }}</span>
                    </label>
                </div>
                <p v-if="formError" class="product-form__error">{{ formError }}</p>
                <div class="discount-modal__footer">
                    <button type="button" class="product-form__secondary" @click="modalOpen = false">Undo</button>
                    <button type="submit" class="products-action-button" :disabled="store.saving">{{ store.saving ? 'Saving...' : 'Save' }}</button>
                </div>
            </form>
        </div>
    </section>
</template>
