<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useContentStore } from '../stores/content'

const contentStore = useContentStore()
const activeTab = ref('news')
const formOpen = ref(false)
const formMode = ref('add')
const formError = ref('')
const form = ref(blankForm())
const descriptionEditor = ref(null)
const imagePreview = ref('')
const documentEditor = ref(null)
const documentEditing = ref(false)
const documentError = ref('')

function blankForm() {
    return {
        title: '',
        description: '',
        imageFile: null,
        videoLink: '',
    }
}

const documentTabs = ['terms', 'personal-information']
const isDocumentTab = computed(() => documentTabs.includes(activeTab.value))
const activeDocument = computed(() => activeTab.value === 'terms' ? contentStore.termsAndConditions : contentStore.personalInformation)
const activeItems = computed(() => ({ news: contentStore.news, focus: contentStore.focus, videos: contentStore.videos })[activeTab.value] ?? [])
const activeSelected = computed(() => ({ news: contentStore.selectedNews, focus: contentStore.selectedFocus, videos: contentStore.selectedVideo })[activeTab.value] ?? null)
const activeCount = computed(() => activeItems.value.length)
const activeLabel = computed(() => ({ news: 'News', focus: 'Focus', videos: 'Videos' })[activeTab.value])
const activeSingularLabel = computed(() => ({ news: 'News item', focus: 'Focus item', videos: 'Video' })[activeTab.value])
const formTitle = computed(() => `${formMode.value === 'edit' ? 'Edit' : 'Add'} ${activeSingularLabel.value}`)
const visibleRange = computed(() => activeItems.value.length ? `1- of ${activeItems.value.length} items` : '0 items')

const plainDescription = (description) => {
    const element = document.createElement('div')
    element.innerHTML = description ?? ''

    return element.textContent?.trim() || 'No description added.'
}
const itemDate = (item) => {
    if (!item?.created_at) {
        return '-'
    }

    return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(item.created_at)).replace(',', ' |')
}

const selectItem = (item) => {
    if (activeTab.value === 'news') {
        contentStore.selectNews(item)
    } else if (activeTab.value === 'focus') {
        contentStore.selectFocus(item)
    } else {
        contentStore.selectVideo(item)
    }

    formOpen.value = false
}

const openAddForm = () => {
    form.value = blankForm()
    imagePreview.value = ''
    formMode.value = 'add'
    formError.value = ''
    formOpen.value = true
    nextTick(syncDescriptionEditor)
}

const openEditForm = () => {
    if (!activeSelected.value) {
        return
    }

    form.value = {
        title: activeSelected.value.title ?? '',
        description: activeSelected.value.description ?? '',
        imageFile: null,
        videoLink: activeSelected.value.video_link ?? '',
    }
    imagePreview.value = activeSelected.value.image ?? ''
    formMode.value = 'edit'
    formError.value = ''
    formOpen.value = true
    nextTick(syncDescriptionEditor)
}

const syncDescriptionEditor = () => {
    if (descriptionEditor.value) {
        descriptionEditor.value.innerHTML = form.value.description
    }
}

const updateDescription = () => {
    form.value.description = descriptionEditor.value?.innerHTML ?? ''
}

const applyEditorCommand = (command, value = null) => {
    descriptionEditor.value?.focus()
    document.execCommand(command, false, value)
    updateDescription()
}

const changeParagraphStyle = (event) => {
    applyEditorCommand('formatBlock', event.target.value)
    event.target.value = 'p'
}

const applyDocumentCommand = (command, value = null) => {
    if (!documentEditing.value) {
        return
    }

    documentEditor.value?.focus()
    document.execCommand(command, false, value)
}

const changeDocumentParagraphStyle = (event) => {
    applyDocumentCommand('formatBlock', event.target.value)
    event.target.value = 'p'
}

const toggleDocumentEdit = async () => {
    documentError.value = ''

    if (!documentEditing.value) {
        documentEditing.value = true
        await nextTick()
        documentEditor.value?.focus()
        return
    }

    const content = documentEditor.value?.innerHTML?.trim() ?? ''

    if (!content) {
        documentError.value = 'Content is required.'
        return
    }

    try {
        if (activeTab.value === 'terms') {
            await contentStore.updateTermsAndConditions(content)
        } else {
            await contentStore.updatePersonalInformation(content)
        }

        documentEditing.value = false
    } catch (error) {
        documentError.value = error.response?.data?.message ?? 'Unable to save the content.'
    }
}

