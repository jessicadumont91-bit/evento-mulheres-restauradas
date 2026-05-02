// api/criar-pagamento.js
// Serverless function — Vercel

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const { nome, telefone, membro, metodo } = req.body;

  if (!nome || !telefone || !membro || !metodo) {
    return res.status(400).json({ error: 'Dados incompletos' });
  }

  const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN;
  const BASE_URL = process.env.BASE_URL; // Ex: https://seu-site.vercel.app

  // Salva participante no Supabase com status "pendente"
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  // Cria preferência no Mercado Pago
  const preference = {
    items: [{
      title: 'Inscrição — Evento Igreja',
      quantity: 1,
      currency_id: 'BRL',
      unit_price: 120.00
    }],
    payer: {
      name: nome,
      phone: { number: telefone }
    },
    payment_methods: {
      excluded_payment_types: metodo === 'pix'
        ? [{ id: 'credit_card' }, { id: 'debit_card' }, { id: 'ticket' }]
        : [{ id: 'bank_transfer' }],
      installments: metodo === 'card' ? 12 : 1
    },
    back_urls: {
      success: `${BASE_URL}/?status=approved`,
      failure: `${BASE_URL}/?status=failure`,
      pending: `${BASE_URL}/?status=pending`
    },
    auto_return: 'approved',
    notification_url: `${BASE_URL}/api/webhook`,
    metadata: { nome, telefone, membro }
  };

  const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(preference)
  });

  if (!mpRes.ok) {
    const err = await mpRes.json();
    console.error('MP Error:', err);
    return res.status(500).json({ error: 'Erro ao criar preferência no Mercado Pago' });
  }

  const mpData = await mpRes.json();

  // Salva participante com preference_id para rastrear
  await supabase.from('participantes').insert({
    nome,
    telefone,
    membro: membro === 'sim',
    preference_id: mpData.id,
    status: 'pendente',
    created_at: new Date().toISOString()
  });

  return res.status(200).json({
    init_point: mpData.init_point // URL do checkout do MP
  });
}
