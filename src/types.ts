export type Rol = 'alumno' | 'profesor' | 'admin'
export type EstadoAlumno = 'en_curso' | 'examen_disponible' | 'aprobado' | 'reprobado' | 'completado' | 'vencido'
export type EstadoCurso = 'borrador' | 'publicado' | 'archivado'
export type TipoLeccion = 'video' | 'presentacion'

export interface Me {
  id: number
  nombre: string
  rut: string
  roles: Rol[]
  vista_activa: Rol
}

export interface CursoResumen {
  id: number
  titulo: string
  descripcion: string
  imagen: string | null
  progreso_pct: number
  lecciones_total: number
  lecciones_completadas: number
  estado_alumno: EstadoAlumno
  preview: boolean
  fecha_limite: string | null
  dias_restantes: number | null
  vencido: boolean
}

export interface LeccionItem {
  id: number
  orden: number
  titulo: string
  tipo: TipoLeccion
  duracion_min: number
  completada: boolean
  bloqueada: boolean
}

export interface ModuloCurso {
  id: number
  orden: number
  codigo: string
  titulo: string
  descripcion: string
  lecciones: LeccionItem[]
}

export interface CursoDetalle {
  id: number
  titulo: string
  descripcion: string
  imagen: string | null
  preview: boolean
  progreso_pct: number
  estado_alumno: EstadoAlumno
  siguiente_leccion_id: number | null
  evaluacion: { id: number; titulo: string } | null
  modulos: ModuloCurso[]
  fecha_limite: string | null
  dias_restantes: number | null
  vencido: boolean
}

export interface LeccionDetalle {
  id: number
  curso_id: number
  modulo: { id: number; codigo: string; titulo: string }
  titulo: string
  descripcion: string
  tipo: TipoLeccion
  video_url: string | null
  archivo_url: string | null
  duracion_min: number
  completada: boolean
  preview: boolean
  anterior_id: number | null
  siguiente_id: number | null
  siguiente_bloqueada: boolean
  segundos_vistos: number
  controla_avance: boolean
}

export interface CompleteResp {
  completada: boolean
  preview: boolean
  siguiente_id: number | null
  progreso_pct: number
}

export interface IntentoResumen {
  id: number
  enviado_en: string | null
  correctas: number
  total: number
  porcentaje: number
  aprobado: boolean
}

export interface ExamenStatus {
  id: number
  titulo: string
  curso_id: number
  disponible: boolean
  motivo: string | null
  nota_minima_pct: number
  correctas_requeridas: number
  total_preguntas: number
  intentos_max: number
  intentos_extra: number
  intentos_usados: number
  intentos_restantes: number
  aprobado: boolean
  mejor_porcentaje: number | null
  intento_abierto_id: number | null
  intentos: IntentoResumen[]
  preview: boolean
}

export interface PreguntaExamen {
  id: number
  enunciado: string
  tipo: string
  alternativas: { id: number; texto: string }[]
}

export interface StartResp {
  intento_id: number | null
  preview: boolean
  preguntas: PreguntaExamen[]
}

export interface Retro {
  pregunta_id: number
  enunciado: string
  explicacion: string
  alternativas: { id: number; texto: string }[]
  alternativa_elegida_id: number | null
  alternativa_correcta_id: number
  es_correcta: boolean
}

export interface IntentoDetalle {
  id: number
  evaluacion_id: number
  curso_id: number
  enviado_en: string | null
  correctas: number
  total: number
  porcentaje: number
  aprobado: boolean
  correctas_requeridas: number
  intentos_restantes: number
  retroalimentacion: Retro[] | null
}

// ---------- Gestión ----------
export interface LeccionGestion {
  id: number
  modulo: number
  orden: number
  titulo: string
  descripcion: string
  tipo: TipoLeccion
  video_url: string
  archivo: string | null
  duracion_min: number
  publicada: boolean
}

export interface ModuloGestion {
  id: number
  curso: number
  orden: number
  codigo: string
  titulo: string
  descripcion: string
  lecciones?: LeccionGestion[]
}

export interface CursoGestion {
  id: number
  titulo: string
  descripcion: string
  imagen: string | null
  estado: EstadoCurso
  profesores: number[]
  profesores_detalle: { id: number; nombre: string }[]
  num_alumnos: number
  num_lecciones: number
  fecha_fin: string | null
  dias_recordatorio: number[]
  creado_en: string
  actualizado_en: string
  modulos?: ModuloGestion[]
}

export interface AlternativaG {
  id?: number
  texto: string
  es_correcta: boolean
  orden: number
}

export interface PreguntaGestion {
  id: number
  curso: number
  modulo: number | null
  tipo: 'multiple' | 'vf'
  enunciado: string
  explicacion: string
  activa: boolean
  alternativas: AlternativaG[]
}

export interface EvaluacionGestion {
  id: number
  curso: number
  titulo: string
  nota_minima_pct: number
  intentos_max: number
  preguntas: number[]
  aleatorio_preguntas: boolean
  aleatorio_alternativas: boolean
  requiere_lecciones: boolean
  mostrar_respuestas: boolean
}

export interface AlumnoGestion {
  inscripcion_id: number
  usuario_id: number
  nombre: string
  rut: string
  progreso_pct: number
  lecciones_completadas: number
  intentos: { id: number; porcentaje: number; aprobado: boolean; enviado_en: string | null }[]
  aprobado: boolean
  mejor_porcentaje: number | null
  asistio_presencial: boolean
  fecha_asistencia: string | null
  estado_alumno: EstadoAlumno
  fecha_limite: string | null
  dias_restantes: number | null
  vencido: boolean
}

export interface StatPregunta {
  pregunta_id: number
  enunciado: string
  modulo_codigo: string | null
  respuestas: number
  correctas: number
  pct_acierto: number
}

// ---------- Admin ----------
export interface UsuarioAdmin {
  id: number
  nombre: string
  rut: string
  email: string
  cia: string | null
  is_active: boolean
  roles: Rol[]
}

export interface IntentoAdmin {
  id: number
  usuario_id: number
  usuario_nombre: string
  evaluacion_id: number
  evaluacion_titulo: string
  iniciado_en: string
  enviado_en: string | null
  porcentaje: number | null
  aprobado: boolean
  anulado: boolean
}

export interface ReporteCurso {
  id: number
  titulo: string
  inscritos: number
  en_curso: number
  aprobados: number
  reprobados: number
  completados: number
  vencidos: number
  asistencia_presencial: number
  progreso_promedio: number
}

export interface AuditoriaItem {
  id: number
  usuario_nombre: string
  accion: string
  objeto: string
  detalle: unknown
  fecha: string
}

// ---------- Mensajes ----------
export type FiltroMensaje = 'todos' | 'sin_terminar' | 'no_aprobados' | 'vencidos'

export interface MensajeGestion {
  id: number
  asunto: string
  cuerpo: string
  filtro: FiltroMensaje
  autor_nombre: string
  enviados: number
  fecha: string
}

export interface Destinatarios {
  total: number
  con_correo: number
  sin_correo: number
}

export interface AvisoCurso {
  id: number
  asunto: string
  cuerpo: string
  autor_nombre: string
  fecha: string
}