const selectImage = (event) => {
    const file = event.target.files?.[0] ?? null

    if (file && !file.type.startsWith('image/')) {
        formError.value = 'Please select an image file.'
        event.target.value = ''
        return
    }

    if (imagePreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview.value)
    }

    form.value.imageFile = file
    imagePreview.value = file ? URL.createObjectURL(file) : (activeSelected.value?.image ?? '')
    formError.value = ''
}

const closeForm = () => {
    if (imagePreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview.value)
    }

    formOpen.value = false
    formError.value = ''
}

const submitContent = async () => {
    formError.value = ''

    updateDescription()

    const payload = new FormData()
    payload.append('title', form.value.title)
    payload.append('description', form.value.description)

    if (form.value.imageFile) {
        payload.append('image', form.value.imageFile)
    }

    if (activeTab.value === 'videos') {
        payload.append('video_link', form.value.videoLink)
    }

    try {
        if (activeTab.value === 'news') {
            if (formMode.value === 'edit' && activeSelected.value) {
                await contentStore.updateNews(activeSelected.value, payload)
            } else {
                await contentStore.createNews(payload)
            }
        } else if (activeTab.value === 'focus') {
            if (formMode.value === 'edit' && activeSelected.value) {
                await contentStore.updateFocus(activeSelected.value, payload)
            } else {
                await contentStore.createFocus(payload)
            }
        } else if (formMode.value === 'edit' && activeSelected.value) {
            await contentStore.updateVideo(activeSelected.value, payload)
        } else {
            await contentStore.createVideo(payload)
        }

        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? `Unable to save ${activeLabel.value.toLowerCase()} item.`
    }
}

const deleteSelectedItem = async () => {
    if (!activeSelected.value || !window.confirm(`Delete ${activeSelected.value.title}?`)) {
        return
    }

    try {
        if (activeTab.value === 'news') {
            await contentStore.deleteNews(activeSelected.value)
        } else if (activeTab.value === 'focus') {
            await contentStore.deleteFocus(activeSelected.value)
        } else {
            await contentStore.deleteVideo(activeSelected.value)
        }

        closeForm()
    } catch (error) {
        formError.value = error.response?.data?.message ?? `Unable to delete ${activeLabel.value.toLowerCase()} item.`
    }
}

const exportExcel = () => {
    const rows = activeItems.value
    const html = `
        <table>
            <thead>
                <tr>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Image</th>
                    <th>Video link</th>
                    <th>Created</th>
                </tr>
            </thead>
            <tbody>
                ${rows.map((item) => `
                    <tr>
                        <td>${item.title ?? ''}</td>
                        <td>${item.description ?? ''}</td>
                        <td>${item.image ?? ''}</td>
                        <td>${item.video_link ?? ''}</td>
                        <td>${item.created_at ?? ''}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' })
    const link = document.createElement('a')

    link.href = URL.createObjectURL(blob)
    link.download = `${activeTab.value}.xls`
    link.click()
    URL.revokeObjectURL(link.href)
}

const switchTab = (tab) => {
    activeTab.value = tab
    formOpen.value = false
    formMode.value = 'add'
    documentEditing.value = false
    documentError.value = ''
}

onMounted(() => {
    contentStore.fetchNews()
    contentStore.fetchFocus()
    contentStore.fetchVideos()
    contentStore.fetchTermsAndConditions()
    contentStore.fetchPersonalInformation()
})
</script>

