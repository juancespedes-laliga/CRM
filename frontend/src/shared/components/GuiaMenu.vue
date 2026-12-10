<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { GraduationCap, PlayCircle, ChevronDown, ChevronRight } from 'lucide-vue-next'
import { iniciarGuia, type SeccionGuia } from '@/shared/guia/guia'

// Botón "Guía" (resaltado) con un menú para ver la guía completa o una sola parte.
const props = defineProps<{ secciones: SeccionGuia[]; titulo?: string }>()

const abierto = ref(false)
const raiz = ref<HTMLElement | null>(null)

function ver(secciones: SeccionGuia[]) {
  abierto.value = false
  iniciarGuia(secciones)
}

function clickFuera(e: MouseEvent) {
  if (abierto.value && raiz.value && !raiz.value.contains(e.target as Node)) abierto.value = false
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Escape') abierto.value = false
}
onMounted(() => { document.addEventListener('mousedown', clickFuera); document.addEventListener('keydown', tecla) })
onBeforeUnmount(() => { document.removeEventListener('mousedown', clickFuera); document.removeEventListener('keydown', tecla) })
</script>

<template>
  <div ref="raiz" class="relative">
    <button type="button" @click="abierto = !abierto" :aria-expanded="abierto" title="Ver la guía de este módulo"
      class="guia-boton flex items-center gap-2 h-9 pl-3.5 pr-3 rounded-lg bg-[#FCE7F3] dark:bg-pink-950/40 text-[12px] font-extrabold tracking-wide text-[#0F172A] dark:text-slate-100 shadow-md hover:shadow-lg hover:-translate-y-px hover:bg-pink-100 dark:hover:bg-pink-950/70 transition-all">
      <GraduationCap :size="16" :stroke-width="2.4" class="text-[#EC4899]" />
      Guía
      <ChevronDown :size="13" :stroke-width="2.4" class="transition-transform" :class="abierto ? 'rotate-180' : ''" />
    </button>

    <div v-if="abierto"
      class="absolute right-0 mt-2 w-72 z-[1000] bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900">
        <p class="text-[12px] font-bold text-[#0F172A] dark:text-slate-100">{{ props.titulo ?? 'Guía del módulo' }}</p>
        <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Elige si quieres verla completa o solo una parte</p>
      </div>
      <div class="p-2">
        <button type="button" @click="ver(props.secciones)"
          class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#FCE7F3] dark:bg-pink-950/40 text-left hover:bg-pink-100 dark:hover:bg-pink-950/70 transition-all">
          <PlayCircle :size="16" class="text-[#EC4899] shrink-0" />
          <span class="min-w-0">
            <span class="block text-[12px] font-bold text-[#0F172A] dark:text-slate-100">Ver guía completa</span>
            <span class="block text-[10px] text-slate-500 dark:text-slate-400">{{ props.secciones.length }} partes, una tras otra</span>
          </span>
        </button>
        <p class="px-3 pt-3 pb-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">O elige una parte</p>
        <button v-for="(s, i) in props.secciones" :key="s.id" type="button" @click="ver([s])"
          class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-all group">
          <span class="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-700 text-[10px] font-bold text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0 group-hover:bg-[#EC4899] group-hover:text-white transition-all">{{ i + 1 }}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12px] font-semibold text-slate-700 dark:text-slate-200">{{ s.titulo }}</span>
            <span class="block text-[10px] text-slate-400 dark:text-slate-500 leading-snug">{{ s.descripcion }}</span>
          </span>
          <ChevronRight :size="13" class="text-slate-300 dark:text-slate-600 shrink-0" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Llama la atención con movimiento y no con más color: un "latido" suave del
   borde al cargar la página (3 veces) y luego queda quieto. */
.guia-boton {
  animation: guia-latido 1.8s ease-out 0.6s 3;
}
@keyframes guia-latido {
  0% { box-shadow: 0 0 0 0 rgba(236, 72, 153, 0.4); }
  70% { box-shadow: 0 0 0 9px rgba(236, 72, 153, 0); }
  100% { box-shadow: 0 0 0 0 rgba(236, 72, 153, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .guia-boton { animation: none; }
}
</style>
