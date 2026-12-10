import { nextTick } from 'vue'
import type { DriveStep } from 'driver.js'
import { esperarElemento, sel, type SeccionGuia } from '@/shared/guia/guia'

// Guía de Plan Liga · Afiliaciones (titulares y beneficiarios).
// Los elementos se marcan en List.vue, TitularesTable.vue y BeneficiariosDrawer.vue
// con data-guia="...". Los pasos cuyo elemento no está en pantalla (por permisos o
// porque la tabla está vacía) se omiten solos.

/** Abre un diálogo para la guía; devuelve false si el usuario no tiene permiso para usarlo. */
export interface DialogoGuia {
  abrir: () => boolean
  cerrar: () => void
}

export interface ContextoGuiaPlanLiga {
  /** Abre el panel de beneficiarios del primer titular de la tabla; false si no hay titulares. */
  abrirBeneficiariosPrimerTitular: () => boolean
  cerrarBeneficiarios: () => void
  nuevoTitular: DialogoGuia
  importar: DialogoGuia
  tiposPlan: DialogoGuia
  fechaGrupo: DialogoGuia
}

/** Sección que abre un diálogo, recorre sus partes y lo cierra al terminar. */
function seccionDialogo(opts: {
  id: string
  titulo: string
  descripcion: string
  dialogo: DialogoGuia
  /** Elemento que indica que el diálogo ya se pintó. */
  esperar: string
  pasos: () => DriveStep[]
  sinPermiso: string
}): SeccionGuia {
  let abierto = false
  return {
    id: opts.id,
    titulo: opts.titulo,
    descripcion: opts.descripcion,
    preparar: async () => {
      abierto = opts.dialogo.abrir()
      if (!abierto) return
      await nextTick()
      await esperarElemento(sel(opts.esperar))
    },
    limpiar: () => {
      if (abierto) opts.dialogo.cerrar()
      abierto = false
    },
    pasos: () => abierto ? opts.pasos() : [paso(undefined, opts.titulo, opts.sinPermiso)],
  }
}

const paso = (element: string | undefined, title: string, description: string, side: 'top' | 'bottom' | 'left' | 'right' = 'bottom'): DriveStep =>
  element
    ? { element: sel(element), popover: { title, description, side, align: 'start' } }
    : { popover: { title, description } }

