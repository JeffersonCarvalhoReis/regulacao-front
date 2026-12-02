<template>
  <base-card :title="title" @close="emit('close')">
    <v-card-text>
      <v-form>
        <div class="flex justify-end gap-4 mb-4">
          <base-button-register
            v-if="!isEditing"
            button-icon="mdi-account-box-plus-outline"
            button-text="Cadastrar Paciente"
            @register="dialogPatientForm = true"
          >
            <v-tooltip activator="parent">
              Cadastrar novo paciente caso não encontre na lista
            </v-tooltip>
          </base-button-register>

          <div v-if="['regulation_officer'].includes(role)">
            <div v-if="solicitation_type == 'consultation'">
              <base-button-register
                v-if="!isEditing"
                button-icon="mdi-medical-bag"
                button-text="Cadastrar Especialidade"
                @register="dialogSpecialistForm = true"
              >
                <v-tooltip activator="parent">
                  Clique para cadastrar nova especialidade caso não encontre na
                  lista
                </v-tooltip>
              </base-button-register>
            </div>
            <div v-else>
              <base-button-register
                v-if="!isEditing"
                button-icon="mdi-clipboard-list-outline"
                button-text="Cadastrar Procedimento"
                @register="dialogProcedureForm = true"
              >
                <v-tooltip activator="parent">
                  Cadastrar novo procedimento caso não encontre na lista
                </v-tooltip>
              </base-button-register>
            </div>
          </div>
          <div v-if="['regulation_officer'].includes(role)">
            <base-button-register
              v-if="!isEditing"
              button-icon="mdi-office-building-plus-outline"
              button-text="Cadastrar Unidade Solicitante"
              @register="dialogRequestingUnitForm = true"
            >
              <v-tooltip activator="parent">
                Cadastrar nova unidade solicitante caso não encontre na lista
              </v-tooltip>
            </base-button-register>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <PatientInput
            v-model="patient_id"
            class="lg:col-span-2"
            :error-messages="errors.patient_id"
            :is-editing="isEditing"
            hide-deceased
            is-clearable
            is-required
            @update:modelValue="updatePatient"
          />

          <base-input-date-picker
            v-model="solicitation_date"
            :error-messages="errors.solicitation_date"
            label="Data da Solicitação"
          />
          <div class="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
            <v-select
              v-model="solicitation_type"
              class="required lg:col-span-2"
              density="compact"
              :error-messages="errors.solicitation_type"
              item-title="label"
              item-value="value"
              :items="solicitationTypeOptions"
              label="Tipo de Solicitação"
              variant="outlined"
            />
            <v-text-field
              v-model="cid"
              class="lg:col-span-2"
              density="compact"
              :error-messages="errors.cid"
              label="CID"
              variant="outlined"
            />
            <v-select
              v-model="is_urgent"
              class="required lg:col-span-2"
              density="compact"
              :error-messages="errors.is_urgent"
              item-title="label"
              item-value="value"
              :items="isUrgentOptions"
              label="É urgente?"
              variant="outlined"
            />

            <!-- Retorno fica em outra linha, longe de Urgência, para não confundir -->
            <v-select
              v-model="is_first_time"
              class="required lg:col-span-2"
              density="compact"
              :error-messages="errors.is_first_time"
              item-title="label"
              item-value="value"
              :items="isFirstTimeOptions"
              label="É retorno?"
              variant="outlined"
            />
            <v-autocomplete
              v-if="isReturn"
              v-model="return_doctor_id"
              class="required lg:col-span-4"
              clearable
              density="compact"
              :error-messages="errors.return_doctor_id"
              item-title="name"
              item-value="id"
              :items="doctorData"
              :loading="loadingDoctors"
              label="Médico do retorno"
              no-data-text="Nenhum médico encontrado"
              variant="outlined"
            />
          </div>

          <div
            v-if="solicitation_type == 'consultation'"
            class="flex items-start gap-1"
          >
            <v-autocomplete
              v-model="specialist_id"
              class="required"
              density="compact"
              :error-messages="errors.specialist_id"
              item-title="name"
              item-value="id"
              :items="specialistData"
              label="Especialidade"
              variant="outlined"
            />
          </div>
          <div v-else class="flex items-start gap-1">
            <v-autocomplete
              v-model="procedure_id"
              :class="{ required: solicitation_type }"
              density="compact"
              :disabled="!solicitation_type"
              :error-messages="errors.procedure_id"
              item-title="name"
              item-value="id"
              :items="procedureData"
              label="Procedimento"
              variant="outlined"
            />
          </div>
          <v-autocomplete
            v-model="requesting_unit_id"
            class="required"
            density="compact"
            :error-messages="errors.requesting_unit_id"
            item-title="name"
            item-value="id"
            :items="requestingUnitData"
            label="Unidade Solicitante"
            variant="outlined"
          />

          <div class="lg:col-span-1">
            <!-- Modo edição: mostra anexo atual + opção de substituir -->
            <template
              v-if="isEditing && existingAttachment && !replaceAttachment"
            >
              <div
                class="flex items-center gap-2 border rounded px-3 py-2 text-sm"
              >
                <v-icon size="small">mdi-paperclip</v-icon>
                <a
                  :href="existingAttachment"
                  target="_blank"
                  class="truncate flex-1"
                >
                  {{ attachmentFileName }}
                </a>
                <v-btn
                  class="text-red-500"
                  density="compact"
                  icon="mdi-close-circle"
                  size="small"
                  variant="text"
                  @click="handleReplaceAttachment"
                  v-tooltip="'Substituir anexo'"
                >
                </v-btn>
              </div>
            </template>

            <!-- Novo upload (cadastro ou substituição) -->
            <template v-else>
              <v-file-input
                v-model="attachment"
                accept=".pdf,.jpg,.jpeg,.png"
                density="compact"
                :error-messages="errors.attachment"
                label="Anexo"
                prepend-icon
                prepend-inner-icon="mdi-paperclip"
                variant="outlined"
              >
                <template v-if="isEditing && replaceAttachment" #append-inner>
                  <v-btn
                    class="text-yellow-500"
                    density="compact"
                    icon="mdi-arrow-u-left-top"
                    variant="text"
                    @click="cancelReplaceAttachment"
                    v-tooltip="'Cancelar substituição'"
                  />
                </template>
              </v-file-input>
            </template>
          </div>
          <v-textarea
            v-model="reason"
            class="lg:col-span-3 required"
            density="compact"
            :error-messages="errors.reason"
            label="Motivo"
            variant="outlined"
            maxlength="600"
            counter
          />
        </div>
      </v-form>
    </v-card-text>

    <v-card-actions class="flex justify-end items-end mx-4 mb-4">
      <base-button-clear
        v-if="!isEditing"
        button-text="Limpar Campos"
        @clear="clear"
      />
      <v-spacer />
      <base-button-register
        button-icon="mdi-content-save"
        button-text="Salvar"
        @register="onSubmit"
      />
    </v-card-actions>
    <v-dialog v-model="dialogPatientForm" class="z-999">
      <patient-form
        @close="dialogPatientForm = false"
        @save="submitNewPatient"
      />
    </v-dialog>
    <v-dialog v-model="dialogProcedureForm" class="z-999">
      <procedure-form
        @close="dialogProcedureForm = false"
        @save="submitNewProcedure"
      />
    </v-dialog>
    <v-dialog v-model="dialogSpecialistForm" class="z-999">
      <specialist-form
        @close="dialogSpecialistForm = false"
        @save="submitNewSpecialist"
      />
    </v-dialog>
    <v-dialog v-model="dialogRequestingUnitForm" class="z-999">
      <requesting-unit-form
        @close="dialogRequestingUnitForm = false"
        @save="submitNewRequestingUnit"
      />
    </v-dialog>
  </base-card>
