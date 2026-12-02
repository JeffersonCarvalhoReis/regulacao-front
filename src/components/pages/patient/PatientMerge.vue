<template>
  <base-card title="Unificar Pacientes Duplicados" @close="emit('close')">
    <v-card-text>
      <v-alert class="mb-4" density="compact" type="info" variant="tonal">
        Escolha o cadastro que será <strong>mantido</strong> e o cadastro
        <strong>duplicado</strong>. Solicitações, agendamentos, laudos,
        diagnósticos e viagens do duplicado passam para o cadastro mantido, e o
        duplicado é excluído. Campos vazios do cadastro mantido são preenchidos
        com os dados do duplicado. <strong>Esta ação não pode ser desfeita.</strong>
      </v-alert>

      <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
        <patient-input
          v-model="keepId"
          is-clearable
          label="Cadastro a manter"
        />
        <patient-input
          v-model="removeId"
          is-clearable
          label="Cadastro duplicado (será excluído)"
        />
      </div>

      <div v-if="sameSelected" class="text-red-600 text-sm mb-2">
        Selecione dois cadastros diferentes.
      </div>

      <v-table v-if="keep && remove" density="compact" class="mt-2">
        <thead>
          <tr>
            <th></th>
            <th>Manter</th>
            <th>Excluir (duplicado)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <td class="font-bold">{{ row.label }}</td>
            <td :class="{ 'text-orange-600': row.differs }">{{ row.keep }}</td>
            <td :class="{ 'text-orange-600': row.differs }">
              {{ row.remove }}
            </td>
          </tr>
        </tbody>
      </v-table>
      <div v-if="loadingPatients" class="text-center py-4">
        <v-progress-circular indeterminate size="20" />
      </div>
    </v-card-text>

    <v-card-actions class="px-6 pb-4">
      <v-spacer />
      <v-btn variant="text" @click="emit('close')">Cancelar</v-btn>
      <v-btn
        color="primary"
        :disabled="!canMerge"
        :loading="merging"
        prepend-icon="mdi-account-multiple-check-outline"
        variant="flat"
        @click="merge"
      >
        Unificar
      </v-btn>
    </v-card-actions>
  </base-card>
</template>

<script setup>
import { api } from "@/config/axios";
import { useSweetAlertFeedback } from "@/composables/feedback/useSweetAlert";
import { usePatientApi } from "@/composables/modules/usePatientModule";

const emit = defineEmits(["close", "merged"]);

const { getById } = usePatientApi();
const { showFeedback, confirmModal } = useSweetAlertFeedback();
const { formatDate } = useFormatDate();

const keepId = ref(null);
const removeId = ref(null);
const keep = ref(null);
const remove = ref(null);
const loadingPatients = ref(false);
const merging = ref(false);

const sameSelected = computed(
  () => !!keepId.value && keepId.value === removeId.value,
);
const canMerge = computed(
  () => !!keep.value && !!remove.value && !sameSelected.value,
);

const loadPatient = async (id, target) => {
  if (!id) {
    target.value = null;
    return;
  }
  loadingPatients.value = true;
  try {
    target.value = await getById(id);
  } catch {
    target.value = null;
  } finally {
    loadingPatients.value = false;
  }
};

watch(keepId, (id) => loadPatient(id, keep));
watch(removeId, (id) => loadPatient(id, remove));

const rows = computed(() => {
  if (!keep.value || !remove.value) return [];
  const dash = (v) => (v === null || v === undefined || v === "" ? "-" : v);
  const fields = [
    ["Nome", (p) => dash(p.name)],
    ["CPF", (p) => dash(p.cpf)],
    ["CNS", (p) => dash(p.cns)],
    ["Nascimento", (p) => (p.birth_date ? formatDate(p.birth_date) : "-")],
    ["Nome da mãe", (p) => dash(p.mother_name)],
    ["Telefone", (p) => dash(p.phone)],
    ["Endereço", (p) => dash([p.street, p.neighborhood].filter(Boolean).join(" - "))],
    ["Unidade de saúde", (p) => dash(p.health_unit)],
    ["Falecido", (p) => (p.is_deceased ? "Sim" : "Não")],
  ];
  return fields.map(([label, get]) => {
    const k = get(keep.value);
    const r = get(remove.value);
    return { label, keep: k, remove: r, differs: k !== r };
  });
});

const merge = async () => {
  const confirmed = await confirmModal(
    `O cadastro <strong>${remove.value.name}</strong> será excluído e todo o histórico dele passará para <strong>${keep.value.name}</strong>. Não é possível desfazer.`,
    "Unificar cadastros?",
  );
  if (!confirmed) return;

  merging.value = true;
  try {
    const success = await showFeedback(async () => {
      const { data } = await api.post("patients/merge", {
        keep_id: keepId.value,
        remove_id: removeId.value,
      });
      return data;
    });
    if (success) {
      emit("merged");
      emit("close");
    }
  } catch {
    // o erro já foi exibido por showFeedback
  } finally {
    merging.value = false;
  }
};
</script>
