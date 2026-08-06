<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useDashboardStore } from '../stores/dashboard'
import { useProductsStore } from '../stores/products'

const dashboard = useDashboardStore()
const productsStore = useProductsStore()
const productsCount = computed(() => productsStore.products.length || dashboard.sectionMeta('products').count)
const selectedProduct = computed(() => productsStore.selectedProduct)
const sidebarMode = ref('detail')
const showOrderModal = ref(false)
const orderType = ref('categories')
const orderItems = ref([])
const formError = ref('')
const form = ref(blankForm())
const imagePreview = ref('')
const imageModal = ref(null)

function blankForm() {
    return {
        name: '',
        sku: '',
        price: '',
        size: '',
        category: '',
        description: '',
        imageFile: null,
    }
}

const productMeta = (product) => {
    return [product.size, product.category].filter(Boolean).join(' | ')
}

const productImageUrl = (image) => !image ? '' : (image.startsWith('/') || image.startsWith('http') ? image : `/${image}`)

const closeImageModal = () => {
    imageModal.value = null
}

const openImageModal = (product) => {
    if (!product?.image) return
    imageModal.value = {
        src: productImageUrl(product.image),
        alt: product.name,
    }
}

const handleImageModalKeydown = (event) => {
    if (event.key === 'Escape') closeImageModal()
}

const modalTitle = computed(() => orderType.value === 'categories' ? 'Categories' : 'Products')
const isFormOpen = computed(() => sidebarMode.value === 'add' || sidebarMode.value === 'edit')
const formTitle = computed(() => sidebarMode.value === 'edit' ? 'Edit product' : 'Add product')

const fillForm = (product = null) => {
    form.value = product ? {
        name: product.name ?? '',
        sku: product.sku ?? '',
        price: product.price ?? '',
        size: product.size ?? '',
        category: product.category ?? '',
        description: product.description ?? '',
        imageFile: null,
    } : blankForm()
}

const openAddForm = () => {
    formError.value = ''
    fillForm()
    imagePreview.value = ''
    sidebarMode.value = 'add'
}

const openEditForm = () => {
    if (!selectedProduct.value) {
        return
    }

    formError.value = ''
    fillForm(selectedProduct.value)
    imagePreview.value = productImageUrl(selectedProduct.value.image)
    sidebarMode.value = 'edit'
}

const closeForm = () => {
    if (imagePreview.value.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value)
    formError.value = ''
    sidebarMode.value = 'detail'
}

const selectImage = (event) => {
    const file = event.target.files?.[0] ?? null
    if (file && !file.type.startsWith('image/')) {
        formError.value = 'Please select an image file.'
        event.target.value = ''
        return
    }
    if (imagePreview.value.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value)
    form.value.imageFile = file
    imagePreview.value = file ? URL.createObjectURL(file) : productImageUrl(selectedProduct.value?.image)
    formError.value = ''
}

const openOrderModal = () => {
    orderType.value = 'categories'
    orderItems.value = [...productsStore.orderedCategories]
    showOrderModal.value = true
}

const loadOrderItems = () => {
    orderItems.value = orderType.value === 'categories'
        ? [...productsStore.orderedCategories]
        : [...productsStore.products]
}

const moveOrderItem = (index, direction) => {
    const nextIndex = index + direction

    if (nextIndex < 0 || nextIndex >= orderItems.value.length) {
        return
    }

    const items = [...orderItems.value]
    const [item] = items.splice(index, 1)
    items.splice(nextIndex, 0, item)
    orderItems.value = items
}

const saveOrder = () => {
    if (orderType.value === 'categories') {
        productsStore.applyCategoryOrder(orderItems.value)
    } else {
        productsStore.applyProductOrder(orderItems.value)
    }

    showOrderModal.value = false
}

const submitProduct = async () => {
    formError.value = ''

    const payload = new FormData()
    for (const field of ['name', 'sku', 'price', 'size', 'category', 'description']) {
        payload.append(field, form.value[field] ?? '')
    }
    if (form.value.imageFile) payload.append('image', form.value.imageFile)

    try {
        if (sidebarMode.value === 'edit' && selectedProduct.value) {
            await productsStore.updateProduct(selectedProduct.value, payload)
        } else {
            await productsStore.createProduct(payload)
        }

        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to save product.'
    }
}

const deleteSelectedProduct = async () => {
    if (!selectedProduct.value || !window.confirm(`Delete ${selectedProduct.value.name}?`)) {
        return
    }

    try {
        await productsStore.deleteProduct(selectedProduct.value)
        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to delete product.'
    }
}

