# Beauty Akademiet (.NET + Vue)

- `frontend/` contains the Vue 3/Vite UI extracted from `beautyakademiet-2`.
- `backend/` will contain the ASP.NET Core Web API.

The Vue development server runs at `http://localhost:5173` and proxies `/api` requests to `https://localhost:7001`.

## Run locally

Open two PowerShell terminals from this directory.

Backend:

```powershell
dotnet run --project .\backend\BeautyAkademiet.Api --launch-profile https
```

Frontend:

```powershell
cd .\frontend
npm run dev
```

Verify the API at `https://localhost:7001/api/health`.
