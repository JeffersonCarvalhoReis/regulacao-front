<template>
  <patient-table ref="patientTableRef" :edit="true" :show-delete="true">
    <div class="flex flex-wrap gap-2">
      <base-button-register
        v-if="!['regulation_doctor'].includes(role)"
        @register="registerPatient = true"
      />
      <v-btn
        v-if="canMergePatients"
        color="primary"
        prepend-icon="mdi-account-multiple-check-outline"
        variant="tonal"
        @click="dialogMerge = true"
      >
        Unificar duplicidade
      </v-btn>
      <v-badge v-if="badgeCounter > 0" color="error" :content="badgeCounter">
        <base-button-filter @filters="dialogFilter = true" />
      </v-badge>
      <base-button-filter v-else @filters="dialogFilter = true" />
      <base-button-clear
        button-icon="mdi-filter-remove-outline"
        button-text="Limpar Filtros"
        @clear="clear"
      />
    </div>
  </patient-table>
  <v-dialog
    v-model="registerPatient"
    class="z-999"
    transition="dialog-transition"
  >
    <patient-form @close="registerPatient = false" @save="submit" />
  </v-dialog>
  <v-dialog
    v-model="dialogMerge"
    class="z-999"
    max-width="900"
    transition="dialog-transition"
  >
    <patient-merge
      v-if="dialogMerge"
      @close="dialogMerge = false"
      @merged="patientTableRef?.refetch()"
    />
  </v-dialog>
  <v-dialog v-model="dialogFilter" class="z-999" transition="dialog-transition">
    <patient-filters @close="dialogFilter = false" @filters="submitFilters" />
  </v-dialog>
</template>
<script setup>
import { useSweetAlertFeedback } from "@/composables/feedback/useSweetAlert";
import { usePatientApi } from "@/composables/modules/usePatientModule";
import { useMeStore } from "@/stores/me";

const { create, createWithAttachment } = usePatientApi();
const { showFeedback } = useSweetAlertFeedback();

const patientTableRef = ref(null);
const registerPatient = ref(false);
const role = useMeStore().role;
// Unificar cadastros é destrutivo: exclusivo do perfil Regulador
const canMergePatients = role === "regulation_officer";
const dialogMerge = ref(false);
const clear = () => {
  patientTableRef.value?.clearFilters();
  patientTableRef.value?.refetch();
  badgeCounter.value = 0;
};

const submit = async (val) => {
  let success;
  if (role === "caps") {
    success = await showFeedback(() => createWithAttachment(val));
  } else {
    success = await showFeedback(() => create(val));
  }
  if (success) {
    patientTableRef.value?.refetch();
    registerPatient.value = false;
  }
};
//filters
const dialogFilter = ref(false);
const badgeCounter = ref(0);

const countNotNullKeys = (obj) => {
  return Object.values(obj).filter((value) => {
    if (Array.isArray(value)) {
      // Verifica se todo o array é nulo
      return value.some((item) => item !== null);
    }
    return value !== null;
  }).length;
};
const submitFilters = async (val) => {
  patientTableRef.value?.setFilter("", val);
  badgeCounter.value = countNotNullKeys(val);
  patientTableRef.value?.refetch();
  dialogFilter.value = false;
};
</script>
