import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { AdminAuthError, requireMasterAdmin } from '../_shared/adminAuth.ts';
import {
  checkEvolutionInstance,
  fetchEvolutionInstances,
  getEvolutionQrCode,
  sendEvolutionMedia,
  sendEvolutionText,
} from '../_shared/evolution.ts';

type TemplateKey = 'd_minus_3' | 'due_today' | 'block_notice' | 'custom';

interface NotifyPayload {
  action?:
    | 'send'
    | 'check_instance'
    | 'get_qr_code'
    | 'send_campaign_media'
    | 'send_campaign_text'
    | 'get_vps_telemetry';
  number?: string;
  media_url?: string;
  caption?: string;
  text?: string;
  file_name?: string;
  contact_name?: string;
  project_id?: string;
  client_id?: string;
  template_key?: TemplateKey;
  custom_message?: string;
  reason?: string;
}

function formatBRLFromCents(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format((cents || 0) / 100);
}

function mapTemplateToActionType(key: TemplateKey) {
  switch (key) {
    case 'd_minus_3':
      return 'whatsapp_d3';
    case 'due_today':
      return 'whatsapp_due';
    case 'block_notice':
      return 'whatsapp_block';
    default:
      return 'whatsapp_custom';
  }
}

function renderMessage(
  templateBody: string,
  vars: {
    client_name: string;
    project_name: string;
    amount: string;
    due_day: string;
    reason: string;
  },
): string {
  return templateBody
    .replaceAll('{{client_name}}', vars.client_name)
    .replaceAll('{{project_name}}', vars.project_name)
    .replaceAll('{{amount}}', vars.amount)
    .replaceAll('{{due_day}}', vars.due_day)
    .replaceAll('{{reason}}', vars.reason);
}

async function fetchVpsHostStats(): Promise<{
  host: Record<string, unknown> | null;
  containers: Array<Record<string, unknown>>;
  hostError?: string;
}> {
  const url = (Deno.env.get('VPS_METRICS_URL') ?? '').trim();
  const token = (Deno.env.get('VPS_METRICS_TOKEN') ?? '').trim();
  if (!url || !token) {
    return {
      host: null,
      containers: [],
      hostError: 'Secrets VPS_METRICS_URL ou VPS_METRICS_TOKEN não configuradas.',
    };
  }

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) {
      return { host: null, containers: [], hostError: `Monitor HTTP ${res.status}` };
    }
    const data = (await res.json()) as Record<string, unknown>;
    if (!data?.ok) {
      return {
        host: null,
        containers: [],
        hostError: typeof data?.error === 'string' ? data.error : 'Monitor indisponível',
      };
    }
    const { containers, ...host } = data;
    return {
      host,
      containers: Array.isArray(containers) ? (containers as Array<Record<string, unknown>>) : [],
    };
  } catch (err) {
    return {
      host: null,
      containers: [],
      hostError: err instanceof Error ? err.message : 'Falha ao consultar VPS monitor',
    };
  }
}

