# Guia de Migração para Produção na Cloudflare (VibeTech CMD)

Este repositório funciona imediatamente no **GitHub Pages** (para validação/testes) e já está estruturado para migrar para a **Cloudflare** com **custo R$ 0/mês** no plano gratuito, alta segurança e **zero dependência de plataformas terceiras**.

## Arquitetura Recomendada na Cloudflare

1. **Hospedagem (Cloudflare Pages / Workers Static Assets):**
   - Conecte este repositório GitHub diretamente no painel da Cloudflare ou rode `wrangler deploy`.
   - Entrega global via CDN com HTTPS automático e domínio próprio.

2. **Banco de Imagens & Mídia Própria (Cloudflare R2):**
   - `wrangler r2 bucket create blog-tst-media`
   - Armazena todas as capas, gráficos e imagens inseridas no meio dos textos diretamente sob responsabilidade do próprio site (sem depender de Instagram ou terceiros, e **sem taxa de tráfego/egresso**).

3. **Banco de Artigos, Categorias, Perfil e Mensagens (Cloudflare D1):**
   - `wrangler d1 create blog-tst-db`
   - `wrangler d1 execute blog-tst-db --file=cloudflare/schema.sql`
   - Permite que o proprietário publique, edite e agende artigos de qualquer celular ou computador e todos os visitantes vejam na hora.

4. **Autenticação Exclusiva por E-mail (Cloudflare Zero Trust / Access):**
   - Proteja a rota `/api/admin/*` exigindo login exclusivamente pelo **e-mail autorizado do proprietário** (código único enviado para o e-mail dele — gratuito até 50 usuários, segurança nível corporativo sem precisar manter servidor de senhas).
