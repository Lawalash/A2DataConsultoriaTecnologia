import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cpu,
  HardDrive,
  Loader2,
  MessageSquare,
  RefreshCw,
  Server,
  Smartphone,
} from 'lucide-react';
import { cockpitService } from '../../../services/cockpitService';

const formatUptime = (sec) => {
  const s = Number(sec) || 0;
  if (s <= 0) return '—';
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
};

const formatGB = (mb) => `${((Number(mb) || 0) / 1024).toFixed(1)} GB`;

const SvgDonutGauge = ({ pct, label, sublabel, color = '#2563EB' }) => {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  const toneColor =
    clamped >= 85 ? '#DC2626' : clamped >= 65 ? '#D97706' : color;

  return (
    <div className="cockpit-vps-gauge-card">
      <div className="cockpit-gauge">
        <svg viewBox="0 0 88 88" width="88" height="88" aria-label={label}>
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="8"
          />
          <circle
            cx="44"
            cy="44"
            r={r}
            fill="none"
            stroke={toneColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform="rotate(-90 44 44)"
          />
          <text
            x="44"
            y="48"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fill="#0F172A"
          >
            {Math.round(clamped)}%
          </text>
        </svg>
      </div>
      <div className="cockpit-vps-gauge-card__meta">
        <span className="cockpit-vps-gauge-card__label">{label}</span>
        <span className="cockpit-vps-gauge-card__sub">{sublabel}</span>
      </div>
    </div>
  );
};

const VpsMonitorPanel = ({ onNotify }) => {
  const [state, setState] = useState({
    host: null,
    containers: [],
    instances: [],
    analytics: [],
    totals: null,
    hostError: null,
    loading: false,
    error: null,
    lastUpdated: null,
  });
  const [autoRefresh, setAutoRefresh] = useState(false);

  const handleRefresh = useCallback(async (silent = false) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await cockpitService.getVpsTelemetry();
      setState({
        host: res?.host || null,
        containers: Array.isArray(res?.containers) ? res.containers : [],
        instances: Array.isArray(res?.instances) ? res.instances : [],
        analytics: Array.isArray(res?.analytics) ? res.analytics : [],
        totals: res?.totals || null,
        hostError: res?.hostError || null,
        loading: false,
        error: res?.ok === false ? res.error || 'Falha ao obter telemetria.' : null,
        lastUpdated: new Date().toLocaleTimeString('pt-BR'),
      });
    } catch (err) {
      const msg = err.message || 'Erro ao consultar telemetria da VPS.';
      setState((prev) => ({ ...prev, loading: false, error: msg }));
      if (!silent && onNotify) onNotify(msg, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    handleRefresh(true);
  }, [handleRefresh]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      handleRefresh(true);
    }, 30_000);
    return () => clearInterval(timer);
  }, [autoRefresh, handleRefresh]);

  const instancesSummary = useMemo(() => {
    const openCount = state.instances.filter((i) => i.state === 'open').length;
    return { openCount, total: state.instances.length };
  }, [state.instances]);

  const maxContainerMem = useMemo(() => {
    const vals = state.containers.map((c) => Number(c.mem_mb) || 0);
    return Math.max(256, ...vals);
  }, [state.containers]);

  const maxAnalyticsVal = useMemo(() => {
    let m = 4;
    state.analytics.forEach((d) => {
      const sumSent = (d.billing_sent || 0) + (d.campaign_sent || 0);
      const sumErr = (d.billing_error || 0) + (d.campaign_error || 0);
      m = Math.max(m, sumSent + sumErr);
    });
    return m;
  }, [state.analytics]);

  const isOnline = Boolean(state.host?.ok);

  return (
    <div className="cockpit-vps-wrap">
      {/* Header bar */}
      <div className="cockpit-vps-toolbar">
        <div className="cockpit-vps-toolbar__left">
          <span
            className={`cockpit-pill cockpit-pill--${
              isOnline ? 'success' : state.loading ? 'muted' : 'danger'
            }`}
          >
            <span className="cockpit-dot" />
            {isOnline
              ? `VPS Online · Uptime ${formatUptime(state.host.uptime_sec)}`
              : state.loading
              ? 'Consultando VPS...'
              : 'VPS Offline / Sem resposta'}
          </span>
          {state.lastUpdated && (
            <span className="cockpit__muted-count">
              Atualizado às {state.lastUpdated}
            </span>
          )}
        </div>

        <div className="cockpit-vps-toolbar__right">
          <label className="cockpit-switch">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>Auto-refresh 30s</span>
          </label>
          <button
            type="button"
            className="cockpit-btn cockpit-btn--ghost cockpit-btn--sm"
            onClick={() => handleRefresh(false)}
            disabled={state.loading}
          >
            {state.loading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <RefreshCw size={15} />
            )}
            <span>{state.loading ? 'Atualizando...' : 'Atualizar'}</span>
          </button>
        </div>
      </div>

      {(state.error || state.hostError) && (
        <div className="cockpit-banner cockpit-banner--warning">
          <AlertTriangle size={18} />
          <span>{state.error || state.hostError}</span>
        </div>
      )}

      {/* 4 Gauges */}
      <div className="cockpit-vps-gauges">
        <SvgDonutGauge
          pct={state.host?.cpu_pct ?? 0}
          label="CPU Host"
          sublabel="Contabo 4 vCPU"
          color="#2563EB"
        />
        <SvgDonutGauge
          pct={state.host?.mem_pct ?? 0}
          label="Memória RAM"
          sublabel={
            state.host
              ? `${formatGB(state.host.mem_used_mb)} / ${formatGB(state.host.mem_total_mb)}`
              : '—'
          }
          color="#0284C7"
        />
        <SvgDonutGauge
          pct={state.host?.disk_pct ?? 0}
          label="Disco SSD"
          sublabel={
            state.host
              ? `${formatGB(state.host.disk_used_mb)} / ${formatGB(state.host.disk_total_mb)}`
              : '—'
          }
          color="#7C3AED"
        />
        <div className="cockpit-vps-gauge-card">
          <div className="cockpit-vps-wa-badge">
            <Smartphone size={22} />
            <strong>
              {instancesSummary.openCount}/{instancesSummary.total}
            </strong>
          </div>
          <div className="cockpit-vps-gauge-card__meta">
            <span className="cockpit-vps-gauge-card__label">Instâncias WhatsApp</span>
            <span className="cockpit-vps-gauge-card__sub">
              {instancesSummary.openCount} conectada(s) na Evolution
            </span>
          </div>
        </div>
      </div>

      {/* Instances Pills */}
      <div className="cockpit-panel">
        <div className="cockpit__section-head" style={{ marginBottom: '12px' }}>
          <h3 className="cockpit-vps-subhead">
            <Activity size={16} /> Instâncias Evolution API (`77.216.150.240`)
          </h3>
        </div>
        <div className="cockpit-vps-instances">
          {state.instances.length > 0 ? (
            state.instances.map((inst) => {
              const isOpen = inst.state === 'open';
              return (
                <div key={inst.name} className="cockpit-vps-instance-pill">
                  <span className="cockpit-mono" style={{ fontWeight: 600 }}>
                    {inst.name}
                  </span>
                  <span
                    className={`cockpit-pill cockpit-pill--${
                      isOpen ? 'success' : inst.state === 'connecting' ? 'warning' : 'danger'
                    }`}
                  >
                    <span className="cockpit-dot" />
                    {inst.state}
                  </span>
                </div>
              );
            })
          ) : (
            <span className="cockpit__muted-count">Nenhuma instância retornada.</span>
          )}
        </div>
      </div>

      {/* Containers + 14-day Analytics */}
      <div className="cockpit-vps-grid-2">
        <div className="cockpit-panel">
          <div className="cockpit__section-head" style={{ marginBottom: '12px' }}>
            <h3 className="cockpit-vps-subhead">
              <Server size={16} /> Containers Docker ({state.containers.length})
            </h3>
          </div>
          <div className="cockpit-vps-bars">
            {state.containers.length > 0 ? (
              state.containers.map((c) => {
                const memMb = Number(c.mem_mb) || 0;
                const cpuPct = Number(c.cpu_pct) || 0;
                const widthPct = Math.max(4, Math.min(100, Math.round((memMb / maxContainerMem) * 100)));
                return (
                  <div key={c.name} className="cockpit-vps-bar-row">
                    <div className="cockpit-vps-bar-row__head">
                      <span className="cockpit-mono">{c.name}</span>
                      <span className="cockpit__muted-count">
                        <Cpu size={12} style={{ verticalAlign: 'middle' }} /> {cpuPct.toFixed(1)}% ·{' '}
                        <HardDrive size={12} style={{ verticalAlign: 'middle' }} /> {memMb.toFixed(0)} MB
                      </span>
                    </div>
                    <svg viewBox="0 0 300 8" width="100%" height="8" preserveAspectRatio="none">
                      <rect x="0" y="0" width="300" height="8" rx="4" fill="#E2E8F0" />
                      <rect
                        x="0"
                        y="0"
                        width={Math.round((widthPct / 100) * 300)}
                        height="8"
                        rx="4"
                        fill="#2563EB"
                      />
                    </svg>
                  </div>
                );
              })
            ) : (
              <span className="cockpit__muted-count">Sem dados de containers no momento.</span>
            )}
          </div>
        </div>

        <div className="cockpit-panel">
          <div className="cockpit__section-head" style={{ marginBottom: '12px' }}>
            <h3 className="cockpit-vps-subhead">
              <MessageSquare size={16} /> Disparos WhatsApp (Últimos 14 dias)
            </h3>
            {state.totals && (
              <span className="cockpit__muted-count">
                Cobrança: {state.totals.billing_sent} · Campanha: {state.totals.campaign_sent}
              </span>
            )}
          </div>

          <div className="cockpit-vps-analytics">
            <svg viewBox="0 0 420 140" width="100%" height="140" role="img" aria-label="Disparos 14 dias">
              <line x1="0" y1="115" x2="420" y2="115" stroke="#E2E8F0" strokeWidth="1" />
              {state.analytics.map((day, idx) => {
                const slotW = 420 / Math.max(1, state.analytics.length);
                const x = idx * slotW + 5;
                const barW = Math.max(8, slotW - 10);
                const maxH = 100;
                const billH = Math.round(((day.billing_sent || 0) / maxAnalyticsVal) * maxH);
                const campH = Math.round(((day.campaign_sent || 0) / maxAnalyticsVal) * maxH);
                const errH = Math.round(
                  (((day.billing_error || 0) + (day.campaign_error || 0)) / maxAnalyticsVal) * maxH,
                );

                return (
                  <g key={day.date}>
                    <title>
                      {`${day.label}: Cobrança ${day.billing_sent}, Campanha ${day.campaign_sent}, Erros ${
                        (day.billing_error || 0) + (day.campaign_error || 0)
                      }`}
                    </title>
                    {billH > 0 && (
                      <rect
                        x={x}
                        y={115 - billH}
                        width={barW}
                        height={billH}
                        rx="2"
                        fill="#2563EB"
                      />
                    )}
                    {campH > 0 && (
                      <rect
                        x={x}
                        y={115 - billH - campH}
                        width={barW}
                        height={campH}
                        rx="2"
                        fill="#059669"
                      />
                    )}
                    {errH > 0 && (
                      <rect
                        x={x}
                        y={115 - billH - campH - errH}
                        width={barW}
                        height={errH}
                        rx="2"
                        fill="#DC2626"
                      />
                    )}
                    {idx % 2 === 0 && (
                      <text
                        x={x + barW / 2}
                        y="132"
                        textAnchor="middle"
                        fontSize="9"
                        fill="#64748B"
                      >
                        {day.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            <div className="cockpit-vps-legend">
              <span><i style={{ background: '#2563EB' }} /> Cobrança</span>
              <span><i style={{ background: '#059669' }} /> Prospecção</span>
              <span><i style={{ background: '#DC2626' }} /> Erros</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VpsMonitorPanel;