</template>

<script setup>
import { useSweetAlertFeedback } from "@/composables/feedback/useSweetAlert";
import { usePatientApi } from "@/composables/modules/usePatientModule";
import { useDoctorApi } from "@/composables/modules/useDoctorModule";
import { useProcedureApi } from "@/composables/modules/useProcedureModule";
import { useRequestingUnitApi } from "@/composables/modules/useRequestingUnitModule";
import { useSpecialistApi } from "@/composables/modules/useSpecialistModule";
import { useMeStore } from "@/stores/me";
import { useField, useForm } from "vee-validate";
import * as yup from "yup";

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
});

const {
  data: patientData,
  refetch: patientFetch,
  create: patientCreate,
  setFilter: patientFilter,
} = usePatientApi();
const {
  data: specialistData,
  refetch: specialistFetch,
  params: specialistParams,
  create: specialistCreate,
} = useSpecialistApi();
const {
  data: procedureData,
  refetch: procedureFetch,
  params: procedureParams,
  create: procedureCreate,
} = useProcedureApi();
const {
  data: requestingUnitData,
  refetch: requestingUnitFetch,
  params: requestingUnitParams,
  create: requestingUnitCreate,
} = useRequestingUnitApi();
const {
  data: doctorData,
  loadingList: loadingDoctors,
  refetch: doctorFetch,
  params: doctorParams,
} = useDoctorApi();
const { showFeedback, showFeedbackLoading } = useSweetAlertFeedback();
const { calculateAge } = useCalculateAge();

