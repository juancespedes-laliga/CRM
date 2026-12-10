<script setup lang="ts">
import { computed } from 'vue'
import { X, Users, AlertCircle, Plus, Loader2 } from 'lucide-vue-next'
import type { Beneficiario, Titular } from '../types/plan-liga'
import CuposIndicador from '../components/CuposIndicador.vue'
import BeneficiarioItem from '../components/BeneficiarioItem.vue'

const props = defineProps<{
  titular: Titular | null
  beneficiarios: Beneficiario[]
  activosActual: number
  cupoMaximo: number
  puedeAgregar: boolean
  cargando?: boolean
  error?: string | null
  puedeGestionar: boolean
  puedeDesactivar: boolean
}>()

const emit = defineEmits<{
  editar: [b: Beneficiario]
  activar: [b: Beneficiario]
  desactivar: [b: Beneficiario]
  reemplazar: [b: Beneficiario]
  'cambiar-titular': [b: Beneficiario]
  seguimiento: [b: Beneficiario]
  'agregar-nuevo': []
}>()

const visible = defineModel<boolean>('visible', { required: true })
const errLimite = defineModel<boolean>('errLimite', { required: true })
const filtroEstado = defineModel<'A' | 'I'>('filtroEstado', { required: true })

const CHIP = 'text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all'
const chipCls = (on: boolean) => on
  ? 'bg-[#EC4899] border-[#EC4899] text-white'
  : 'border-slate-300 dark:border-slate-600 text-body hover:border-[#EC4899]'

const visibles = computed(() =>
  props.beneficiarios.filter(b =>
    filtroEstado.value === 'A' ? b.estado === 'Activo' : b.estado === 'Inactivo',
  ),
)

const mensajeVacio = computed(() =>
  filtroEstado.value === 'A'
    ? 'Este titular no tiene beneficiarios activos.'
    : 'Este titular no tiene beneficiarios inactivos.',
)
</script>

<template>
  <div v-if="visible" class="fixed inset-0 z-[99999]">
    <div class="fixed inset-0 bg-black/30 backdrop-blur-sm" />
    <div data-guia="drawer" class="fixed right-0 top-0 h-full w-full max-w-lg bg-white dark:bg-slate-800 shadow-2xl flex flex-col z-10">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 shrink-0">
        <div>
          <h3 class="text-[13px] font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-2"><Users :size="15" class="text-[#EC4899]" />Beneficiarios</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{{ titular?.nombre }}</p>
        </div>
        <button @click="visible = false" class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center text-slate-500 dark:text-slate-400"><X :size="14" /></button>
      </div>
      <div class="px-5 py-3 border-b border-slate-100 dark:border-slate-700 shrink-0 space-y-3">
        <div class="flex items-center gap-1.5" data-guia="drawer-filtro">
          <button type="button" :class="[CHIP, chipCls(filtroEstado === 'A')]" @click="filtroEstado = 'A'">Activos</button>
          <button type="button" :class="[CHIP, chipCls(filtroEstado === 'I')]" @click="filtroEstado = 'I'">Inactivos</button>
        </div>
        <div data-guia="drawer-cupos">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">Cupos utilizados</span>
            <span class="text-[12px] font-bold" :class="activosActual >= cupoMaximo ? 'text-[#EC4899]' : 'text-[#059669] dark:text-emerald-400'">{{ activosActual }} / {{ cupoMaximo }} activos</span>
          </div>
          <CuposIndicador :activos="activosActual" :max="cupoMaximo" variant="bar" />
          <div v-if="errLimite" class="mt-2 flex items-center gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2">
            <AlertCircle :size="13" class="text-red-500 dark:text-red-400 shrink-0" />
            <p class="text-[11px] text-red-600 dark:text-red-400 font-medium">El titular ya cuenta con el máximo permitido de <strong>{{ cupoMaximo }} beneficiarios activos</strong>.</p>
            <button @click="errLimite = false" class="ml-auto text-red-400 hover:text-red-600 dark:hover:text-red-300 shrink-0"><X :size="11" /></button>
          </div>
          <div v-if="error" class="mt-2 flex items-center gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2">
            <AlertCircle :size="13" class="text-red-500 dark:text-red-400 shrink-0" />
            <p class="text-[11px] text-red-600 dark:text-red-400 font-medium">{{ error }}</p>
          </div>
        </div>
      </div>
      <div class="flex-1 overflow-y-auto p-4 space-y-3">
        <div v-if="cargando" class="flex items-center justify-center py-10 text-slate-400 dark:text-slate-500 text-[12px] gap-2">
          <Loader2 :size="16" class="animate-spin" />Cargando beneficiarios...
        </div>
        <template v-else>
          <BeneficiarioItem
            v-for="(b, i) in visibles"
            :key="b.id"
            :data-guia="i === 0 ? 'bene-item' : undefined"
            :beneficiario="b"
            :puede-gestionar="puedeGestionar"
            :puede-desactivar="puedeDesactivar"
            @editar="emit('editar', b)"
            @activar="emit('activar', b)"
            @desactivar="emit('desactivar', b)"
            @reemplazar="emit('reemplazar', b)"
            @cambiar-titular="emit('cambiar-titular', b)"
            @seguimiento="emit('seguimiento', b)"
          />
          <div v-if="visibles.length === 0" class="text-center py-10 text-slate-400 dark:text-slate-500 text-[12px]">
            <Users :size="28" class="text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            {{ mensajeVacio }}
          </div>
        </template>
      </div>
      <div class="px-4 py-4 border-t border-slate-200 dark:border-slate-700 shrink-0">
        <button v-if="puedeGestionar" data-guia="drawer-agregar" @click="emit('agregar-nuevo')" :disabled="!puedeAgregar"
          class="w-full flex items-center justify-center gap-2 h-10 rounded-xl text-[12px] font-bold shadow transition-all"
          :class="puedeAgregar ? 'bg-[#EC4899] text-white hover:bg-[#D61F69]' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'">
          <Plus :size="14" />
          <span v-if="puedeAgregar">Agregar beneficiario ({{ activosActual }}/{{ cupoMaximo }})</span>
          <span v-else>Límite alcanzado ({{ cupoMaximo }}/{{ cupoMaximo }})</span>
        </button>
      </div>
    </div>
  </div>
</template>
