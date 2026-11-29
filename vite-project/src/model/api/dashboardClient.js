import { URL_API, criarHttpClient } from './httpClient.js'

// Origem dos dados do dashboard (Visão Geral). Enquanto o backend só aceita periodo=HOJE,
// VITE_DASHBOARD_API_URL aponta para o mock (npm run api, http://localhost:3001), que serve os 5
// períodos. Quando o backend aceitar todos, basta remover essa variável do .env: o dashboard
// volta a usar VITE_API_URL, sem mudar mais nada no código.
const dashboardClient = criarHttpClient(import.meta.env.VITE_DASHBOARD_API_URL || URL_API)

export default dashboardClient
