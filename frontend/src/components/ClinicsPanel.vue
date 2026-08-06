<script setup>
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { useClinicsStore } from '../stores/clinics'
import { useDashboardStore } from '../stores/dashboard'

const dashboard = useDashboardStore()
const clinicsStore = useClinicsStore()
const selectedClinic = computed(() => clinicsStore.selectedClinic)
const clinicsCount = computed(() => clinicsStore.clinics.length || dashboard.sectionMeta('clinics').count)
const activeTab = ref('sales')
const sidebarMode = ref('detail')
const formError = ref('')
const form = ref(blankForm())
const products = ref([])
const activityError = ref('')
const activityModal = ref({
    open: false,
    type: 'sales',
    item: null,
    search: '',
    form: blankActivityForm(),
})

function blankForm() {
    return {
        name: '',
        code: '',
        members: '',
        telephone: '',
        address: '',
    }
}

function blankActivityForm() {
    return {
        product_id: null,
        product_name: '',
        sku: '',
        customer_name: '',
        price: '',
        points: '',
        number: 1,
        transaction_date: '',
        redemption_code: '',
        details: '',
    }
}

const isFormOpen = computed(() => sidebarMode.value === 'add' || sidebarMode.value === 'edit')
const formTitle = computed(() => sidebarMode.value === 'edit' ? 'Edit clinic' : 'Add clinic')
const visibleRange = computed(() => clinicsStore.clinics.length ? `1- of ${clinicsStore.clinics.length} items` : '0 items')
const tabItems = computed(() => activeTab.value === 'sales' ? selectedClinic.value?.sales ?? [] : selectedClinic.value?.redemptions ?? [])
const activityModalTitle = computed(() => activityModal.value.type === 'sales' ? 'Edit sales transaction' : 'Edit redemption transaction')
const fillForm = (clinic = null) => {
    form.value = clinic ? {
        name: clinic.name ?? '',
        code: clinic.code ?? '',
        members: clinic.members ?? '',
        telephone: clinic.telephone ?? '',
        address: clinic.address ?? '',
    } : blankForm()
}

const closeForm = () => {
    sidebarMode.value = 'detail'
    formError.value = ''
}

const openAddForm = () => {
    fillForm()
    formError.value = ''
    sidebarMode.value = 'add'
}

const openEditForm = () => {
    if (!selectedClinic.value) {
        return
    }

    fillForm(selectedClinic.value)
    formError.value = ''
    sidebarMode.value = 'edit'
}

const selectClinic = (clinic) => {
    clinicsStore.selectClinic(clinic)
    closeForm()
}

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

const formatDateTimeInput = (date) => {
    if (!date) {
        return ''
    }

    return String(date).replace(' ', 'T').slice(0, 16)
}

const formatDateTimePayload = (date) => {
    if (!date) {
        return ''
    }

    return `${date.replace('T', ' ')}:00`
}

