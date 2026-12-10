import { driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import './guia.css'

// Guía interactiva por secciones (driver.js). Cada módulo define sus secciones y
// el componente GuiaMenu deja elegir "ver todo" o una sola sección.
//
// Los pasos apuntan a elementos con atributo data-guia="..." (ver sel()). Si un
// elemento no está en pantalla (botón oculto por permisos, tabla vacía, etc.) ese
// paso se omite solo; los pasos sin `element` se muestran centrados.

export interface SeccionGuia {
  id: string
  titulo: string
  descripcion: string
  /** Se llama justo antes de mostrar la sección (después de `preparar`). */
  pasos: () => DriveStep[]
  /** Deja la pantalla lista para la sección (ej. abrir un panel). */
  preparar?: () => void | Promise<void>
  /** Deshace lo que hizo `preparar` al terminar o cerrar la sección. */
  limpiar?: () => void
}

/** Selector CSS para un elemento marcado con data-guia="nombre". */
export const sel = (nombre: string) => `[data-guia="${nombre}"]`

/** Espera (hasta `ms`) a que aparezca un elemento; no falla si no aparece. */
export async function esperarElemento(selector: string, ms = 2500): Promise<Element | null> {
  const inicio = Date.now()
  while (Date.now() - inicio < ms) {
    const el = document.querySelector(selector)
    if (el) return el
    await new Promise(r => setTimeout(r, 80))
  }
  return null
}

function visible(selector: string): boolean {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

function pasosDisponibles(pasos: DriveStep[]): DriveStep[] {
  return pasos.filter(p => typeof p.element !== 'string' || visible(p.element))
}

let enCurso = false

/** Corre una sección; resuelve true si la persona llegó al final, false si la cerró. */
function correrSeccion(seccion: SeccionGuia, pasos: DriveStep[], esUltima: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    let completada = false
    const d = driver({
      steps: pasos,
      showProgress: true,
      progressText: `${seccion.titulo} · {{current}} de {{total}}`,
      nextBtnText: 'Siguiente →',
      prevBtnText: '← Anterior',
      doneBtnText: esUltima ? 'Terminar' : 'Siguiente sección →',
      popoverClass: 'guia-crm',
      overlayOpacity: 0.6,
      stagePadding: 6,
      stageRadius: 10,
      smoothScroll: true,
      allowClose: true,
      onNextClick: (_el, _step, { driver: drv }) => {
        if (drv.isLastStep()) completada = true
        drv.moveNext()
      },
      onDestroyed: () => resolve(completada),
    })
    d.drive()
  })
}

/** Muestra las secciones en orden. Si la persona cierra una, no sigue con las demás. */
export async function iniciarGuia(secciones: SeccionGuia[]): Promise<void> {
  if (enCurso) return
  enCurso = true
  try {
    for (let i = 0; i < secciones.length; i++) {
      const seccion = secciones[i]
      await seccion.preparar?.()
      const pasos = pasosDisponibles(seccion.pasos())
      if (pasos.length === 0) { seccion.limpiar?.(); continue }
      const completada = await correrSeccion(seccion, pasos, i === secciones.length - 1)
      seccion.limpiar?.()
      if (!completada) break
    }
  } finally {
    enCurso = false
  }
}
