// api/webhook.js
// Recebe notificações do Mercado Pago e envia email com lista atualizada

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const { type, data } = req.body;

  // Mercado Pago envia type='payment' para pagamentos
  if (type !== 'payment') {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const paymentId = data?.id;
  if (!paymentId) return res.status(400).json({ error: 'payment_id ausente' });

  const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN;

  // ── 1. Busca detalhes do pagamento no MP ──
  const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${MP_ACCESS_TOKEN}` }
  });

  if (!payRes.ok) {
    console.error('Erro ao buscar pagamento:', paymentId);
    return res.status(500).json({ error: 'Erro ao buscar pagamento' });
  }

  const payment = await payRes.json();

  // Só processa pagamentos aprovados
  if (payment.status !== 'approved') {
    return res.status(200).json({ ok: true, status: payment.status });
  }

  const { nome, telefone, membro } = payment.metadata || {};
  const preferenceId = payment.preference_id;

  // ── 2. Atualiza Supabase ──
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  // Atualiza status do participante
  const { error: updateError } = await supabase
    .from('participantes')
    .update({
      status: 'pago',
      payment_id: String(paymentId),
      paid_at: new Date().toISOString(),
      metodo_pagamento: payment.payment_type_id || 'desconhecido'
    })
    .eq('preference_id', preferenceId);

  if (updateError) {
    console.error('Erro ao atualizar Supabase:', updateError);
  }

  // ── 3. Busca lista completa de pagantes ──
  const { data: participantes, error: fetchError } = await supabase
    .from('participantes')
    .select('*')
    .eq('status', 'pago')
    .order('paid_at', { ascending: true });

  if (fetchError) {
    console.error('Erro ao buscar participantes:', fetchError);
    return res.status(500).json({ error: 'Erro ao buscar lista' });
  }

  // ── 4. Envia email via EmailJS ──
  await enviarEmailLista(participantes, nome);

  return res.status(200).json({ ok: true, total: participantes.length });
}

async function enviarEmailLista(participantes, ultimoPagante) {
  const EMAILJS_SERVICE_ID  = process.env.EMAILJS_SERVICE_ID;
  const EMAILJS_TEMPLATE_ID = process.env.EMAILJS_TEMPLATE_ID;
  const EMAILJS_PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;
  const EMAILJS_PUBLIC_KEY  = process.env.EMAILJS_PUBLIC_KEY;
  const EMAIL_DESTINO       = process.env.EMAIL_DESTINO;

  // Monta tabela HTML da lista
  const linhas = participantes.map((p, i) => {
    const dt = new Date(p.paid_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const membro = p.membro ? '✅ Membro' : '👤 Visitante';
    const metodo = p.metodo_pagamento === 'bank_transfer' ? '📱 Pix' : '💳 Cartão';
    return `
      <tr style="background:${i % 2 === 0 ? '#FAF6EE' : '#FFFFFF'}">
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;font-weight:700;color:#4A3520;">${i + 1}º</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;color:#1A1108;">${p.nome}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;color:#7A5C3A;">${p.telefone}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;">${membro}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;">${metodo}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #E8D5A3;color:#7A5C3A;font-size:12px;">${dt}</td>
      </tr>`;
  }).join('');

  const tabelaHtml = `
    <div style="font-family:'Georgia',serif;max-width:700px;margin:0 auto;">
      <div style="background:linear-gradient(135deg,#4A3520,#1A1108);padding:32px;text-align:center;border-radius:12px 12px 0 0;">
        <div style="color:#C9A84C;font-size:22px;letter-spacing:3px;">✦ LISTA DE PARTICIPANTES ✦</div>
        <div style="color:#E8D5A3;font-size:13px;margin-top:8px;letter-spacing:1px;">EVENTO ESPECIAL DA IGREJA</div>
      </div>
      <div style="background:#FFF8E8;padding:20px 32px;border-left:4px solid #C9A84C;">
        <p style="color:#4A3520;margin:0;font-size:14px;">
          🎉 <strong>${ultimoPagante}</strong> acabou de confirmar pagamento!<br>
          <span style="color:#7A5C3A;">Total de confirmados: <strong>${participantes.length} participante(s)</strong></span>
        </p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;font-family:Arial,sans-serif;">
        <thead>
          <tr style="background:#C9A84C;">
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">#</th>
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">Nome</th>
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">Telefone</th>
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">Tipo</th>
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">Pagamento</th>
            <th style="padding:12px 14px;text-align:left;color:#FFF;font-weight:700;">Data/Hora</th>
          </tr>
        </thead>
        <tbody>${linhas}</tbody>
      </table>
      <div style="background:#1A1108;padding:16px 32px;text-align:center;border-radius:0 0 12px 12px;">
        <span style="color:#C9A84C;font-size:12px;letter-spacing:1px;">Sistema de Inscrições — Evento da Igreja</span>
      </div>
    </div>`;

  // Chama API do EmailJS via REST (server-side)
  const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY,
      template_params: {
        to_email: EMAIL_DESTINO,
        subject: `✅ Novo pagamento: ${ultimoPagante} (${participantes.length}º inscrita)`,
        lista_html: tabelaHtml,
        total: participantes.length,
        ultimo_pagante: ultimoPagante
      }
    })
  });

  if (!emailRes.ok) {
    const errText = await emailRes.text();
    console.error('EmailJS error:', errText);
  } else {
    console.log(`Email enviado — ${participantes.length} participante(s)`);
  }
}