const exportProducts = () => {
    const headers = ['Name', 'SKU', 'Price', 'Size', 'Category', 'Description']
    const rows = productsStore.products.map((product) => [
        product.name,
        product.sku,
        product.price,
        product.size,
        product.category,
        product.description,
    ])
    const csv = [headers, ...rows]
        .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
        .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')

    link.href = URL.createObjectURL(blob)
    link.download = 'products.csv'
    link.click()
    URL.revokeObjectURL(link.href)
}

onMounted(async () => {
    window.addEventListener('keydown', handleImageModalKeydown)
    await productsStore.fetchProducts()
})

onBeforeUnmount(() => window.removeEventListener('keydown', handleImageModalKeydown))
</script>

<template>
    <section class="section-panel section-panel--products">
        <div class="products-heading">
            <div class="section-panel__header">
                <h1>Products</h1>
                <span>{{ productsCount }}</span>
                <span v-if="productsStore.loading" class="list-loader" role="status" aria-label="Loading products"></span>
            </div>

            <div class="products-heading__actions">
                <button type="button" class="dashboard-export products-export" @click="exportProducts">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v12"></path>
                        <path d="m8 7 4-4 4 4"></path>
                        <path d="M5 13v7h14v-7"></path>
                    </svg>
                    <span>Export</span>
                </button>
                <button type="button" class="products-action-button" @click="openOrderModal">Order</button>
                <button type="button" class="products-action-button" @click="openAddForm">
                    <span>Add</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 5v14"></path>
                        <path d="M5 12h14"></path>
                    </svg>
                </button>
            </div>
        </div>
        <p>{{ dashboard.sectionMeta('products').description }}</p>

        <div class="products-workspace">
            <div class="products-table">
                <div class="products-table__head">
                    <span>Name</span>
                    <span>SKU</span>
                    <span>Price</span>
                </div>
                <div v-if="productsStore.loading" class="products-table__row products-table__row--empty">
                    <span>Loading products...</span>
                    <span></span>
                    <span></span>
                </div>
                <div v-else-if="productsStore.error" class="products-table__row products-table__row--empty">
                    <span>Unable to load products.</span>
                    <span></span>
                    <span></span>
                </div>
                <div v-else-if="!productsStore.products.length" class="products-table__row products-table__row--empty">
                    <span>No products found.</span>
                    <span></span>
                    <span></span>
                </div>
                <template v-else>
                    <button
                        v-for="product in productsStore.products"
                        :key="product.id"
                        class="products-table__row products-table__row--button"
                        :class="{ 'is-selected': selectedProduct?.id === product.id }"
                        type="button"
                        @click="productsStore.selectProduct(product); closeForm()"
                    >
                        <div class="product-name">
                            <span class="product-thumb product-thumb--image">
                                <img
                                    v-if="product.image"
                                    :src="productImageUrl(product.image)"
                                    :alt="`${product.name} thumbnail`"
                                    role="button"
                                    tabindex="0"
                                    @click.stop="openImageModal(product)"
                                    @keydown.enter.stop="openImageModal(product)"
                                    @keydown.space.prevent.stop="openImageModal(product)"
                                    @error="$event.target.style.display = 'none'"
                                />
                            </span>
                            <div>
                                <strong>{{ product.name }}</strong>
                                <small>{{ productMeta(product) }}</small>
                            </div>
                        </div>
                        <span>{{ product.sku }}</span>
                        <span>{{ product.price }}</span>
                    </button>
                </template>
            </div>

            <aside v-if="isFormOpen" class="product-detail product-form-panel">
                <div class="product-detail__header">
                    <h2>{{ formTitle }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close form" @click="closeForm">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <form class="product-form" @submit.prevent="submitProduct">
                    <label>
                        <span>Name</span>
                        <input v-model="form.name" required type="text" />
                    </label>
                    <label>
                        <span>SKU</span>
                        <input v-model="form.sku" required type="text" />
                    </label>
                    <div class="product-form__grid">
                        <label>
                            <span>Price (points)</span>
                            <input v-model="form.price" required min="0" step="1" type="number" />
                        </label>
                        <label>
                            <span>Size</span>
                            <input v-model="form.size" type="text" />
                        </label>
                    </div>
                    <label>
                        <span>Product category</span>
                        <select v-model="form.category">
                            <option value="">Select</option>
                            <option v-for="category in productsStore.categories" :key="category" :value="category">
                                {{ category }}
                            </option>
                        </select>
                    </label>
                    <label>
                        <span>New category</span>
                        <input v-model="form.category" type="text" placeholder="Type to create or replace category" />
                    </label>
                    <label>
                        <span>Description</span>
                        <textarea v-model="form.description" rows="6"></textarea>
                    </label>
                    <label class="product-image-field">
                        <span>Product image</span>
                        <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" @change="selectImage" />
                        <small>JPG, PNG, GIF or WEBP. Maximum 5 MB.</small>
                    </label>
                    <img v-if="imagePreview" class="product-form__image-preview" :src="imagePreview" alt="Selected product image preview" />

                    <p v-if="formError" class="product-form__error">{{ formError }}</p>

                    <div class="product-form__footer">
                        <button type="button" class="product-form__secondary" @click="closeForm">Undo</button>
                        <button type="submit" class="products-action-button" :disabled="productsStore.saving">
                            {{ productsStore.saving ? 'Saving...' : 'Save' }}
                        </button>
                    </div>
                </form>
            </aside>

            <aside v-else-if="selectedProduct" class="product-detail">
                <div class="product-detail__header">
                    <div class="product-name">
                        <span class="product-thumb product-thumb--detail-image">
                            <img
                                v-if="selectedProduct.image"
                                :src="productImageUrl(selectedProduct.image)"
                                :alt="selectedProduct.name"
                                role="button"
                                tabindex="0"
                                @click="openImageModal(selectedProduct)"
                                @keydown.enter="openImageModal(selectedProduct)"
                                @keydown.space.prevent="openImageModal(selectedProduct)"
                                @error="$event.target.style.display = 'none'"
                            />
                        </span>
                        <div>
                            <h2>{{ selectedProduct.name }}</h2>
                            <small>SKU: {{ selectedProduct.sku }}</small>
                        </div>
                    </div>
                    <div class="product-detail__actions">
                        <button type="button" class="product-detail__icon product-detail__icon--edit" aria-label="Edit product" @click="openEditForm">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 20h4l11-11-4-4L4 16v4Z"></path>
                                <path d="m13 7 4 4"></path>
                            </svg>
                        </button>
                        <button type="button" class="product-detail__icon product-detail__icon--delete" aria-label="Delete product" @click="deleteSelectedProduct">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M5 7h14"></path>
                                <path d="M9 7V5h6v2"></path>
                                <path d="M8 7v12h8V7"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="product-detail__grid">
                    <div>
                        <span>Price (Points)</span>
                        <strong>{{ selectedProduct.price }}</strong>
                    </div>
                    <div>
                        <span>Size</span>
                        <strong>{{ selectedProduct.size || '-' }}</strong>
                    </div>
                    <div>
                        <span>Product Category</span>
                        <strong>{{ selectedProduct.category || '-' }}</strong>
                    </div>
                </div>

                <div class="product-detail__section">
                    <span>Description</span>
                    <p>{{ selectedProduct.description || 'No description added.' }}</p>
                </div>

            </aside>
        </div>

        <div v-if="showOrderModal" class="order-modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
            <div class="order-modal__backdrop" @click="showOrderModal = false"></div>
            <div class="order-modal__panel">
                <h2 id="order-modal-title">Order in the app</h2>
                <label class="order-modal__select">
                    <span class="sr-only">Order type</span>
                    <select v-model="orderType" @change="loadOrderItems">
                        <option value="categories">Categories</option>
                        <option value="products">Products</option>
                    </select>
                </label>

                <div class="order-list" :aria-label="modalTitle">
                    <div v-if="!orderItems.length" class="order-list__empty">No {{ modalTitle.toLowerCase() }} found.</div>
                    <div v-for="(item, index) in orderItems" :key="typeof item === 'string' ? item : item.id" class="order-list__item">
                        <strong>{{ typeof item === 'string' ? item : item.name }}</strong>
                        <div class="order-list__controls">
                            <button type="button" :disabled="index === 0" aria-label="Move up" @click="moveOrderItem(index, -1)">
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="m7 14 5-5 5 5"></path>
                                </svg>
                            </button>
                            <button type="button" :disabled="index === orderItems.length - 1" aria-label="Move down" @click="moveOrderItem(index, 1)">
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="m7 10 5 5 5-5"></path>
                                </svg>
                            </button>
                            <span aria-hidden="true">::</span>
                        </div>
                    </div>
                </div>

                <div class="order-modal__footer">
                    <button type="button" class="product-form__secondary" @click="loadOrderItems">Undo</button>
                    <button type="button" class="products-action-button" @click="saveOrder">Save</button>
                </div>
            </div>
        </div>

        <div v-if="imageModal" class="product-image-modal" role="dialog" aria-modal="true" aria-label="Product image preview">
            <button type="button" class="product-image-modal__backdrop" aria-label="Close image preview" @click="closeImageModal"></button>
            <div class="product-image-modal__panel">
                <button type="button" class="product-image-modal__close" aria-label="Close image preview" @click="closeImageModal">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12"></path><path d="M18 6 6 18"></path></svg>
                </button>
                <img :src="imageModal.src" :alt="imageModal.alt" />
                <strong>{{ imageModal.alt }}</strong>
            </div>
        </div>
    </section>
</template>
