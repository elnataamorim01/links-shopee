# LinkAffiliate

Site simples para transformar links de produtos da Shopee em links de afiliado da sua conta, usando a **Open API oficial de afiliados da Shopee**. Sem login: quem acessa o endereço gera links, e todos eles ficam vinculados à sua conta.

## Como funciona

1. A pessoa cola o link do produto e clica em "Gerar link".
2. O navegador envia a URL para `/api/generate` (Vercel Function).
3. O backend valida a URL, confere o limite por IP e assina a requisição com AppID, timestamp e App Secret.
4. O backend chama a mutation `generateShortLink` da Shopee e devolve o `shortLink`.
5. O site mostra o link, o botão de copiar e a mensagem de agradecimento.

O AppID e o App Secret ficam apenas no servidor, em variáveis de ambiente.

## Estrutura de arquivos

```
linkaffiliate/
├── public/
│   ├── index.html        Estrutura da página
│   ├── css/style.css     Estilos
│   ├── js/script.js      Lógica do navegador
│   └── assets/           Imagens (vazio por enquanto)
├── api/
│   └── generate.js       Endpoint /api/generate
├── lib/
│   ├── shopee.js         Assinatura e chamada à API da Shopee
│   ├── validarUrl.js     Validação e domínios permitidos
│   └── limiteRequisicoes.js  Limite por IP
├── tests/backend.test.js Testes automatizados do backend
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
└── README.md
```

## Configurar AppID e App Secret

1. Entre em https://affiliate.shopee.com.br com sua conta de afiliado aprovada.
2. Abra a seção **Open API** do painel.
3. Copie o **AppID** e o **App Secret**.

Se esses dados já foram compartilhados em algum chat ou mensagem, gere um novo App Secret no painel e use o novo.

## Executar localmente

Requisitos: Node.js 22 (LTS) e a CLI da Vercel (`npm i -g vercel`).

```
cp .env.example .env.local
# preencha SHOPEE_APP_ID e SHOPEE_APP_SECRET no .env.local
vercel dev
```

Abra http://localhost:3000.

## Conectar ao GitHub

```
git init
git add .
git commit -m "Primeira versão do LinkAffiliate"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/linkaffiliate.git
git push -u origin main
```

O arquivo `.env.local` está no `.gitignore` e não é enviado.

## Publicar na Vercel

1. Acesse https://vercel.com e entre com sua conta do GitHub.
2. Clique em **Add New → Project** e escolha o repositório `linkaffiliate`.
3. Deixe as configurações padrão (o `vercel.json` já define a pasta `public`).
4. Antes de publicar, cadastre as variáveis de ambiente (próxima seção).
5. Clique em **Deploy**. A Vercel gera um endereço público, que você envia para a família.

## Variáveis de ambiente

Em **Project → Settings → Environment Variables**, cadastre:

| Nome | Obrigatória | Descrição |
|---|---|---|
| `SHOPEE_APP_ID` | Sim | AppID da Open API |
| `SHOPEE_APP_SECRET` | Sim | App Secret da Open API |
| `RATE_LIMIT_MAX` | Não | Máximo de requisições por IP na janela (padrão 10) |
| `RATE_LIMIT_WINDOW_SECONDS` | Não | Tamanho da janela em segundos (padrão 60) |

Depois de alterar variáveis, faça um novo deploy.

## Testar a integração

Testes automatizados (não chamam a Shopee de verdade):

```
npm test
```

Teste real, com as credenciais configuradas:

1. Abra o site (local ou publicado).
2. Cole um link de produto, por exemplo `https://shopee.com.br/...`.
3. Confirme que o link retornado abre o produto e está vinculado à sua conta.
4. Teste também: campo vazio, texto qualquer, link de outro site e muitas tentativas seguidas.

## Segurança

- Credenciais só no servidor; nada de credenciais nos logs.
- Apenas `shopee.com.br`, `shp.ee` e `shope.ee` (e subdomínios) são aceitos.
- Limite por IP em memória. Na Vercel cada instância tem sua memória, então o limite é aproximado, o que atende bem ao uso familiar. Para um limite rígido, seria preciso um armazenamento compartilhado (como Upstash Redis).

## Limitações conhecidas

- Os parâmetros `subIds` são suportados pelo backend, mas a interface não os expõe, para manter o site simples.
- O formato da requisição segue o que é descrito em implementações públicas da Open API. Confira na documentação do seu painel se algo mudou.
