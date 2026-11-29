# PROJECT_CONTEXT.md — A2 Data Consultoria e Tecnologia (`A2DATASITE`)

## Visão Geral
Site institucional, landing pages de soluções e **Cockpit Central (`/admin`)** da A2 Data, hospedado na Vercel e apoiado no projeto Supabase **`A2DATASITE`** (`poosjrfdtcszcmxmptuq`).

## Infraestrutura de Produção (VPS Contabo)
- **Servidor:** Contabo Cloud VPS 4 (`77.216.150.240`, 4 vCPU, 8 GB RAM)
- **Evolution API v2 (`v2.3.7`):** Stack Docker em `/opt/a2data-evo/` (`evolution_api`, `evo_postgres`, `evo_redis`, `evo_caddy` com TLS automático via Caddy na rede `a2data-evo_default`).
- **Endpoint público Evolution API:** `https://evo.77.216.150.240.nip.io`
- **Endpoint de Telemetria da VPS (Read-Only):** `https://metrics.77.216.150.240.nip.io/stats`
  - Serviço local `a2data-monitor.service` (`systemd`, Node.js nativo em `/opt/a2data-monitor/server.mjs`, escutando em `127.0.0.1:9105` e `172.18.0.1:9105`).
  - Protegido por `Authorization: Bearer <VPS_METRICS_TOKEN>` e cache em memória de 5s.

## Isolamento Multi-Instância na Evolution API
Três instâncias independentes operam na mesma Evolution API v2 (proibido alterar/reiniciar instâncias de produção de clientes):
1. `alvesbarber` — Alves Barber Club (produção 24/7)
2. `rvacaiteria` — RV Açaíteria + agente `/opt/rvacaiteria-agent` em `https://bot-rv.77.216.150.240.nip.io` (produção 24/7)
3. `a2data` — Instância comercial e de cobrança exclusiva do Cockpit `A2DATASITE`

## Secrets no Supabase (`A2DATASITE`)
Configurados exclusivamente no backend (Edge Functions):
- `EVOLUTION_API_URL` (`https://evo.77.216.150.240.nip.io`)
- `EVOLUTION_API_KEY`
- `EVOLUTION_INSTANCE_NAME` (`a2data`)
- `VPS_METRICS_URL` (`https://metrics.77.216.150.240.nip.io/stats`)
- `VPS_METRICS_TOKEN`
- `PROJECT_KEY_*` (chaves `service_role` dos projetos monitorados pelo `admin-project-bridge`)
