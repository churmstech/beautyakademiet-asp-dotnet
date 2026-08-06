<script setup>
import { computed, onMounted, ref } from 'vue'
import { useMessagesStore } from '../stores/messages'

const store = useMessagesStore()
const selectedMessage = computed(() => store.selectedMessage)
const formOpen = ref(false)
const formMode = ref('add')
const formError = ref('')
const form = ref({ title: '', text: '', link: '' })

const formatDate = (date) => date ? new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(date)).replace(',', ' |') : '-'

const selectMessage = (message) => {
    store.selectMessage(message)
    formOpen.value = false
}

const openAdd = () => {
    form.value = { title: '', text: '', link: '' }
    formMode.value = 'add'
    formError.value = ''
    formOpen.value = true
}

const openEdit = () => {
    if (!selectedMessage.value) return
    form.value = {
        title: selectedMessage.value.title ?? '',
        text: selectedMessage.value.text ?? '',
        link: selectedMessage.value.link ?? '',
    }
    formMode.value = 'edit'
    formError.value = ''
    formOpen.value = true
}

const saveMessage = async () => {
    try {
        if (formMode.value === 'edit') await store.updateMessage(selectedMessage.value, form.value)
        else await store.createMessage(form.value)
        formOpen.value = false
    } catch (error) {
        formError.value = error.response?.data?.message ?? 'Unable to save message.'
    }
}

const deleteMessage = async () => {
    if (!selectedMessage.value || !window.confirm(`Delete ${selectedMessage.value.title}?`)) return
    await store.deleteMessage(selectedMessage.value)
    formOpen.value = false
}

const exportMessages = () => {
    const rows = [['Title', 'Text', 'Link', 'Created'], ...store.messages.map((item) => [item.title, item.text, item.link, item.created_at])]
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    link.download = 'messages.csv'
    link.click()
    URL.revokeObjectURL(link.href)
}

onMounted(() => store.fetchMessages())
</script>

<template>
    <section class="section-panel section-panel--messages">
        <div class="messages-heading">
            <div class="section-panel__header">
                <h1>Messages</h1>
                <span>{{ store.messages.length }}</span>
                <span v-if="store.loading" class="list-loader" role="status" aria-label="Loading messages"></span>
            </div>
            <div class="messages-heading__actions">
                <button type="button" class="messages-export" aria-label="Export messages" @click="exportMessages">
                    <svg viewBox="0 0 24 24"><path d="M12 3v12"></path><path d="m8 7 4-4 4 4"></path><path d="M5 13v7h14v-7"></path></svg>
                </button>
                <button type="button" class="products-action-button" @click="openAdd"><span>Add</span><svg viewBox="0 0 24 24"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg></button>
            </div>
        </div>

        <div class="messages-workspace">
            <div class="messages-list">
                <div class="messages-table">
                    <div class="messages-table__head"><span>Title</span><span>Created on</span></div>
                    <div v-if="store.loading" class="messages-table__empty">Loading messages...</div>
                    <div v-else-if="store.error" class="messages-table__empty">Unable to load messages.</div>
                    <button
                        v-for="message in store.messages"
                        v-else
                        :key="message.id"
                        type="button"
                        class="messages-table__row"
                        :class="{ 'is-selected': selectedMessage?.id === message.id }"
                        @click="selectMessage(message)"
                    ><strong>{{ message.title }}</strong><span>{{ formatDate(message.created_at) }}</span></button>
                </div>
                <div class="clinics-pagination">
                    <div><span>Items per page:</span><button type="button">10</button></div>
                    <span>{{ store.messages.length ? `1- of ${store.messages.length} items` : '0 items' }}</span>
                </div>
            </div>

            <aside v-if="formOpen" class="message-detail message-form">
                <div class="message-detail__header"><h2>{{ formMode === 'edit' ? 'Edit message' : 'Add message' }}</h2></div>
                <form class="clinic-form" @submit.prevent="saveMessage">
                    <label><span>Title</span><input v-model="form.title" required type="text" /></label>
                    <label><span>Text</span><textarea v-model="form.text" rows="6"></textarea></label>
                    <label><span>Link to</span><input v-model="form.link" type="url" placeholder="https://..." /></label>
                    <p v-if="formError" class="product-form__error">{{ formError }}</p>
                    <div class="product-form__footer">
                        <button type="button" class="product-form__secondary" @click="formOpen = false">Undo</button>
                        <button type="submit" class="products-action-button" :disabled="store.saving">{{ store.saving ? 'Saving...' : 'Save' }}</button>
                    </div>
                </form>
            </aside>

            <aside v-else-if="selectedMessage" class="message-detail">
                <div class="message-detail__header">
                    <div><h2>{{ selectedMessage.title }}</h2><small>Created on: {{ formatDate(selectedMessage.created_at) }}</small></div>
                    <div class="product-detail__actions">
                        <button type="button" class="product-detail__icon product-detail__icon--edit" aria-label="Edit message" @click="openEdit"><svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16v4Z"></path><path d="m13 7 4 4"></path></svg></button>
                        <button type="button" class="product-detail__icon product-detail__icon--delete" aria-label="Delete message" @click="deleteMessage"><svg viewBox="0 0 24 24"><path d="M5 7h14"></path><path d="M9 7V5h6v2"></path><path d="M8 7v12h8V7"></path></svg></button>
                    </div>
                </div>
                <div class="message-detail__section"><span>Text</span><p>{{ selectedMessage.text || '-' }}</p></div>
                <div class="message-detail__section"><span>Link to</span><a v-if="selectedMessage.link" :href="selectedMessage.link" target="_blank" rel="noopener noreferrer">{{ selectedMessage.link }}</a><p v-else>-</p></div>
            </aside>
        </div>
    </section>
</template>