export function crearSeccionesGuiaPlanLiga(ctx: ContextoGuiaPlanLiga): SeccionGuia[] {
  let panelAbierto = false

  return [
    {
      id: 'vista-general',
      titulo: 'Vista general y búsqueda',
      descripcion: 'Indicadores, buscador, filtros y páginas',
      pasos: () => [
        paso(undefined, 'Plan Liga · Afiliaciones',
          'Aquí se gestionan los <b>titulares</b> del Plan Liga y sus <b>beneficiarios</b>. Esta parte muestra cómo encontrar a una persona.'),
        paso('indicadores', 'Indicadores',
          'Total de <b>titulares activos</b> y de <b>beneficiarios activos</b> en todo el programa (no dependen de los filtros).'),
        paso('buscador', 'Buscador',
          'Escribe una <b>cédula</b>, un <b>nombre</b>, una <b>empresa</b> o un <b>correo</b>. La tabla se filtra mientras escribes.'),
        paso('filtros', 'Filtros',
          'Combina <b>estado</b> (activo/inactivo), <b>plan contratado</b>, <b>sexo biológico</b> y <b>rango de edad</b>. Se suman a la búsqueda.'),
        paso('contador', 'Resultados',
          'Cuántos titulares se ven en esta página frente al total que cumple la búsqueda y los filtros.'),
        paso('paginacion', 'Páginas',
          'Si hay muchos resultados, muévete entre páginas con estas flechas.', 'top'),
      ],
    },
    {
      id: 'acciones',
      titulo: 'Acciones principales',
      descripcion: 'Crear, importar, exportar y ajustes por grupo',
      pasos: () => [
        paso('btn-nuevo-titular', 'Nuevo titular',
          'Abre el formulario para afiliar un titular. Campos clave:<br>• <b>Plan contratado</b>: define el cupo de beneficiarios (Estándar = 4). Elegir otro plan es solo para Comercial y Admin.<br>• <b>Tipo de plan</b>: empresa o grupo al que pertenece (LIGA, PARTICULAR…).<br>• <b>Fecha de inscripción</b>: no puede ser de hace más de 2 meses.', 'left'),
        paso('btn-importar', 'Importar Excel',
          'Carga masiva de titulares y beneficiarios desde un archivo. Primero eliges el tipo de operación y luego subes el archivo.', 'left'),
        paso('btn-tipos-plan', 'Convenios',
          'Catálogo de convenios: las opciones del campo <b>Tipo de plan</b>. Desde aquí se agregan convenios nuevos (solo Comercial y Admin).', 'left'),
        paso('btn-fecha-grupo', 'Fecha de ingreso por grupo o empresa',
          'Cambia de una sola vez la fecha de ingreso de <b>todos los titulares y beneficiarios activos</b> de una empresa, grupo o tipo de plan. Antes de aplicar muestra cuántas personas se van a modificar.', 'left'),
        paso('btn-exportar', 'Exportar',
          'Descarga un Excel con los titulares y beneficiarios que cumplen la <b>búsqueda y filtros actuales</b>.', 'left'),
      ],
    },
    seccionDialogo({
      id: 'form-titular',
      titulo: 'Formulario de nuevo titular',
      descripcion: 'Campo por campo, cómo afiliar un titular',
      dialogo: ctx.nuevoTitular,
      esperar: 'tf-nombre',
      sinPermiso: 'No tienes permiso para crear titulares, por eso no se puede abrir el formulario.',
      pasos: () => [
        paso(undefined, 'Nuevo titular',
          'Este es el formulario que se abre con <b>Nuevo titular</b>. Lo abrimos solo para mostrarlo: no se guarda nada. Los campos con <b>*</b> son obligatorios.'),
        paso('tf-nombre', 'Nombre completo',
          'Cuatro casillas: primer y segundo nombre, primer y segundo apellido. Como mínimo hace falta <b>un nombre y un apellido</b>.'),
        paso('tf-tipo-doc', 'Documento',
          'Elige el <b>tipo de documento</b> y escribe el número al lado. No se puede afiliar dos veces el mismo documento.'),
        paso('tf-sexo', 'Datos personales',
          'Fecha de nacimiento, correo, teléfono y <b>sexo biológico</b>. El correo se usa para el correo de registro.'),
        paso('tf-departamento', 'Ubicación',
          'Primero el <b>departamento</b> y luego la <b>ciudad</b>. Si cambias el departamento, la ciudad se limpia para no quedar mal combinada.'),
        paso('tf-empresa', 'Empresa', 'Empresa del titular (opcional).'),
        paso('tf-plan', 'Plan contratado',
          'Define el <b>cupo de beneficiarios</b>. Estándar = 4. Elegir otro plan es solo para <b>Comercial y Admin</b>; para los demás queda en Estándar.'),
        paso('tf-tipo-plan', 'Tipo de plan',
          'Empresa o grupo al que pertenece el titular (LIGA, PARTICULAR…). Las opciones salen del catálogo <b>Convenios</b>; sus beneficiarios heredan este valor.'),
        paso('tf-eps', 'EPS', 'EPS del titular (obligatoria). Si no está en la lista, usa <b>Otra EPS</b>.'),
        paso('tf-plan-salud', 'Plan complementario',
          'Marca <b>Sí</b> si el titular tiene plan complementario de salud y escribe cuál.'),
        paso('tf-fecha', 'Fecha de inscripción',
          'Por defecto es hoy. Al crear un titular <b>no puede ser de hace más de 2 meses</b>.', 'top'),
        paso('tf-correo', 'Correo de registro',
          'Si lo marcas, al crear el titular se le envía el <b>correo de registro</b> a su correo.', 'top'),
        paso('tf-guardar', 'Crear titular',
          'Valida los campos y crea el titular. Si falta algo, el campo se marca en rojo con el motivo.', 'top'),
      ],
    }),
    seccionDialogo({
      id: 'importar',
      titulo: 'Importar Excel',
      descripcion: 'Carga masiva paso a paso',
      dialogo: ctx.importar,
      esperar: 'imp-tipo',
      sinPermiso: 'No tienes permiso para la importación masiva, por eso no se puede abrir.',
      pasos: () => [
        paso('imp-dialog', 'Importación masiva',
          'Sirve para hacer muchos cambios con un archivo en vez de uno por uno. Lo abrimos solo para mostrarlo: no se procesa nada.', 'left'),
        paso('imp-tipo', '1. Tipo de operación',
          '• <b>Agregar grupos</b>: crea titulares con sus beneficiarios.<br>• <b>Activar / Desactivar titular</b>: cambia el estado de titulares existentes por documento.<br>• <b>Activar / Desactivar beneficiario</b>: lo mismo para beneficiarios.'),
        paso('imp-plantilla', 'Plantilla',
          'Descarga el formato correcto para la operación elegida. Usa siempre esta plantilla para que el archivo se lea bien.'),
        paso('imp-paso2', '2. Plan o acción',
          'En <b>Agregar grupos</b> eliges el plan del archivo: cada titular va en una fila y sus beneficiarios justo debajo; deja al menos una fila vacía antes del siguiente titular.<br>En las otras operaciones eliges <b>Activar</b> o <b>Desactivar</b>.'),
        paso('imp-archivo', '3. Subir archivo',
          'Arrastra el archivo o haz clic para buscarlo. Formatos .xlsx, .xls o .csv, máximo 5 MB.', 'top'),
        paso('imp-procesar', 'Procesar archivo',
          'Se activa cuando hay un archivo. Al terminar muestra el total, cuántos se procesaron y cuántos tuvieron error, con el detalle. Si el archivo tiene errores de formato <b>no se ejecuta nada</b>.', 'top'),
      ],
    }),
    seccionDialogo({
      id: 'tipos-plan',
      titulo: 'Convenios',
      descripcion: 'Agregar opciones al campo Tipo de plan',
      dialogo: ctx.tiposPlan,
      esperar: 'tp-nuevo',
      sinPermiso: 'El catálogo de convenios solo lo pueden administrar Comercial y Admin.',
      pasos: () => [
        paso('tp-dialog', 'Convenios',
          'Catálogo de opciones del campo <b>Tipo de plan</b> del formulario de titular.', 'left'),
        paso('tp-nuevo', 'Agregar un convenio',
          'Escribe el nombre (máximo 30 caracteres) y pulsa <b>Agregar</b> o Enter. Si ya existe no se duplica, aunque esté escrito con otras mayúsculas.'),
        paso('tp-lista', 'Convenios existentes',
          'Todos los convenios disponibles, con buscador. Lo que agregues aparece de inmediato en el formulario de titular.', 'top'),
      ],
    }),
    seccionDialogo({
      id: 'fecha-grupo',
      titulo: 'Fecha de ingreso por grupo',
      descripcion: 'Cambiar la fecha a un grupo completo',
      dialogo: ctx.fechaGrupo,
      esperar: 'fg-grupo',
      sinPermiso: 'No tienes permiso para editar fechas de ingreso, por eso no se puede abrir.',
      pasos: () => [
        paso('fg-dialog', 'Fecha de ingreso por grupo o empresa',
          'Cambia de una vez la fecha de ingreso de <b>todos los titulares y beneficiarios activos</b> de un grupo. Lo abrimos solo para mostrarlo.', 'left'),
        paso('fg-grupo', 'Empresa, grupo o tipo de plan',
          'Busca y elige a quién aplicar el cambio: una empresa, un grupo o un tipo de plan.', 'left'),
        paso('fg-fecha', 'Nueva fecha de ingreso', 'La fecha que van a quedar teniendo todos.', 'left'),
        paso('fg-aplicar', 'Aplicar cambio',
          'Antes de guardar muestra <b>cuántos titulares y beneficiarios</b> se van a modificar y pide confirmación. Nada cambia hasta que pulses <b>Aceptar</b>.', 'top'),
      ],
    }),
    {
      id: 'tabla',
      titulo: 'Tabla de titulares',
      descripcion: 'Qué significa cada columna y cada botón',
      pasos: () => [
        paso('tabla', 'Tabla de titulares',
          'Cada fila es un titular. Vamos a ver las columnas más importantes y los botones de acción.', 'top'),
        paso('col-plan', 'Plan contratado',
          'El plan que define el <b>cupo de beneficiarios</b>. Si no tiene uno asignado, es <b>Estándar</b> (4 beneficiarios).'),
        paso('col-tipo-plan', 'Tipo de plan',
          'Empresa o grupo al que pertenece el titular. Sus beneficiarios heredan siempre este mismo tipo de plan.'),
        paso('col-beneficiarios', 'Beneficiarios',
          '<b>Activos / cupo</b> del titular; los puntos muestran los cupos usados. En rosado significa que ya llegó al límite. <b>Ver beneficiarios</b> abre su panel.'),
        paso('col-inscripcion', 'Inscripción',
          'Fecha de inscripción y si el titular está <b>Renovado</b> o <b>Sin renovar</b>.'),
        paso('col-estado', 'Estado', 'Si el titular está <b>Activo</b> o <b>Inactivo</b>.'),
        paso('accion-seguimiento', 'Registrar seguimiento',
          'Anota una llamada, correo, reunión, WhatsApp, mensaje o nota. Queda guardado en la <b>Bitácora de Relacionamiento</b>.', 'left'),
        paso('accion-editar', 'Editar',
          'Modifica los datos del titular. La fecha de inscripción y el estado no se cambian desde aquí.', 'left'),
        paso('accion-fecha', 'Editar fecha de inscripción',
          'Corrige la fecha de inscripción (sin el límite de 2 meses). Si el titular estaba inactivo, <b>también queda activado</b>.', 'left'),
        paso('accion-estado', 'Activar / desactivar',
          'Al <b>activar</b> se pide la fecha de ingreso (y opcionalmente aplicarla a su grupo o cambiar el plan). Al <b>desactivar</b> se pide confirmación. Desactivar requiere permiso.', 'left'),
        paso('accion-beneficiarios', 'Beneficiarios', 'Abre el panel con los beneficiarios del titular.', 'left'),
        paso('accion-reemplazar', 'Reemplazar titular',
          'Pone a otra persona como titular en lugar de esta. Sus beneficiarios pasan al nuevo titular y se registra en Servinte e INCLE. Solo para titulares activos.', 'left'),
      ],
    },
    {
      id: 'beneficiarios',
      titulo: 'Beneficiarios',
      descripcion: 'Panel de beneficiarios, cupos y acciones',
      preparar: async () => {
        panelAbierto = ctx.abrirBeneficiariosPrimerTitular()
        if (!panelAbierto) return
        await nextTick()
        await esperarElemento(sel('drawer-cupos'))
        // Espera a que cargue la lista (si el titular tiene beneficiarios).
        await esperarElemento(sel('bene-item'), 2000)
      },
      limpiar: () => {
        if (panelAbierto) ctx.cerrarBeneficiarios()
        panelAbierto = false
      },
      pasos: () => panelAbierto
        ? [
            paso('drawer', 'Panel de beneficiarios',
              'Se abre al pulsar <b>Ver beneficiarios</b> en un titular. Para la guía abrimos el primero de la tabla; no se cambia nada.', 'left'),
            paso('drawer-filtro', 'Activos / Inactivos', 'Cambia entre los beneficiarios activos y los inactivos del titular.', 'left'),
            paso('drawer-cupos', 'Cupos utilizados',
              'Beneficiarios activos frente al cupo del plan contratado. Si se llena, no se pueden agregar ni activar más.', 'left'),
            paso('bene-item', 'Beneficiario',
              'Cada tarjeta tiene sus acciones:<br>• <b>Seguimiento</b>: registro en la bitácora.<br>• <b>Editar</b> sus datos.<br>• <b>Desactivar / Activar</b> (activar pide fecha y requiere cupo libre).<br>• <b>Reemplazar</b> por otra persona.<br>• <b>Cambiar titular</b>: lo mueve a otro titular por documento.', 'left'),
            paso('drawer-agregar', 'Agregar beneficiario',
              'Crea un beneficiario para este titular. Muestra cuántos cupos van; si ya está lleno, aparece <b>Límite alcanzado</b>.', 'top'),
          ]
        : [
            paso(undefined, 'Beneficiarios',
              'No hay titulares en la tabla para mostrar el panel. Cuando haya, pulsa <b>Ver beneficiarios</b> en un titular para ver sus beneficiarios, sus cupos y agregar nuevos.'),
          ],
    },
  ]
}