function buildDailyAnalytics(
  rows: Array<{ created_at: string; action_type: string; status: string }>,
) {
  const days: Array<{
    date: string;
    label: string;
    billing_sent: number;
    billing_error: number;
    campaign_sent: number;
    campaign_error: number;
  }> = [];

  const byDate = new Map<string, (typeof days)[number]>();
  const now = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = `${key.slice(8, 10)}/${key.slice(5, 7)}`;
    const entry = {
      date: key,
      label,
      billing_sent: 0,
      billing_error: 0,
      campaign_sent: 0,
      campaign_error: 0,
    };
    days.push(entry);
    byDate.set(key, entry);
  }

  let billingSent = 0;
  let billingError = 0;
  let campaignSent = 0;
  let campaignError = 0;

  for (const row of rows) {
    const dateKey = String(row.created_at ?? '').slice(0, 10);
    const bucket = byDate.get(dateKey);
    const isSent = row.status === 'sent' || row.status === 'executed';
    const isErr = row.status === 'failed';
    const isCampaign = row.action_type === 'whatsapp_campaign';
    const isBilling =
      row.action_type === 'whatsapp_d3' ||
      row.action_type === 'whatsapp_due' ||
      row.action_type === 'whatsapp_block' ||
      row.action_type === 'whatsapp_custom';

    if (isCampaign) {
      if (isSent) campaignSent += 1;
      if (isErr) campaignError += 1;
      if (bucket) {
        if (isSent) bucket.campaign_sent += 1;
        if (isErr) bucket.campaign_error += 1;
      }
    } else if (isBilling) {
      if (isSent) billingSent += 1;
      if (isErr) billingError += 1;
      if (bucket) {
        if (isSent) bucket.billing_sent += 1;
        if (isErr) bucket.billing_error += 1;
      }
    }
  }

  return {
    days,
    totals: {
      billing_sent: billingSent,
      billing_error: billingError,
      campaign_sent: campaignSent,
      campaign_error: campaignError,
    },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Método não permitido.' }, 405);
  }

  try {
    const { adminClient, user } = await requireMasterAdmin(req);
    const body = (await req.json().catch(() => null)) as NotifyPayload | null;

    if (body?.action === 'check_instance') {
      const status = await checkEvolutionInstance();
      return jsonResponse(status, 200);
    }

    if (body?.action === 'get_qr_code') {
      const qr = await getEvolutionQrCode();
      return jsonResponse(qr, 200);
    }

    if (body?.action === 'get_vps_telemetry') {
      const sinceIso = new Date(Date.now() - 14 * 86_400_000).toISOString();
      const [vps, instances, logsRes] = await Promise.all([
        fetchVpsHostStats(),
        fetchEvolutionInstances(),
        adminClient
          .from('a2_billing_logs')
          .select('created_at, action_type, status')
          .gte('created_at', sinceIso)
          .order('created_at', { ascending: true })
          .limit(2000),
      ]);

      const { days, totals } = buildDailyAnalytics(
        (logsRes.data ?? []) as Array<{ created_at: string; action_type: string; status: string }>,
      );

      return jsonResponse(
        {
          ok: true,
          host: vps.host,
          containers: vps.containers,
          hostError: vps.hostError ?? null,
          instances,
          analytics: days,
          totals,
        },
        200,
      );
    }

    if (body?.action === 'send_campaign_media') {
      const number = (body.number ?? '').trim();
      const mediaUrl = (body.media_url ?? '').trim();
      const caption = (body.caption ?? '').trim();
      if (!number || !mediaUrl) {
        return jsonResponse({ ok: false, error: 'Campos obrigatórios: number e media_url.' }, 400);
      }

      const res = await sendEvolutionMedia({
        number,
        mediaUrl,
        caption,
        fileName: body.file_name,
      });

      await adminClient.from('a2_billing_logs').insert({
        project_id: null,
        client_id: null,
        action_type: 'whatsapp_campaign',
        channel: 'whatsapp',
        recipient_whatsapp: number,
        message_preview: caption.slice(0, 500),
        status: res.ok ? 'sent' : res.skipped ? 'skipped' : 'failed',
        external_message_id: res.messageId ?? null,
        error_detail: res.error ?? null,
        metadata: { contact_name: body.contact_name ?? null, media_url: mediaUrl },
        executed_by: user.id,
      });

      if (!res.ok) {
        return jsonResponse(
          { ok: false, error: res.error || 'Falha ao enviar mídia.' },
          res.skipped ? 422 : 502,
        );
      }
      return jsonResponse({ ok: true, status: 'sent', messageId: res.messageId ?? null });
    }

    if (body?.action === 'send_campaign_text') {
      const number = (body.number ?? '').trim();
      const text = (body.text ?? '').trim();
      if (!number || !text) {
        return jsonResponse({ ok: false, error: 'Campos obrigatórios: number e text.' }, 400);
      }

      const res = await sendEvolutionText({
        to: number,
        text,
        linkPreview: false,
      });

      await adminClient.from('a2_billing_logs').insert({
        project_id: null,
        client_id: null,
        action_type: 'whatsapp_campaign',
        channel: 'whatsapp',
        recipient_whatsapp: number,
        message_preview: text.slice(0, 500),
        status: res.ok ? 'sent' : res.skipped ? 'skipped' : 'failed',
        external_message_id: res.messageId ?? null,
        error_detail: res.error ?? null,
        metadata: { contact_name: body.contact_name ?? null, mode: 'text_only' },
        executed_by: user.id,
      });

      if (!res.ok) {
        return jsonResponse(
          { ok: false, error: res.error || 'Falha ao enviar mensagem.' },
          res.skipped ? 422 : 502,
        );
      }
      return jsonResponse({ ok: true, status: 'sent', messageId: res.messageId ?? null });
    }

    if (!body?.client_id || !body?.project_id) {
      return jsonResponse(
        { ok: false, error: 'Campos obrigatórios: project_id e client_id.' },
        400,
      );
    }

    const templateKey: TemplateKey = body.template_key ?? 'due_today';

    const [{ data: client, error: clientErr }, { data: project, error: projErr }] =
      await Promise.all([
        adminClient.from('a2_clients').select('*').eq('id', body.client_id).single(),
        adminClient.from('a2_projects').select('*').eq('id', body.project_id).single(),
      ]);

    if (clientErr || !client) {
      return jsonResponse({ ok: false, error: 'Cliente não encontrado.' }, 404);
    }
    if (projErr || !project) {
      return jsonResponse({ ok: false, error: 'Projeto não encontrado.' }, 404);
    }

    let messageText = (body.custom_message ?? '').trim();

    if (templateKey !== 'custom' && !messageText) {
      const { data: tpl, error: tplErr } = await adminClient
        .from('a2_billing_templates')
        .select('*')
        .eq('template_key', templateKey)
        .single();

      if (tplErr || !tpl) {
        return jsonResponse(
          { ok: false, error: `Template "${templateKey}" não encontrado.` },
          404,
        );
      }
      messageText = tpl.body;
    }

    if (!messageText) {
      return jsonResponse({ ok: false, error: 'Mensagem de cobrança vazia.' }, 400);
    }

    const finalMessage = renderMessage(messageText, {
      client_name: client.name,
      project_name: project.name,
      amount: formatBRLFromCents(client.monthly_fee_cents),
      due_day: String(client.due_day ?? 10),
      reason: (body.reason || project.block_reason || 'Mensalidade em aberto').trim(),
    });

    const actionType = mapTemplateToActionType(templateKey);
    const phone = (client.whatsapp ?? '').trim();

    if (!phone) {
      await adminClient.from('a2_billing_logs').insert({
        project_id: project.id,
        client_id: client.id,
        action_type: actionType,
        channel: 'whatsapp',
        recipient_whatsapp: null,
        message_preview: finalMessage.slice(0, 500),
        status: 'skipped',
        error_detail: 'Cliente sem número de WhatsApp cadastrado.',
        executed_by: user.id,
      });

      return jsonResponse(
        { ok: false, error: 'Cliente não possui WhatsApp cadastrado.' },
        422,
      );
    }

    const sendRes = await sendEvolutionText({
      to: phone,
      text: finalMessage,
      linkPreview: false,
    });

    const logStatus = sendRes.ok ? 'sent' : sendRes.skipped ? 'skipped' : 'failed';

    await adminClient.from('a2_billing_logs').insert({
      project_id: project.id,
      client_id: client.id,
      action_type: actionType,
      channel: 'whatsapp',
      recipient_whatsapp: phone,
      message_preview: finalMessage.slice(0, 500),
      status: logStatus,
      external_message_id: sendRes.messageId ?? null,
      error_detail: sendRes.error ?? null,
      metadata: { template_key: templateKey },
      executed_by: user.id,
    });

    if (!sendRes.ok) {
      return jsonResponse(
        {
          ok: false,
          status: logStatus,
          error: sendRes.error || 'Falha ao enviar mensagem via Evolution API.',
        },
        sendRes.skipped ? 422 : 502,
      );
    }

    return jsonResponse({
      ok: true,
      status: 'sent',
      messageId: sendRes.messageId ?? null,
      preview: finalMessage,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return jsonResponse({ ok: false, error: err.message }, err.status);
    }
    return jsonResponse(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Erro interno em admin-billing-notify.',
      },
      500,
    );
  }
});