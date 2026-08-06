<script setup>
import { onMounted, ref } from 'vue'
import { useTaxonomyStore } from '../stores/taxonomy'

const store = useTaxonomyStore()
const formOpen = ref(false)
const editingCategory = ref(null)
const categoryName = ref('')
const formError = ref('')

const openAdd = () => {
    editingCategory.value = null
    categoryName.value = ''
    formError.value = ''
    formOpen.value = true
}

const openEdit = (category) => {
    editingCategory.value = category
    categoryName.value = category.name
    formError.value = ''
    formOpen.value = true
}

const saveCategory = async () => {
    try {
        if (editingCategory.value) await store.updateCategory(editingCategory.value, categoryName.value)
        else await store.createCategory(categoryName.value)
        formOpen.value = false
    } catch (error) {
        formError.value = error.response?.data?.errors?.name?.[0] ?? error.response?.data?.message ?? 'Unable to save category.'
    }
}

const deleteCategory = async (category) => {
    if (!window.confirm(`Delete ${category.name}?`)) return
    await store.deleteCategory(category)
}

onMounted(() => store.fetchCategories())
</script>

<template>
    <section class="section-panel section-panel--taxonomy">
        <div class="taxonomy-heading">
            <div class="section-panel__header">
                <h1>Taxonomy</h1>
                <span>{{ store.categories.length }}</span>
                <span v-if="store.loading" class="list-loader" role="status" aria-label="Loading categories"></span>
            </div>
            <button type="button" class="products-action-button" @click="openAdd">
                <span>Add</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>
            </button>
        </div>

        <div class="taxonomy-tabs"><button type="button" class="is-active">Product category</button></div>

        <div class="taxonomy-table">
            <div class="taxonomy-table__head">Name</div>
            <div v-if="store.loading" class="taxonomy-table__empty">Loading categories...</div>
            <div v-else-if="store.error" class="taxonomy-table__empty">Unable to load categories.</div>
            <div v-else-if="!store.categories.length" class="taxonomy-table__empty">No categories found.</div>
            <div v-for="category in store.categories" v-else :key="category.id" class="taxonomy-table__row">
                <strong>{{ category.name }}</strong>
                <div class="product-detail__actions taxonomy-table__actions">
                    <button type="button" class="product-detail__icon product-detail__icon--edit" :aria-label="`Edit ${category.name}`" @click="openEdit(category)">
                        <svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16v4Z"></path><path d="m13 7 4 4"></path></svg>
                    </button>
                    <button type="button" class="product-detail__icon product-detail__icon--delete" :aria-label="`Delete ${category.name}`" @click="deleteCategory(category)">
                        <svg viewBox="0 0 24 24"><path d="M5 7h14"></path><path d="M9 7V5h6v2"></path><path d="M8 7v12h8V7"></path></svg>
                    </button>
                </div>
            </div>
        </div>

        <div class="clinics-pagination taxonomy-pagination">
            <div><span>Items per page:</span><button type="button">10</button></div>
            <span>{{ store.categories.length ? `1- of ${store.categories.length} items` : '0 items' }}</span>
        </div>

        <div v-if="formOpen" class="taxonomy-modal" role="dialog" aria-modal="true" aria-labelledby="taxonomy-form-title">
            <button type="button" class="taxonomy-modal__backdrop" aria-label="Close category form" @click="formOpen = false"></button>
            <form class="taxonomy-modal__panel" @submit.prevent="saveCategory">
                <div class="taxonomy-modal__header">
                    <h2 id="taxonomy-form-title">{{ editingCategory ? 'Edit category' : 'Add category' }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close" @click="formOpen = false"><svg viewBox="0 0 24 24"><path d="M6 6l12 12"></path><path d="M18 6 6 18"></path></svg></button>
                </div>
                <label><span>Name</span><input v-model="categoryName" required maxlength="255" type="text" /></label>
                <p v-if="formError" class="product-form__error">{{ formError }}</p>
                <div class="product-form__footer">
                    <button type="button" class="product-form__secondary" @click="formOpen = false">Undo</button>
                    <button type="submit" class="products-action-button" :disabled="store.saving">{{ store.saving ? 'Saving...' : 'Save' }}</button>
                </div>
            </form>
        </div>
    </section>
</template>