const parseDetails = (details) => {
    if (!details) {
        return {}
    }

    try {
        const parsed = JSON.parse(details)

        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch {
        return {}
    }
}

const loadProducts = async () => {
    if (products.value.length) {
        return
    }

    const response = await axios.get('/products')
    products.value = response.data
}

const findProduct = (item) => {
    return products.value.find((product) => product.id === item.product_id || product.name === item.product_name)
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

const exportClinics = () => {
    exportRows(
        clinicsStore.clinics,
        'clinics.csv',
        ['Name', 'Code', 'Members', 'Telephone', 'Address'],
        (clinic) => [clinic.name, clinic.code, clinic.members, clinic.telephone, clinic.address],
    )
}

const exportTab = () => {
    if (activeTab.value === 'sales') {
        exportRows(
            selectedClinic.value?.sales ?? [],
            'clinic-sales.csv',
            ['Product', 'Customer', 'Price', 'Number', 'Points', 'Sale date'],
            (sale) => [sale.product_name, sale.customer_name, sale.price, sale.number, sale.points, sale.sale_date],
        )

        return
    }

    exportRows(
        selectedClinic.value?.redemptions ?? [],
        'clinic-redemptions.csv',
        ['Code', 'Product', 'Customer', 'Price', 'Number', 'Points used', 'Redeemed at'],
        (redemption) => [redemption.redemption_code, redemption.product_name, redemption.customer_name, redemption.price, redemption.number, redemption.points_used, redemption.redeemed_at],
    )
}

const submitClinic = async () => {
    formError.value = ''

    const payload = {
        ...form.value,
        members: Number(form.value.members),
    }

    try {
        if (sidebarMode.value === 'edit' && selectedClinic.value) {
            await clinicsStore.updateClinic(selectedClinic.value, payload)
        } else {
            await clinicsStore.createClinic(payload)
        }

        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to save clinic.'
    }
}

const deleteSelectedClinic = async () => {
    if (!selectedClinic.value || !window.confirm(`Delete ${selectedClinic.value.name}?`)) {
        return
    }

    try {
        await clinicsStore.deleteClinic(selectedClinic.value)
        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to delete clinic.'
    }
}

const openActivityModal = async (type, item) => {
    const details = parseDetails(item.details)

    try {
        await loadProducts()
    } catch {
        products.value = []
    }

    const product = findProduct(item)

    activityError.value = ''
    activityModal.value = {
        open: true,
        type,
        item,
        search: '',
        form: {
            product_id: item.product_id,
            product_name: item.product_name ?? '',
            sku: details.sku ?? product?.sku ?? '',
            customer_name: item.customer_name ?? '',
            price: item.price ?? product?.price ?? (type === 'sales' ? item.points : item.points_used),
            points: type === 'sales' ? item.points : item.points_used,
            number: item.number ?? 1,
            transaction_date: formatDateTimeInput(type === 'sales' ? item.sale_date : item.redeemed_at),
            redemption_code: item.redemption_code ?? '',
            details: item.details ?? '',
        },
    }
}

const closeActivityModal = () => {
    activityError.value = ''
    activityModal.value = {
        open: false,
        type: 'sales',
        item: null,
        search: '',
        form: blankActivityForm(),
    }
}

const saveActivityModal = async () => {
    const current = activityModal.value

    activityError.value = ''

    try {
        if (current.type === 'sales') {
            await clinicsStore.updateSale(current.item, {
                number: Number(current.form.number),
            })
        } else {
            await clinicsStore.updateRedemption(current.item, {
                number: Number(current.form.number),
            })
        }

        closeActivityModal()
    } catch (error) {
        activityError.value = error.response?.data?.message ?? 'Unable to save transaction.'
    }
}

onMounted(() => {
    clinicsStore.fetchClinics()
})
</script>

<template>
    <section class="section-panel section-panel--clinics">
        <div class="clinics-heading">
            <div class="section-panel__header">
                <h1>Clinics</h1>
                <span>{{ clinicsCount }}</span>
                <span v-if="clinicsStore.loading" class="list-loader" role="status" aria-label="Loading clinics"></span>
            </div>

            <div class="clinics-heading__actions">
                <button type="button" class="dashboard-export clinics-export" @click="exportClinics">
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

        <div class="clinics-workspace">
            <div class="clinics-list">
                <div class="clinics-table">
                    <div class="clinics-table__head">
                        <span>Name</span>
                        <span>Code</span>
                        <span>Members</span>
                    </div>
                    <div v-if="clinicsStore.loading" class="clinics-table__row clinics-table__row--empty">
                        <span>Loading clinics...</span>
                        <span></span>
                        <span></span>
                    </div>
                    <div v-else-if="clinicsStore.error" class="clinics-table__row clinics-table__row--empty">
                        <span>Unable to load clinics.</span>
                        <span></span>
                        <span></span>
                    </div>
                    <div v-else-if="!clinicsStore.clinics.length" class="clinics-table__row clinics-table__row--empty">
                        <span>No clinics found.</span>
                        <span></span>
                        <span></span>
                    </div>
                    <template v-else>
                        <button
                            v-for="clinic in clinicsStore.clinics"
                            :key="clinic.id"
                            type="button"
                            class="clinics-table__row clinics-table__row--button"
                            :class="{ 'is-selected': selectedClinic?.id === clinic.id }"
                            @click="selectClinic(clinic)"
                        >
                            <strong>{{ clinic.name }}</strong>
                            <span>{{ clinic.code }}</span>
                            <span>{{ clinic.members }}</span>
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

            <aside v-if="isFormOpen" class="clinic-detail clinic-form-panel">
                <div class="clinic-detail__header">
                    <h2>{{ formTitle }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close form" @click="closeForm">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <form class="clinic-form" @submit.prevent="submitClinic">
                    <label>
                        <span>Name</span>
                        <input v-model="form.name" required type="text" />
                    </label>
                    <label>
                        <span>Code</span>
                        <input v-model="form.code" required type="text" />
                    </label>
                    <label>
                        <span>Members</span>
                        <input v-model="form.members" required min="0" step="1" type="number" />
                    </label>
                    <label>
                        <span>Telephone number</span>
                        <input v-model="form.telephone" type="text" />
                    </label>
                    <label>
                        <span>Address</span>
                        <textarea v-model="form.address" rows="5"></textarea>
                    </label>

                    <p v-if="formError" class="product-form__error">{{ formError }}</p>

                    <div class="product-form__footer">
                        <button type="button" class="product-form__secondary" @click="closeForm">Undo</button>
                        <button type="submit" class="products-action-button" :disabled="clinicsStore.saving">
                            {{ clinicsStore.saving ? 'Saving...' : 'Save' }}
                        </button>
                    </div>
                </form>
            </aside>

            <aside v-else-if="selectedClinic" class="clinic-detail">
                <div class="clinic-detail__header">
                    <div>
                        <h2>{{ selectedClinic.name }}</h2>
                        <small>Code: {{ selectedClinic.code }}</small>
                    </div>
                    <div class="product-detail__actions clinic-detail__actions">
                        <button type="button" class="product-detail__icon product-detail__icon--edit" aria-label="Edit clinic" @click="openEditForm">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 20h4l11-11-4-4L4 16v4Z"></path>
                                <path d="m13 7 4 4"></path>
                            </svg>
                        </button>
                        <button type="button" class="product-detail__icon product-detail__icon--delete" aria-label="Delete clinic" @click="deleteSelectedClinic">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M5 7h14"></path>
                                <path d="M9 7V5h6v2"></path>
                                <path d="M8 7v12h8V7"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="clinic-detail__grid">
                    <div>
                        <span>Members</span>
                        <strong>{{ selectedClinic.members }}</strong>
                    </div>
                    <div>
                        <span>Telephone Number</span>
                        <strong>{{ selectedClinic.telephone || '-' }}</strong>
                    </div>
                    <div>
                        <span>Address</span>
                        <strong>{{ selectedClinic.address || '-' }}</strong>
                    </div>
                </div>

                <div class="clinic-tabs">
                    <button type="button" :class="{ 'is-active': activeTab === 'sales' }" @click="activeTab = 'sales'">Sales</button>
                    <button type="button" :class="{ 'is-active': activeTab === 'redemptions' }" @click="activeTab = 'redemptions'">Redemptions</button>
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

                <div class="clinic-activity">
                    <article v-if="!tabItems.length" class="clinic-activity__card">
                        <p>No {{ activeTab }} found.</p>
                    </article>

                    <article v-for="item in tabItems" v-else :key="`${activeTab}-${item.id}`" class="clinic-activity__card">
                        <div class="clinic-activity__top">
                            <strong v-if="activeTab === 'sales'">+{{ item.points }} points</strong>
                            <strong v-else>Code: {{ item.redemption_code }}</strong>
                            <time>{{ formatDate(activeTab === 'sales' ? item.sale_date : item.redeemed_at) }}</time>
                        </div>
                        <p><b>Product:</b> {{ item.product_name }}</p>
                        <p v-if="activeTab === 'redemptions'"><b>Points used:</b> {{ item.points_used }} points</p>
                        <p><b>Customer:</b> {{ item.customer_name }}</p>
                        <a href="#" @click.prevent="openActivityModal(activeTab, item)">Edit</a>
                    </article>
                </div>
            </aside>
        </div>

        <div v-if="activityModal.open" class="activity-edit-modal" role="dialog" aria-modal="true" :aria-labelledby="`activity-edit-title-${activityModal.type}`">
            <div class="activity-edit-modal__backdrop" @click="closeActivityModal"></div>
            <form class="activity-edit-modal__panel" @submit.prevent="saveActivityModal">
                <div class="activity-edit-modal__header">
                    <h2 :id="`activity-edit-title-${activityModal.type}`">{{ activityModalTitle }}</h2>
                    <button type="button" class="activity-edit-modal__close" aria-label="Close transaction editor" @click="closeActivityModal">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <div class="activity-edit-table">
                    <div class="activity-edit-table__head">
                        <span>Name</span>
                        <span>SKU</span>
                        <span>Price</span>
                        <span>{{ activityModal.type === 'sales' ? 'Points' : 'Points Used' }}</span>
                        <span>Number</span>
                    </div>
                    <div class="activity-edit-table__row">
                        <span class="product-thumb"></span>
                        <strong>{{ activityModal.form.product_name }}</strong>
                        <span>{{ activityModal.form.sku || '-' }}</span>
                        <span>{{ activityModal.form.price }}</span>
                        <span>{{ activityModal.form.points }}</span>
                        <label>
                            <span class="sr-only">Number</span>
                            <input v-model="activityModal.form.number" required min="1" step="1" type="number" />
                        </label>
                    </div>
                </div>

                <div class="activity-edit-fields">
                    <label v-if="activityModal.type === 'redemptions'">
                        <span>Code</span>
                        <strong>{{ activityModal.form.redemption_code }}</strong>
                    </label>
                    <label>
                        <span>Customer</span>
                        <strong>{{ activityModal.form.customer_name }}</strong>
                    </label>
                    <label>
                        <span>Date</span>
                        <strong>{{ formatDate(activityModal.type === 'sales' ? activityModal.item.sale_date : activityModal.item.redeemed_at) }}</strong>
                    </label>
                </div>

                <p v-if="activityError" class="product-form__error">{{ activityError }}</p>

                <div class="activity-edit-modal__footer">
                    <button type="button" class="product-form__secondary" @click="closeActivityModal">
                        Undo
                    </button>
                    <button type="submit" class="products-action-button" :disabled="clinicsStore.saving">
                        {{ clinicsStore.saving ? 'Saving...' : 'Save' }}
                    </button>
                </div>
            </form>
        </div>
    </section>
</template>