<template>
    <section class="section-panel section-panel--content">
        <div class="content-heading" :class="{ 'content-heading--document': isDocumentTab }">
            <div class="section-panel__header">
                <h1>Content</h1>
                <span v-if="!isDocumentTab">{{ activeCount }}</span>
                <span v-if="!isDocumentTab && contentStore.loading" class="list-loader" role="status" aria-label="Loading content"></span>
            </div>

            <div v-if="isDocumentTab" class="content-heading__actions">
                <button
                    type="button"
                    class="products-action-button content-document__edit"
                    :disabled="contentStore.saving"
                    @click="toggleDocumentEdit"
                >{{ contentStore.saving ? 'Saving...' : (documentEditing ? 'Save' : 'Edit') }}</button>
            </div>
            <div v-else class="content-heading__actions">
                <button type="button" class="dashboard-export clinics-export" @click="exportExcel">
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

        <div class="content-tabs" :class="{ 'content-tabs--document': isDocumentTab }">
            <button type="button" :class="{ 'is-active': activeTab === 'news' }" @click="switchTab('news')">News</button>
            <button type="button" :class="{ 'is-active': activeTab === 'focus' }" @click="switchTab('focus')">Focus</button>
            <button type="button" :class="{ 'is-active': activeTab === 'videos' }" @click="switchTab('videos')">Videos</button>
            <button type="button" :class="{ 'is-active': activeTab === 'terms' }" @click="switchTab('terms')">Terms and Conditions</button>
            <button type="button" :class="{ 'is-active': activeTab === 'personal-information' }" @click="switchTab('personal-information')">Personal information</button>
        </div>

        <div v-if="isDocumentTab" class="content-document">
            <div class="content-editor content-document__editor">
                <div class="content-editor__menu" aria-hidden="true">
                    <span>File</span>
                    <span>Edit</span>
                    <span>View</span>
                    <span>Insert</span>
                    <span>Format</span>
                    <span>Tools</span>
                </div>
                <div class="content-editor__toolbar">
                    <button type="button" title="Undo" :disabled="!documentEditing" @click="applyDocumentCommand('undo')">↶</button>
                    <button type="button" title="Redo" :disabled="!documentEditing" @click="applyDocumentCommand('redo')">↷</button>
                    <select aria-label="Paragraph style" :disabled="!documentEditing" @change="changeDocumentParagraphStyle">
                        <option value="p">Paragraph</option>
                        <option value="h2">Heading 2</option>
                        <option value="h3">Heading 3</option>
                    </select>
                    <button type="button" title="Bold" class="content-editor__bold" :disabled="!documentEditing" @click="applyDocumentCommand('bold')">B</button>
                    <button type="button" title="Italic" class="content-editor__italic" :disabled="!documentEditing" @click="applyDocumentCommand('italic')">I</button>
                    <button type="button" title="Align left" :disabled="!documentEditing" @click="applyDocumentCommand('justifyLeft')">☰</button>
                    <button type="button" title="Align center" :disabled="!documentEditing" @click="applyDocumentCommand('justifyCenter')">≡</button>
                    <button type="button" title="Align right" :disabled="!documentEditing" @click="applyDocumentCommand('justifyRight')">☷</button>
                    <button type="button" title="Bulleted list" :disabled="!documentEditing" @click="applyDocumentCommand('insertUnorderedList')">•≡</button>
                    <button type="button" title="Numbered list" :disabled="!documentEditing" @click="applyDocumentCommand('insertOrderedList')">1≡</button>
                </div>
                <div
                    ref="documentEditor"
                    class="content-editor__body content-document__body"
                    :class="{ 'is-editing': documentEditing }"
                    :contenteditable="documentEditing"
                    role="textbox"
                    aria-label="Document content"
                    aria-multiline="true"
                    v-html="activeDocument?.content ?? ''"
                ></div>
            </div>
            <p v-if="documentError" class="product-form__error">{{ documentError }}</p>
        </div>

        <div v-else class="content-workspace">
            <div class="content-list">
                <div class="content-table">
                    <div class="content-table__head">
                        <span>Title</span>
                        <span>Created</span>
                    </div>
                    <div v-if="contentStore.loading" class="content-table__row content-table__row--empty">
                        <span>Loading {{ activeLabel.toLowerCase() }}...</span>
                        <span></span>
                    </div>
                    <div v-else-if="contentStore.error" class="content-table__row content-table__row--empty">
                        <span>Unable to load {{ activeLabel.toLowerCase() }}.</span>
                        <span></span>
                    </div>
                    <div v-else-if="!activeItems.length" class="content-table__row content-table__row--empty">
                        <span>No {{ activeLabel.toLowerCase() }} found.</span>
                        <span></span>
                    </div>
                    <template v-else>
                        <button
                            v-for="item in activeItems"
                            :key="`${activeTab}-${item.id}`"
                            type="button"
                            class="content-table__row content-table__row--button"
                            :class="{ 'is-selected': activeSelected?.id === item.id }"
                            @click="selectItem(item)"
                        >
                            <div class="content-title">
                                <img v-if="item.image" class="content-thumb content-thumb--image" :src="item.image" alt="" />
                                <span v-else class="content-thumb"></span>
                                <div>
                                    <strong>{{ item.title }}</strong>
                                    <small>{{ plainDescription(item.description) }}</small>
                                </div>
                            </div>
                            <span>{{ itemDate(item) }}</span>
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

            <aside v-if="formOpen" class="content-detail content-form-panel">
                <div class="content-detail__header">
                    <h2>{{ formTitle }}</h2>
                    <button type="button" class="product-form__close" aria-label="Close form" @click="closeForm">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12"></path>
                            <path d="M18 6 6 18"></path>
                        </svg>
                    </button>
                </div>

                <form class="clinic-form" @submit.prevent="submitContent">
                    <label>
                        <span>Title</span>
                        <input v-model="form.title" required type="text" />
                    </label>
                    <div class="content-editor-field">
                        <span>Description</span>
                        <div class="content-editor">
                            <div class="content-editor__menu" aria-hidden="true">
                                <span>File</span>
                                <span>Edit</span>
                                <span>View</span>
                                <span>Insert</span>
                                <span>Format</span>
                                <span>Tools</span>
                            </div>
                            <div class="content-editor__toolbar">
                                <button type="button" title="Undo" @click="applyEditorCommand('undo')">↶</button>
                                <button type="button" title="Redo" @click="applyEditorCommand('redo')">↷</button>
                                <select aria-label="Paragraph style" @change="changeParagraphStyle">
                                    <option value="p">Paragraph</option>
                                    <option value="h2">Heading 2</option>
                                    <option value="h3">Heading 3</option>
                                </select>
                                <button type="button" title="Bold" class="content-editor__bold" @click="applyEditorCommand('bold')">B</button>
                                <button type="button" title="Italic" class="content-editor__italic" @click="applyEditorCommand('italic')">I</button>
                                <button type="button" title="Align left" @click="applyEditorCommand('justifyLeft')">☰</button>
                                <button type="button" title="Align center" @click="applyEditorCommand('justifyCenter')">≡</button>
                                <button type="button" title="Align right" @click="applyEditorCommand('justifyRight')">☷</button>
                                <button type="button" title="Bulleted list" @click="applyEditorCommand('insertUnorderedList')">•≡</button>
                                <button type="button" title="Numbered list" @click="applyEditorCommand('insertOrderedList')">1≡</button>
                            </div>
                            <div
                                ref="descriptionEditor"
                                class="content-editor__body"
                                contenteditable="true"
                                role="textbox"
                                aria-label="Description"
                                aria-multiline="true"
                                @input="updateDescription"
                            ></div>
                        </div>
                    </div>
                    <label class="content-image-field">
                        <span>{{ activeTab === 'videos' ? 'Video thumbnail' : 'Image' }}</span>
                        <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" @change="selectImage" />
                        <small>JPG, PNG, GIF or WEBP. Maximum 5 MB.</small>
                    </label>
                    <label v-if="activeTab === 'videos'">
                        <span>Video Link</span>
                        <input v-model="form.videoLink" type="url" placeholder="https://www.youtube.com/watch?v=..." />
                    </label>
                    <img v-if="imagePreview" class="content-form__preview" :src="imagePreview" alt="Selected image preview" />

                    <p v-if="formError" class="product-form__error">{{ formError }}</p>

                    <div class="product-form__footer">
                        <button type="button" class="product-form__secondary" @click="closeForm">Undo</button>
                        <button type="submit" class="products-action-button" :disabled="contentStore.saving">
                            {{ contentStore.saving ? 'Saving...' : 'Save' }}
                        </button>
                    </div>
                </form>
            </aside>

            <aside v-else-if="activeSelected" class="content-detail">
                <div class="content-detail__header">
                    <div>
                        <h2>{{ activeSelected.title }}</h2>
                        <small>Posted on: {{ itemDate(activeSelected) }}</small>
                    </div>
                    <div class="product-detail__actions content-detail__actions">
                        <button type="button" class="product-detail__icon product-detail__icon--edit" aria-label="Edit content item" @click="openEditForm">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 20h4l11-11-4-4L4 16v4Z"></path>
                                <path d="m13 7 4 4"></path>
                            </svg>
                        </button>
                        <button type="button" class="product-detail__icon product-detail__icon--delete" aria-label="Delete content item" @click="deleteSelectedItem">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M5 7h14"></path>
                                <path d="M9 7V5h6v2"></path>
                                <path d="M8 7v12h8V7"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="content-detail__section">
                    <span>Picture</span>
                    <img
                        v-if="activeSelected.image"
                        class="content-detail__image"
                        :src="activeSelected.image"
                        :alt="`${activeSelected.title} illustration`"
                    />
                    <span v-else>-</span>
                </div>
                <div class="content-detail__section">
                    <span>Description</span>
                    <div
                        v-if="activeSelected.description"
                        class="content-detail__description"
                        v-html="activeSelected.description"
                    ></div>
                    <p v-else>No description added.</p>
                </div>
                <div class="content-detail__grid">
                    <div v-if="activeTab === 'videos'">
                        <span>Video Link</span>
                        <a
                            v-if="activeSelected.video_link"
                            class="content-detail__link"
                            :href="activeSelected.video_link"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ activeSelected.video_link }}</a>
                        <strong v-else>-</strong>
                    </div>
                    <div>
                        <span>Created</span>
                        <strong>{{ itemDate(activeSelected) }}</strong>
                    </div>
                </div>
            </aside>
        </div>
    </section>
</template>
