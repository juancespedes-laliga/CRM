<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { X, Tags, Plus, Loader2, CheckCircle2, Search } from 'lucide-vue-next'
import { crearTipoPlan, getCatalogoTiposPlan } from '../services/plan-liga.api'

// Catálogo de tipos de plan (tabla mercadeo_crm_tipoplan) que alimenta el selector
// "Tipo de plan" del formulario de titular. Solo se abre con el permiso
// planliga:elegir_plan (Comercial / Admin); el backend lo revalida en el POST.
const visible = defineModel<boolean>('visible', { required: true })

const tipos = ref<string[]>([])
const cargando = ref(false)
const errorCarga = ref('')
const busqueda = ref('')

const nuevo = ref('')
const guardando = ref(false)
const error = ref('')
const creado = ref('')

const tiposFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return q ? tipos.value.filter(t => t.toLowerCase().includes(q)) : tipos.value
})

async function cargar() {
  cargando.value = true
  errorCarga.value = ''
  try {
    tipos.value = await getCatalogoTiposPlan()
  } catch (e) {
    errorCarga.value = e instanceof Error ? e.message : 'No se pudo cargar el catálogo de convenios.'
    tipos.value = []
  } finally {
    cargando.value = false
  }
}

watch(visible, (v) => {
  if (!v) return
  nuevo.value = ''
  busqueda.value = ''
  error.value = ''
  creado.value = ''
  cargar()
}, { immediate: true })

async function agregar() {
  const nombre = nuevo.value.replace(/\s+/g, ' ').trim()
  creado.value = ''
  if (!nombre) { error.value = 'Escribe el nombre del convenio'; return }
  guardando.value = true
  error.value = ''
  try {
    const guardado = await crearTipoPlan(nombre)
    if (!tipos.value.includes(guardado)) {
      tipos.value = [...tipos.value, guardado].sort((a, b) => a.localeCompare(b, 'es'))
    }
    creado.value = guardado
    nuevo.value = ''
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo crear el convenio.'
  } finally {
    guardando.value = false
  }
}

function cerrar() {
  if (guardando.value) return
  visible.value = false
}
</script>

<template>
  <div v-if="visible" class="fixed inset-0 z-[99999] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
    <div data-guia="tp-dialog" class="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh]">
      <div class="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 rounded-t-2xl">
        <div>
          <h3 class="text-[14px] font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-2">
            <Tags :size="15" class="text-[#EC4899]" />Convenios
          </h3>
          <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Opciones del campo "Tipo de plan" al crear o editar un titular</p>
        </div>
        <button @click="cerrar" class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-400"><X :size="14" /></button>
      </div>

      <div class="p-6 space-y-4 overflow-y-auto">
        <div data-guia="tp-nuevo">
          <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wide">Nuevo convenio</label>
          <div class="flex gap-2">
            <input v-model="nuevo" maxlength="30" placeholder="Ej. LA VIDRIERA" @keydown.enter.prevent="agregar"
              class="flex-1 min-w-0 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[12px] text-slate-700 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#EC4899] transition-all" />
            <button @click="agregar" :disabled="guardando"
              class="flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#EC4899] text-white text-[11px] font-bold shadow hover:bg-[#D61F69] disabled:opacity-60 disabled:cursor-not-allowed transition-all">
              <Loader2 v-if="guardando" :size="13" class="animate-spin" />
              <Plus v-else :size="13" />
              Agregar
            </button>
          </div>
          <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Máximo 30 caracteres. Se guarda tal como lo escribas.</p>
        </div>

        <p v-if="error" class="text-[11px] text-red-600 dark:text-red-400 font-medium">{{ error }}</p>
        <div v-if="creado" class="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2.5">
          <CheckCircle2 :size="15" class="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p class="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
            "<strong>{{ creado }}</strong>" quedó disponible en el campo Tipo de plan.
          </p>
        </div>

        <div data-guia="tp-lista">
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Existentes</label>
            <span class="text-[10px] text-slate-400 dark:text-slate-500">{{ tipos.length }}</span>
          </div>
          <div class="relative mb-2">
            <Search :size="13" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="busqueda" placeholder="Buscar..."
              class="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-[12px] text-slate-700 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#EC4899] transition-all" />
          </div>
          <div class="border border-slate-200 dark:border-slate-700 rounded-lg max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
            <div v-if="cargando" class="flex items-center gap-2 px-3 py-3 text-[11px] text-slate-400"><Loader2 :size="13" class="animate-spin" /> Cargando...</div>
            <p v-else-if="errorCarga" class="px-3 py-3 text-[11px] text-red-600 dark:text-red-400">{{ errorCarga }}</p>
            <p v-else-if="tiposFiltrados.length === 0" class="px-3 py-3 text-[11px] text-slate-400">Sin resultados</p>
            <div v-else v-for="t in tiposFiltrados" :key="t"
              class="px-3 py-2 text-[12px] text-slate-700 dark:text-slate-200"
              :class="t === creado ? 'bg-emerald-50 dark:bg-emerald-950/30 font-semibold' : ''">{{ t }}</div>
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 rounded-b-2xl">
        <button @click="cerrar" :disabled="guardando"
          class="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all">
          Cerrar
        </button>
      </div>
    </div>
  </div>
</template>
