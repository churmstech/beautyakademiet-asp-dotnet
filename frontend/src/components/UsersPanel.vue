<script setup>
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { useDashboardStore } from '../stores/dashboard'
import { useUsersStore } from '../stores/users'

const dashboard = useDashboardStore()
const usersStore = useUsersStore()
const selectedUser = computed(() => usersStore.selectedUser)
const usersCount = computed(() => usersStore.users.length || dashboard.sectionMeta('users').count)
const activeTab = ref('earned')
const sidebarMode = ref('detail')
const formError = ref('')
const clinics = ref([])
const form = ref(blankForm())
const pointsModalOpen = ref(false)
const pointsModalMode = ref('add')
const products = ref([])
const productsLoading = ref(false)
const productSearch = ref('')
const selectedProductIds = ref([])
const productQuantities = ref({})
const pointsError = ref('')

function blankForm() {
    return {
        name: '',
        email: '',
        points: 0,
        preferred_clinic_id: '',
        avatar: '',
    }
}

const isFormOpen = computed(() => sidebarMode.value === 'add' || sidebarMode.value === 'edit')
const formTitle = computed(() => sidebarMode.value === 'edit' ? 'Edit user' : 'Add user')
const visibleRange = computed(() => usersStore.users.length ? `1- of ${usersStore.users.length} items` : '0 items')
const filteredProducts = computed(() => {
    const query = productSearch.value.trim().toLowerCase()

    if (!query) {
        return products.value
    }

    return products.value.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(query))
})
const totalPoints = computed(() => selectedProductIds.value.reduce((total, productId) => {
    const product = products.value.find((item) => item.id === productId)
    const quantity = Math.max(1, Number(productQuantities.value[productId]) || 1)

    return total + Math.round(Number(product?.price ?? 0) * quantity)
}, 0))
const tabItems = computed(() => {
    if (!selectedUser.value) {
        return []
    }

    if (activeTab.value === 'earned') {
        return selectedUser.value.earned_points ?? []
    }

    if (activeTab.value === 'used') {
        return selectedUser.value.used_points ?? []
    }

    return [
        ...(selectedUser.value.earned_points ?? []).map((item) => ({ ...item, log_type: 'earned' })),
        ...(selectedUser.value.used_points ?? []).map((item) => ({ ...item, log_type: 'used' })),
    ].sort((a, b) => new Date(b.earned_at ?? b.used_at) - new Date(a.earned_at ?? a.used_at))
})

const clinicName = (clinic) => clinic?.name ?? '-'
const preferredClinicName = (user) => clinicName(user.preferred_clinic)

const formatDate = (date) => {
    if (!date) {
        return '-'
    }

    return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(date)).replace(',', ' |')
}

const fillForm = (user = null) => {
    form.value = user ? {
        name: user.name ?? '',
        email: user.email ?? '',
        points: user.points ?? 0,
        preferred_clinic_id: user.preferred_clinic_id ?? '',
        avatar: user.avatar ?? '',
    } : blankForm()
}

const loadClinics = async () => {
    if (clinics.value.length) {
        return
    }

    const response = await axios.get('/clinics')
    clinics.value = response.data
}

const loadProducts = async () => {
    if (products.value.length) {
        return
    }

    productsLoading.value = true

    try {
        const response = await axios.get('/products')
        products.value = response.data
    } finally {
        productsLoading.value = false
    }
}

const openPointsModal = async (mode = 'add') => {
    if (!selectedUser.value) {
        return
    }

    pointsModalOpen.value = true
    pointsModalMode.value = mode
    productSearch.value = ''
    selectedProductIds.value = []
    productQuantities.value = {}
    pointsError.value = ''

    try {
        await loadProducts()
    } catch (error) {
        pointsError.value = error.response?.data?.message ?? 'Unable to load products.'
    }
}

const closePointsModal = () => {
    pointsModalOpen.value = false
    pointsError.value = ''
}

const setDefaultQuantity = (productId) => {
    if (selectedProductIds.value.includes(productId) && !productQuantities.value[productId]) {
        productQuantities.value[productId] = 1
    }
}