const meStore = useMeStore();
const role = meStore.role;
const isEditing = computed(() => !!props.modelValue?.id);
const dialogPatientForm = ref(false);
const dialogProcedureForm = ref(false);
const dialogSpecialistForm = ref(false);
const dialogRequestingUnitForm = ref(false);
const replaceAttachment = ref(false);

// is_first_time = 0 significa que a solicitação é um retorno
const isReturn = computed(() => is_first_time.value === 0);

const procedure_max_age = computed(
  () => procedureData.value.find((v) => v.id === procedure_id.value)?.max_age,
);
const procedure_min_age = computed(
  () => procedureData.value.find((v) => v.id === procedure_id.value)?.min_age,
);
const specialist_max_age = computed(
  () => specialistData.value.find((v) => v.id === specialist_id.value)?.max_age,
);
const specialist_min_age = computed(
  () => specialistData.value.find((v) => v.id === specialist_id.value)?.min_age,
);

const solicitationTypeOptions = [
  { label: "Consulta", value: "consultation" },
  { label: "Exame", value: "exam" },
];
const isFirstTimeOptions = [
  { label: "Sim", value: 0 },
  { label: "Não", value: 1 },
];
const isUrgentOptions = [
  { label: "Sim", value: 1 },
  { label: "Não", value: 0 },
];

onMounted(async () => {
  specialistParams.value.per_page = -1;
  specialistParams.value.minimal = 1;
  procedureParams.value.per_page = -1;
  procedureParams.value.minimal = 1;
  requestingUnitParams.value.per_page = -1;
  requestingUnitParams.value.minimal = 1;
  specialistParams.value.sort = "name";
  procedureParams.value.sort = "name";
  requestingUnitParams.value.sort = "name";
  doctorParams.value.per_page = -1;
  doctorParams.value.sort = "name";
  doctorParams.value.minimal = 1;

  await nextTick();

  await showFeedbackLoading(
    async () =>
      await Promise.all([
        loadPatient(),
        specialistFetch(),
        procedureFetch(),
        requestingUnitFetch(),
        doctorFetch(),
      ]),
    {
      loadingText: "Carregando Dados",
      erroTitle: "Falha ao Carregar dados",
    },
  );
});

const existingAttachment = computed(() =>
  isEditing.value && typeof props.modelValue?.attachment === "string"
    ? props.modelValue.attachment
    : null,
);

const attachmentFileName = computed(() => {
  if (!existingAttachment.value) return "";
  return "Arquivo anexado";
});

