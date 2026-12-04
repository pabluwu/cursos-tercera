import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import RoleGuard from './components/RoleGuard'
import AppShell from './layout/AppShell'
import Login from './pages/Login'
import PasswordResetConfirm from './pages/PasswordResetConfirm'
import PasswordResetRequest from './pages/PasswordResetRequest'
import { useAuth } from './store/auth'
import Curso from './pages/alumno/Curso'
import Examen from './pages/alumno/Examen'
import Leccion from './pages/alumno/Leccion'
import MisCursos from './pages/alumno/MisCursos'
import Resultado from './pages/alumno/Resultado'
import GestionCursos from './pages/profesor/GestionCursos'
import CursoLayout from './pages/profesor/CursoLayout'
import EditorCurso from './pages/profesor/EditorCurso'
import BancoPreguntas from './pages/profesor/BancoPreguntas'
import Evaluaciones from './pages/profesor/Evaluaciones'
import Mensajes from './pages/profesor/Mensajes'
import Alumnos from './pages/profesor/Alumnos'
import Estadisticas from './pages/profesor/Estadisticas'
import Usuarios from './pages/admin/Usuarios'
import AdminCursos from './pages/admin/Cursos'
import Inscripciones from './pages/admin/Inscripciones'
import Intentos from './pages/admin/Intentos'
import Reportes from './pages/admin/Reportes'
import Auditoria from './pages/admin/Auditoria'

function Privado() {
  const token = useAuth((s) => s.accessToken)
  if (!token) return <Navigate to="/login" replace />
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/password-reset" element={<PasswordResetRequest />} />
      <Route path="/password-reset/confirm" element={<PasswordResetConfirm />} />
      <Route element={<Privado />}>
        <Route element={<AppShell />}>
          <Route element={<RoleGuard vistas={['alumno']} />}>
            <Route index element={<MisCursos />} />
            <Route path="cursos/:id" element={<Curso />} />
            <Route path="lecciones/:id" element={<Leccion />} />
            <Route path="examen/:id" element={<Examen />} />
            <Route path="resultado/:id" element={<Resultado />} />
          </Route>
          <Route element={<RoleGuard vistas={['profesor', 'admin']} />}>
            <Route path="gestion" element={<GestionCursos />} />
            <Route path="gestion/cursos/:id" element={<CursoLayout />}>
              <Route index element={<EditorCurso />} />
              <Route path="preguntas" element={<BancoPreguntas />} />
              <Route path="evaluaciones" element={<Evaluaciones />} />
              <Route path="alumnos" element={<Alumnos />} />
              <Route path="mensajes" element={<Mensajes />} />
              <Route path="estadisticas" element={<Estadisticas />} />
            </Route>
          </Route>
          <Route element={<RoleGuard vistas={['admin']} />}>
            <Route path="admin" element={<Usuarios />} />
            <Route path="admin/cursos" element={<AdminCursos />} />
            <Route path="admin/inscripciones" element={<Inscripciones />} />
            <Route path="admin/intentos" element={<Intentos />} />
            <Route path="admin/reportes" element={<Reportes />} />
            <Route path="admin/auditoria" element={<Auditoria />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