const submitPoints = async () => {
    if (!selectedProductIds.value.length || !selectedUser.value) {
        pointsError.value = 'Select at least one product.'
        return
    }

    const items = selectedProductIds.value.map((productId) => ({
        product_id: productId,
        quantity: Math.max(1, Number(productQuantities.value[productId]) || 1),
    }))

    if (pointsModalMode.value === 'redeem' && totalPoints.value > selectedUser.value.points) {
        pointsError.value = `This user only has ${selectedUser.value.points} points available.`
        return
    }

    try {
        if (pointsModalMode.value === 'redeem') {
            await usersStore.redeemPoints(selectedUser.value, items)
            activeTab.value = 'used'
        } else {
            await usersStore.addEarnedPoints(selectedUser.value, items)
            activeTab.value = 'earned'
        }

        closePointsModal()
    } catch (error) {
        pointsError.value = error.response?.data?.errors?.items?.[0]
            ?? error.response?.data?.message
            ?? `Unable to ${pointsModalMode.value === 'redeem' ? 'redeem' : 'add'} points.`
    }
}

const closeForm = () => {
    sidebarMode.value = 'detail'
    formError.value = ''
}

const openAddForm = async () => {
    await loadClinics()
    fillForm()
    formError.value = ''
    sidebarMode.value = 'add'
}

const openEditForm = async () => {
    if (!selectedUser.value) {
        return
    }

    await loadClinics()
    fillForm(selectedUser.value)
    formError.value = ''
    sidebarMode.value = 'edit'
}

const selectUser = (user) => {
    usersStore.selectUser(user)
    closeForm()
}

const exportRows = (rows, filename, headers, mapper) => {
    const csv = [headers, ...rows.map(mapper)]
        .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
        .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')

    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
    URL.revokeObjectURL(link.href)
}

const exportUsers = () => {
    exportRows(
        usersStore.users,
        'users.csv',
        ['Name', 'Email', 'Points', 'Preferred clinic'],
        (user) => [user.name, user.email, user.points, preferredClinicName(user)],
    )
}

const exportTab = () => {
    exportRows(
        tabItems.value,
        `user-${activeTab.value}.csv`,
        ['Type', 'Product', 'Customer', 'Clinic', 'Points', 'Date'],
        (item) => [
            item.log_type ?? (activeTab.value === 'used' ? 'used' : 'earned'),
            item.product_name,
            item.customer_name,
            clinicName(item.clinic),
            item.points ?? item.points_used,
            item.earned_at ?? item.used_at,
        ],
    )
}

const submitUser = async () => {
    formError.value = ''

    const payload = {
        ...form.value,
        points: Number(form.value.points),
        preferred_clinic_id: form.value.preferred_clinic_id || null,
    }

    try {
        if (sidebarMode.value === 'edit' && selectedUser.value) {
            await usersStore.updateUser(selectedUser.value, payload)
        } else {
            await usersStore.createUser(payload)
        }

        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to save user.'
    }
}

const deleteSelectedUser = async () => {
    if (!selectedUser.value || !window.confirm(`Delete ${selectedUser.value.name}?`)) {
        return
    }

    try {
        await usersStore.deleteUser(selectedUser.value)
        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to delete user.'
    }
}

onMounted(() => {
    usersStore.fetchUsers()
    loadClinics()
})
</script>