const handleReplaceAttachment = () => {
  replaceAttachment.value = true;
};
const cancelReplaceAttachment = () => {
  replaceAttachment.value = false;
  attachment.value = null;
};

const loadPatient = async () => {
  if (isEditing.value) {
    const { attachment: _, ...rest } = props.modelValue;
    resetForm({ values: { ...rest, attachment: null } });
  } else {
    patientFetch();
  }
};
const updatePatient = async (id) => {
  patientFilter("id", id);
  patient_id.value = id;
  await patientFetch();
};
const emit = defineEmits(["close", "save"]);

const title = computed(() =>
  isEditing.value ? "Editar Solicitação" : "Cadastrar Solicitação",
);

const schema = yup.object({
  patient_id: yup.number().required("Paciente é obrigatório"),
  cid: yup.string().trim().nullable(),
  solicitation_type: yup.string().required("Tipo de solicitação é obrigatório"),
  solicitation_date: yup.date().required("Data da solicitação é obrigatório"),
  is_first_time: yup.number().required("Obrigátorio identificar se é retorno"),
  return_doctor_id: yup
    .number()
    .nullable()
    .when("is_first_time", {
      is: 0,
      then: (schema) =>
        schema.required("Médico do retorno é obrigatório").typeError(
          "Médico do retorno é obrigatório",
        ),
      otherwise: (schema) => schema.nullable(),
    }),
  is_urgent: yup.number().required("Obrigátorio identificar se é urgente"),
  reason: yup.string().trim().required("Motivo é obrigatório"),
  attachment: yup
    .mixed()
    .nullable()
    .test("fileSize", "O arquivo deve ter no máximo 10MB", (value) => {
      if (!value) return true;
      return value.size <= 10 * 1024 * 1024;
    })
    .test("fileType", "Tipo de arquivo inválido", (value) => {
      if (!value) return true;
      const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
      return allowedTypes.includes(value.type);
    }),
  requesting_unit_id: yup
    .number()
    .required("Unidade solicitante é obrigatório"),
  specialist_id: yup
    .number()
    .nullable()
    .when("solicitation_type", {
      is: "consultation",
      then: (schema) =>
        schema
          .required("Especialidade é obrigatória")
          .test(
            "check_min_age",
            `Paciente não tem a idade mínima exigida para essa especialidade (${specialist_min_age.value} anos)`,
            function (value) {
              const { patient_id } = this.parent;

              const patient = patientData.value.find(
                (p) => p.id === patient_id,
              );
              const specialist = specialistData.value.find(
                (s) => s.id === value,
              );

              if (!patient || !specialist) return true;

              const age = calculateAge(patient.birth_date);
              const years = Number(age.match(/^(\d+)/)?.[1] ?? 0);

              if (specialist.min_age != null) {
                return years >= specialist.min_age;
              }

              return true;
            },
          )
          .test(
            "check_max_age",
            `Paciente ultrapassou a idade máxima permitida para essa especialidade (${specialist_max_age.value} anos)`,
            function (value) {
              const { patient_id } = this.parent;

              const patient = patientData.value.find(
                (p) => p.id === patient_id,
              );
              const specialist = specialistData.value.find(
                (s) => s.id === value,
              );

              if (!patient || !specialist) return true;

              const age = calculateAge(patient.birth_date);
              const years = Number(age.match(/^(\d+)/)?.[1] ?? 0);

              if (specialist.max_age != null) {
                return years <= specialist.max_age;
              }

              return true;
            },
          ),
      otherwise: (schema) => schema.nullable(),
    }),
  procedure_id: yup
    .number()
    .nullable()
    .when("solicitation_type", {
      is: "exam",
      then: (schema) =>
        schema
          .required("Procedimento é obrigatório")
          .test(
            "check_min_age",
            `Paciente não tem a idade mínima exigida para esse procedimento (${procedure_min_age.value} anos)`,
            function (value) {
              const { patient_id } = this.parent;

              const patient = patientData.value.find(
                (p) => p.id === patient_id,
              );
              const procedure = procedureData.value.find((s) => s.id === value);

              if (!patient || !procedure) return true;

              const age = calculateAge(patient.birth_date);
              const years = Number(age.match(/^(\d+)/)?.[1] ?? 0);

              if (procedure.min_age != null) {
                return years >= procedure.min_age;
              }

              return true;
            },
          )
          .test(
            "check_max_age",
            `Paciente ultrapassou a idade máxima permitida para esse procedimento (${procedure_max_age.value} anos)`,
            function (value) {
              const { patient_id } = this.parent;

              const patient = patientData.value.find(
                (p) => p.id === patient_id,
              );
              const procedure = procedureData.value.find((s) => s.id === value);

              if (!patient || !procedure) return true;

              const age = calculateAge(patient.birth_date);
              const years = Number(age.match(/^(\d+)/)?.[1] ?? 0);

              if (procedure.max_age != null) {
                return years <= procedure.max_age;
              }

              return true;
            },
          ),
      otherwise: (schema) => schema.nullable(),
    }),
});

