# Finança

App de finanças pessoais para quem é CLT, PJ ou os dois e quer largar o caderno.
Funciona no navegador e pode ser instalado no celular como app (PWA).

## O que tem

- **Lançar** gastos e receitas em poucos toques: valor, categoria brasileira e forma de pagamento
  (Pix, débito, crédito, boleto, dinheiro).
- **Cartões**: fatura pelo dia de fechamento, vencimento, limite disponível e compras parceladas.
- **Planejar**: limite por categoria no mês, metas (reserva de emergência, viagem...) e contas fixas
  com aviso de vencimento.
- **Renda CLT e PJ**: salário ou pró-labore como entrada fixa, categorias de 13º, férias, notas e DAS.

## Tecnologia

- Next.js 16 (App Router) com Tailwind CSS 4, hospedado na Vercel (região São Paulo, `gru1`).
- Supabase: login por e-mail e senha, Postgres e Row Level Security (cada usuário só acessa os
  próprios dados). O esquema e a função de cadastro inicial estão nas migrações do projeto Supabase.
- Os dados do usuário carregam uma vez e ficam em memória (`lib/store.tsx`), então a troca de aba
  é instantânea.

## Rodando localmente

Crie `.env.local` com as variáveis do projeto Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://<projeto>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<chave publicável>
```

```bash
npm install
npm run dev
```

## Histórico

A primeira versão era um fork do Sure (Maybe Finance) em Rails. Ela continua no histórico do git;
este app foi reescrito do zero para ser leve, nativo no celular e brasileiro.
