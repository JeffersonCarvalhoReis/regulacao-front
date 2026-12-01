<template>
  <base-card title="Pacientes da Agenda" @close="emit('close')">
    <v-card-text>
      <div v-if="schedule" class="mb-3 text-sm">
        <div>
          <strong>{{ formatDate(schedule.date) }}</strong> -
          {{ schedule.provider_unit }}
        </div>
        <div>
          {{ schedule.doctor || "Qualquer médico" }} •
          {{ schedule.used_vacancies }} de {{ schedule.vacancies }} vaga(s)
          preenchida(s)
        </div>
      </div>

      <v-table density="compact">
        <thead>
          <tr>
            <th class="text-center">Horário</th>
            <th>Paciente</th>
            <th>Consulta / Exame</th>
            <th class="text-center">Telefone</th>
            <th class="text-center">Situação</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="5" class="text-center py-4">
              <v-progress-circular indeterminate size="20" />
            </td>
          </tr>
          <tr v-else-if="!patients.length">
            <td colspan="5" class="text-center py-4">
              Nenhum paciente agendado nesta agenda.
            </td>
          </tr>
          <tr v-for="item in patients" :key="item.id">
            <td class="text-center">{{ item.time }}</td>
            <td>
              {{ item.patient }}
              <v-chip
                v-if="item.is_urgent"
                class="ml-1"
                color="red"
                size="x-small"
                variant="flat"
              >
                Urgente
              </v-chip>
            </td>
            <td>{{ item.service }}</td>
            <td class="text-center">{{ item.phone }}</td>
            <td class="text-center">{{ statusLabel(item.status) }}</td>
          </tr>
        </tbody>
      </v-table>
    </v-card-text>
  </base-card>
</template>

<script setup>
import { api } from "@/config/axios";
import { useFormatDate } from "@/composables/utils/useFormatDate";

const props = defineProps({
  scheduleId: { type: [Number, String], required: true },
});
const emit = defineEmits(["close"]);

const { formatDate } = useFormatDate();

const loading = ref(false);
const schedule = ref(null);
const patients = ref([]);

const statuses = {
  scheduled: "Agendado",
  "not-present": "Não compareceu",
  realized: "Realizado",
  pending: "Pendente",
};
const statusLabel = (status) => statuses[status] ?? status;

const load = async () => {
  loading.value = true;
  try {
    const { data } = await api.get(`schedules/${props.scheduleId}/patients`);
    schedule.value = data.schedule;
    patients.value = data.data;
  } catch {
    patients.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(load);
</script>