const today = new Date();

const { handleSubmit, errors, resetForm, validateField } = useForm({
  validationSchema: schema,
  initialValues: {
    attachment: null,
    solicitation_date: today,
    solicitation_type: null,
  },
});

const { value: patient_id } = useField("patient_id");
const { value: solicitation_type } = useField("solicitation_type");
const { value: solicitation_date } = useField("solicitation_date");
const { value: is_first_time } = useField("is_first_time");
const { value: return_doctor_id } = useField("return_doctor_id");
const { value: is_urgent } = useField("is_urgent");
const { value: reason } = useField("reason");
const { value: specialist_id } = useField("specialist_id");
const { value: procedure_id } = useField("procedure_id");
const { value: requesting_unit_id } = useField("requesting_unit_id");
const { value: attachment } = useField("attachment");
const { value: cid } = useField("cid");

const onSubmit = handleSubmit((values) => {
  Object.keys(values).forEach((key) => {
    if (typeof values[key] === "string") {
      values[key] = values[key].trim();
    }
  });

  if (!values.cid) {
    delete values.cid;
  }

  // Médico só vale para retorno
  if (values.is_first_time !== 0) values.return_doctor_id = null;

  if (values.solicitation_type == "consultation") delete values.procedure_id;
  if (values.solicitation_type == "exam") delete values.specialist_id;

  if (isEditing.value) {
    if (!replaceAttachment.value && !attachment.value) {
      delete values.attachment;
    }
    if (replaceAttachment.value && !attachment.value) {
      delete values.attachment;
      values.remove_attachment = true;
    }
  }

  emit("save", values);
});

const submitNewPatient = async (val) => {
  const success = await showFeedback(() => patientCreate(val));
  if (success) {
    (patientFetch(), (dialogPatientForm.value = false));
  }
};

const submitNewSpecialist = async (val) => {
  const success = await showFeedback(() => specialistCreate(val));
  if (success) {
    (specialistFetch(), (dialogSpecialistForm.value = false));
  }
};

const submitNewProcedure = async (val) => {
  const success = await showFeedback(() => procedureCreate(val));
  if (success) {
    (procedureFetch(), (dialogProcedureForm.value = false));
  }
};

const submitNewRequestingUnit = async (val) => {
  const success = await showFeedback(() => requestingUnitCreate(val));
  if (success) {
    (requestingUnitFetch(), (dialogRequestingUnitForm.value = false));
  }
};

const clear = () => {
  resetForm();
};

watch(is_first_time, (value) => {
  if (value !== 0) return_doctor_id.value = null;
});

watch([patient_id, procedure_id, specialist_id, solicitation_type], () => {
  if (solicitation_type.value === "consultation") {
    validateField("specialist_id");
  }

  if (solicitation_type.value === "exam") {
    validateField("procedure_id");
  }
});
</script>