<template>
    <section class="section-panel section-panel--users">
        <div class="users-heading">
            <div class="section-panel__header">
                <h1>Users</h1>
                <span>{{ usersCount }}</span>
                <span v-if="usersStore.loading" class="list-loader" role="status" aria-label="Loading users"></span>
            </div>

            <div class="users-heading__actions">
                <button type="button" class="dashboard-export clinics-export" @click="exportUsers">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v12"></path>
                        <path d="m8 7 4-4 4 4"></path>
                        <path d="M5 13v7h14v-7"></path>
                    </svg>
                    <span>Export</span>
                    <svg class="clinics-chevron" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m7 10 5 5 5-5"></path>
                    </svg>
                </button>
                <button type="button" class="products-action-button" @click="openAddForm">
                    <span>Add</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 5v14"></path>
                        <path d="M5 12h14"></path>
                    </svg>
                </button>
            </div>
        </div>

        <div class="users-workspace">
            <div class="users-list">
                <div class="users-table">
                    <div class="users-table__head">
                        <span>Name</span>
                        <span>Points</span>
                        <span>Preferred clinic</span>
                    </div>
                    <div v-if="usersStore.loading" class="users-table__row users-table__row--empty">
                        <span>Loading users...</span>
                        <span></span>
                        <span></span>
                    </div>
                    <div v-else-if="usersStore.error" class="users-table__row users-table__row--empty">
                        <span>Unable to load users.</span>
                        <span></span>
                        <span></span>
                    </div>
                    <div v-else-if="!usersStore.users.length" class="users-table__row users-table__row--empty">
                        <span>No users found.</span>
                        <span></span>
                        <span></span>
                    </div>
                    <template v-else>
                        <button
                            v-for="user in usersStore.users"
                            :key="user.id"
                            type="button"
                            class="users-table__row users-table__row--button"
                            :class="{ 'is-selected': selectedUser?.id === user.id }"
                            @click="selectUser(user)"
                        >
                            <div class="user-name">
                                <span class="user-avatar"></span>
                                <div>
                                    <strong>{{ user.name }}</strong>
                                    <small>{{ user.email }}</small>
                                </div>
                            </div>
                            <span>{{ user.points }}</span>
                            <span>{{ preferredClinicName(user) }}</span>
                        </button>
                    </template>
                </div>

                <div class="clinics-pagination">
                    <div>
                        <span>Items per page:</span>
                        <button type="button">10</button>
                    </div>
                    <span>{{ visibleRange }}</span>
                    <div class="clinics-pagination__arrows">
                        <button type="button" aria-label="Previous page">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="m15 18-6-6 6-6"></path>
                            </svg>
                        </button>
                        <button type="button" aria-label="Next page">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="m9 18 6-6-6-6"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            <aside v-if="isFormOpen" class="user-detail user-form-panel">
                <div class="user-detail__header">
                    <h2>{{ formTitle }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close form" @click="closeForm">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <form class="clinic-form" @submit.prevent="submitUser">
                    <label>
                        <span>Name</span>
                        <input v-model="form.name" required type="text" />
                    </label>
                    <label>
                        <span>Email</span>
                        <input v-model="form.email" required type="email" />
                    </label>
                    <label>
                        <span>Points</span>
                        <input v-model="form.points" required min="0" step="1" type="number" />
                    </label>
                    <label>
                        <span>Preferred clinic</span>
                        <select v-model="form.preferred_clinic_id">
                            <option value="">Select</option>
                            <option v-for="clinic in clinics" :key="clinic.id" :value="clinic.id">
                                {{ clinic.name }}
                            </option>
                        </select>
                    </label>
                    <label>
                        <span>Avatar path</span>
                        <input v-model="form.avatar" type="text" />
                    </label>

                    <p v-if="formError" class="product-form__error">{{ formError }}</p>

                    <div class="product-form__footer">
                        <button type="button" class="product-form__secondary" @click="closeForm">Undo</button>
                        <button type="submit" class="products-action-button" :disabled="usersStore.saving">
                            {{ usersStore.saving ? 'Saving...' : 'Save' }}
                        </button>
                    </div>
                </form>
            </aside>

            <aside v-else-if="selectedUser" class="user-detail">
                <div class="user-detail__header">
                    <div class="user-name">
                        <span class="user-avatar"></span>
                        <div>
                            <h2>{{ selectedUser.name }}</h2>
                            <small>{{ selectedUser.email }}</small>
                        </div>
                    </div>
                    <div class="product-detail__actions user-detail__actions">
                        <button type="button" class="product-detail__icon product-detail__icon--edit" aria-label="Edit user" @click="openEditForm">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 20h4l11-11-4-4L4 16v4Z"></path>
                                <path d="m13 7 4 4"></path>
                            </svg>
                        </button>
                        <button type="button" class="product-detail__icon product-detail__icon--delete" aria-label="Delete user" @click="deleteSelectedUser">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M5 7h14"></path>
                                <path d="M9 7V5h6v2"></path>
                                <path d="M8 7v12h8V7"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="user-points">
                    <strong>{{ selectedUser.points }}</strong>
                    <span>Points</span>
                    <button type="button" @click="openPointsModal('add')">Add point</button>
                    <button type="button" @click="openPointsModal('redeem')">Redeem point</button>
                </div>

                <div class="user-clinic">{{ preferredClinicName(selectedUser) }}</div>

                <div class="clinic-tabs user-tabs">
                    <button type="button" :class="{ 'is-active': activeTab === 'earned' }" @click="activeTab = 'earned'">Earned points</button>
                    <button type="button" :class="{ 'is-active': activeTab === 'used' }" @click="activeTab = 'used'">Points used</button>
                    <button type="button" :class="{ 'is-active': activeTab === 'logs' }" @click="activeTab = 'logs'">Logs</button>
                    <button type="button" class="dashboard-export clinics-export clinic-tabs__export" @click="exportTab">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M12 3v12"></path>
                            <path d="m8 7 4-4 4 4"></path>
                            <path d="M5 13v7h14v-7"></path>
                        </svg>
                        <span>Export</span>
                        <svg class="clinics-chevron" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m7 10 5 5 5-5"></path>
                        </svg>
                    </button>
                </div>

                <div class="clinic-activity user-activity">
                    <article v-if="!tabItems.length" class="clinic-activity__card">
                        <p>No {{ activeTab === 'used' ? 'used points' : activeTab }} found.</p>
                    </article>
                    <article v-for="item in tabItems" v-else :key="`${activeTab}-${item.id}-${item.log_type ?? ''}`" class="clinic-activity__card">
                        <div class="clinic-activity__top">
                            <strong>{{ item.points ? '+' : '-' }}{{ item.points ?? item.points_used }} points</strong>
                            <time>{{ formatDate(item.earned_at ?? item.used_at) }}</time>
                        </div>
                        <p><b>Product:</b> {{ item.product_name }}</p>
                        <p><b>Customer:</b> {{ item.customer_name }}</p>
                        <p><b>Clinic:</b> {{ clinicName(item.clinic) }}</p>
                    </article>
                </div>
            </aside>
        </div>

        <div v-if="pointsModalOpen" class="user-points-modal" role="dialog" aria-modal="true" aria-labelledby="points-modal-title">
            <button type="button" class="user-points-modal__backdrop" aria-label="Close points modal" @click="closePointsModal"></button>
            <div class="user-points-modal__panel">
                <div class="user-points-modal__header">
                    <h2 id="points-modal-title">{{ pointsModalMode === 'redeem' ? 'Redeem point' : 'Add points' }}</h2>
                    <button type="button" class="activity-edit-modal__close" aria-label="Close" @click="closePointsModal">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <label class="user-points-modal__search">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="11" cy="11" r="7"></circle>
                        <path d="m16 16 4 4"></path>
                    </svg>
                    <input v-model="productSearch" type="search" placeholder="Search product name or SKU" />
                </label>

                <div class="user-points-products">
                    <div class="user-points-products__head">
                        <span>Name</span>
                        <span>SKU</span>
                        <span>Price (Points)</span>
                        <span>Number</span>
                    </div>
                    <div v-if="productsLoading" class="user-points-products__empty">Loading products...</div>
                    <div v-else-if="!filteredProducts.length" class="user-points-products__empty">No products found.</div>
                    <label v-for="product in filteredProducts" v-else :key="product.id" class="user-points-products__row">
                        <div class="user-points-products__name">
                            <input
                                v-model="selectedProductIds"
                                type="checkbox"
                                :value="product.id"
                                @change="setDefaultQuantity(product.id)"
                            />
                            <img v-if="product.image" :src="product.image" alt="" />
                            <span v-else class="product-thumb"></span>
                            <div>
                                <strong>{{ product.name }}</strong>
                                <small>{{ product.size || '-' }}</small>
                            </div>
                        </div>
                        <span>{{ product.sku }}</span>
                        <span>{{ Math.round(Number(product.price)) }}</span>
                        <input
                            v-model.number="productQuantities[product.id]"
                            class="user-points-products__quantity"
                            type="number"
                            min="1"
                            max="999"
                            :disabled="!selectedProductIds.includes(product.id)"
                        />
                    </label>
                </div>

                <div class="user-points-modal__summary">
                    <span v-if="pointsModalMode === 'redeem'">Points available: <strong>{{ selectedUser?.points ?? 0 }} Points</strong></span>
                    <span>Total points: <strong>{{ totalPoints }} Points</strong></span>
                </div>
                <p v-if="pointsError" class="product-form__error">{{ pointsError }}</p>

                <div class="user-points-modal__footer">
                    <button type="button" class="product-form__secondary" @click="closePointsModal">Undo</button>
                    <button type="button" class="products-action-button" :disabled="usersStore.saving" @click="submitPoints">
                        {{ usersStore.saving ? 'Saving...' : (pointsModalMode === 'redeem' ? 'Redeem' : 'Add') }}
                    </button>
                </div>
            </div>
        </div>
    </section>
</template>
