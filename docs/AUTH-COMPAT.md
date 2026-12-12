# Frontend v0.2.1-alpha.1 compatibility patch

Apply only to the tested Frontend v0.2.0 repository. This patch requires Backend v0.3.0-alpha.1, not v0.2.0. Preserve `.env.local`, `.git`, `yarn.lock`, all unrelated files. `NEXT_PUBLIC_API_URL=http://localhost:9000/api/v1`. No added dependencies. Login, automatic refresh on 401 with per-session single-flight, logout revocation, role labels, operator-only acknowledge/pause/polling actions. Server-side RBAC remains authoritative. Admin screens retained. User create/edit/role/status APIs are tested in Swagger in this stage; no User/Site/Audit UI or WebSocket yet.

Both tokens temporarily stored in sessionStorage for reload compatibility; not immune to XSS. Old access-only stored session is discarded. A fresh login is required. If logout network request fails, UI warns that server-side revocation is unconfirmed. A lost refresh response or a copied browser session in two tabs can trigger replay revocation; sign in again. No auto retry of non-401 errors. Keep REST polling for now.

```bash
yarn install --frozen-lockfile
yarn test
yarn lint
yarn build
yarn typecheck
yarn dev
```

Check admin, operator and viewer. Use Browser Network to verify refresh only once when multiple concurrent requests fail with 401. After logout, old access token must fail. Check operator cannot edit device host/collector name, viewer sees only read controls. User management is Swagger-only until later milestone. Full browser integration and Next build have not been executed in the authoring environment. Existing 10 pure tests plus 4 new tests passed with global TypeScript.
