# Cursos · Tercera Compañía (frontend)

Vite + React 19 + TypeScript + Tailwind 3. Consume la API `/api/cursos/` de django-tercera.

## Correr en local

```bash
cp .env.example .env.local     # VITE_API_ORIGIN=http://127.0.0.1:8000
npm install
npm run dev                    # http://localhost:5173
npm run build                  # tsc -b + vite build
npm run lint
```

Requiere el backend corriendo (`python manage.py runserver 8000`) con CORS habilitado para `http://localhost:5173`.
Usuarios demo (`seed_calma --demo-users`, clave `cursos1234`): alumno 11111111-1, profesor 22222222-2, admin 33333333-3.
