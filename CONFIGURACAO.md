# 📋 GUIA DE CONFIGURAÇÃO — Sistema de Inscrição para Evento da Igreja

## Visão Geral da Arquitetura

```
Participante → Formulário (Vercel) → Mercado Pago Checkout
                                              ↓ (webhook automático)
                                        API Vercel → Supabase (salva dados)
                                              ↓
                                        EmailJS → Seu email (lista atualizada)
```

---

## PASSO 1 — Supabase (banco de dados gratuito)

1. Acesse **https://supabase.com** e crie uma conta
2. Crie um novo projeto (anote a senha)
3. Vá em **SQL Editor** e execute:

```sql
CREATE TABLE participantes (
  id               BIGSERIAL PRIMARY KEY,
  nome             TEXT NOT NULL,
  telefone         TEXT NOT NULL,
  membro           BOOLEAN DEFAULT FALSE,
  preference_id    TEXT,
  payment_id       TEXT,
  status           TEXT DEFAULT 'pendente',
  metodo_pagamento TEXT,
  paid_at          TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Índice para buscas rápidas
CREATE INDEX idx_participantes_status ON participantes(status);
CREATE INDEX idx_participantes_preference ON participantes(preference_id);
```

4. Vá em **Settings → API** e copie:
   - `Project URL` → será `SUPABASE_URL`
   - `service_role` (secret) → será `SUPABASE_SERVICE_KEY`

---

## PASSO 2 — Mercado Pago

1. Acesse **https://mercadopago.com.br** e faça login
2. Vá em **Seu negócio → Configurações → Credenciais**
3. Copie o **Access Token de Produção** → será `MP_ACCESS_TOKEN`

> ⚠️ Para testes, use o Access Token de **Sandbox** primeiro!

---

## PASSO 3 — EmailJS

1. Acesse **https://emailjs.com** e crie uma conta (plano gratuito: 200 emails/mês)
2. Vá em **Email Services** → Add Service → escolha Gmail ou outro
3. Vá em **Email Templates** → Create Template

**Configure o template assim:**
- **To Email:** `{{to_email}}`
- **Subject:** `{{subject}}`
- **Body (HTML):** `{{{lista_html}}}` *(triplas chaves para renderizar HTML)*

4. Copie:
   - Service ID → `EMAILJS_SERVICE_ID`
   - Template ID → `EMAILJS_TEMPLATE_ID`
   - Public Key (Account → API Keys) → `EMAILJS_PUBLIC_KEY`
   - Private Key → `EMAILJS_PRIVATE_KEY`

---

## PASSO 4 — Deploy no Vercel

### 4.1 — Instale o Vercel CLI (opcional)
```bash
npm install -g vercel
```

### 4.2 — Suba o projeto
Opção A — Via GitHub:
1. Suba a pasta `evento-igreja` para um repositório GitHub
2. Acesse **https://vercel.com** → Import Project → escolha o repositório

Opção B — Via CLI:
```bash
cd evento-igreja
vercel --prod
```

### 4.3 — Configure as variáveis de ambiente
No painel do Vercel → Settings → Environment Variables, adicione:

| Variável | Valor |
|---|---|
| `MP_ACCESS_TOKEN` | Seu access token do Mercado Pago |
| `SUPABASE_URL` | URL do seu projeto Supabase |
| `SUPABASE_SERVICE_KEY` | Service role key do Supabase |
| `EMAILJS_SERVICE_ID` | ID do serviço EmailJS |
| `EMAILJS_TEMPLATE_ID` | ID do template EmailJS |
| `EMAILJS_PUBLIC_KEY` | Chave pública EmailJS |
| `EMAILJS_PRIVATE_KEY` | Chave privada EmailJS |
| `EMAIL_DESTINO` | Seu email para receber a lista |
| `BASE_URL` | URL do seu site (ex: https://evento-minha-igreja.vercel.app) |

---

## PASSO 5 — Personalizar o formulário

No arquivo `public/index.html`, localize e altere:

```html
<!-- Linha ~80: título do evento -->
<h1>Inscrição para o<br><em>Evento Especial</em></h1>
<p>Confirme sua presença</p>
```

---

## PASSO 6 — Testar

1. Configure o MP com credenciais de **Sandbox**
2. Acesse seu site no Vercel
3. Preencha o formulário com dados fictícios
4. Use os [cartões de teste do Mercado Pago](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/your-integrations/test/cards)
5. Confirme que o email chegou

---

## Estrutura de arquivos

```
evento-igreja/
├── public/
│   └── index.html          ← Formulário + interface
├── api/
│   ├── criar-pagamento.js  ← Cria preferência no Mercado Pago
│   └── webhook.js          ← Recebe confirmação e envia email
├── vercel.json             ← Configuração do Vercel
├── package.json
└── CONFIGURACAO.md         ← Este arquivo
```

---

## Como visualizar a lista de participantes

Além dos emails automáticos, você pode ver todos os participantes diretamente no **Supabase**:

1. Acesse seu projeto no Supabase
2. Vá em **Table Editor → participantes**
3. Filtre por `status = pago` para ver apenas quem confirmou

---

## Suporte e dúvidas

- **Mercado Pago Docs:** https://www.mercadopago.com.br/developers
- **Supabase Docs:** https://supabase.com/docs
- **EmailJS Docs:** https://www.emailjs.com/docs
- **Vercel Docs:** https://vercel.com/docs
