import { defineStore } from 'pinia'
import axios from 'axios'

export const useClinicsStore = defineStore('clinics', {
    state: () => ({
        clinics: [],
        selectedClinicId: null,
        loading: false,
        saving: false,
        error: null,
    }),

    getters: {
        selectedClinic: (state) => {
            return state.clinics.find((clinic) => clinic.id === state.selectedClinicId) ?? state.clinics[0] ?? null
        },
    },

    actions: {
        async fetchClinics() {
            this.loading = true
            this.error = null

            try {
                const response = await axios.get('/clinics')
                this.clinics = response.data
                this.selectedClinicId = this.selectedClinicId ?? this.clinics[0]?.id ?? null
            } catch (error) {
                this.error = error
            } finally {
                this.loading = false
            }
        },

        selectClinic(clinic) {
            this.selectedClinicId = clinic.id
        },

        async createClinic(payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.post('/clinics', payload)
                this.clinics = [response.data, ...this.clinics]
                this.selectedClinicId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateClinic(clinic, payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.put(`/clinics/${clinic.id}`, payload)
                this.clinics = this.clinics.map((item) => item.id === clinic.id ? response.data : item)
                this.selectedClinicId = response.data.id

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async deleteClinic(clinic) {
            this.saving = true
            this.error = null

            try {
                await axios.delete(`/clinics/${clinic.id}`)
                this.clinics = this.clinics.filter((item) => item.id !== clinic.id)
                this.selectedClinicId = this.clinics[0]?.id ?? null
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        replaceActivity(type, activity) {
            const relation = type === 'sales' ? 'sales' : 'redemptions'

            this.clinics = this.clinics.map((clinic) => {
                if (clinic.id !== activity.clinic_id) {
                    return clinic
                }

                return {
                    ...clinic,
                    [relation]: (clinic[relation] ?? []).map((item) => item.id === activity.id ? activity : item),
                }
            })
        },

        async updateSale(sale, payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.put(`/clinic-sales/${sale.id}`, payload)
                this.replaceActivity('sales', response.data)

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },

        async updateRedemption(redemption, payload) {
            this.saving = true
            this.error = null

            try {
                const response = await axios.put(`/clinic-redemptions/${redemption.id}`, payload)
                this.replaceActivity('redemptions', response.data)

                return response.data
            } catch (error) {
                this.error = error
                throw error
            } finally {
                this.saving = false
            }
        },
    },
})
