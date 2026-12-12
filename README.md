# LinkAffiliate

Site simples para transformar links de produtos da Shopee em links de afiliado da sua conta, usando a **Open API oficial de afiliados da Shopee**. Sem login: quem acessa o endereço gera links, e todos eles ficam vinculados à sua conta.

## Como funciona

1. A pessoa cola o link do produto e clica em "Gerar link".
2. O navegador envia a URL para `/api/generate` (Vercel Function).
3. O backend valida a URL, confere o limite por IP e assina a requisição com AppID, timestamp e App Secret.
4. O backend chama a mutation `generateShortLink` da Shopee e devolve o `shortLink`.
5. O site mostra o link, a mensagem de agradecimento e os botões **Copiar**, **Abrir no app Shopee** e **Abrir no navegador**. Há ainda uma área independente, **Entrar na Shopee pelo meu link**, que abre um pop-up com instruções antes de redirecionar.

O AppID e o App Secret ficam apenas no servidor, em variáveis de ambiente.

## Estrutura de arquivos

```
linkaffiliate/
├── public/
│   ├── index.html        Estrutura da página
│   ├── css/style.css     Estilos
│   ├── js/script.js      Lógica do navegador
│   └── favicon.png       Ícone da aba (PNG 512x512)
├── api/
│   └── generate.js       Endpoint /api/generate
├── lib/
│   ├── shopee.js         Assinatura e chamada à API da Shopee
│   ├── validarUrl.js     Validação e domínios permitidos
│   └── limiteRequisicoes.js  Limite por IP
├── tests/
│   ├── backend.test.js   Testes do backend (Shopee simulada)
│   └── frontend.test.js  Verificações do HTML (favicon, botões, pop-up)
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
└── README.md
```

## Botões do resultado e abertura no app da Shopee

Depois de gerar o link, o usuário tem três opções:

- **Copiar**: copia o link de afiliado.
- **Abrir no app Shopee**: abre o link de afiliado retornado pela Shopee. No celular, o sistema operacional pode abrir o app.
- **Abrir no navegador**: abre o mesmo link de afiliado em uma nova aba, para quem usa a Shopee pelo computador.

Os dois botões de abertura usam exatamente o mesmo link. Nenhum parâmetro é removido ou alterado, e a URL original do produto não é usada.

Como a abertura no app funciona: o botão é um link comum (`<a href>`) para o link curto de afiliado da Shopee. Em celulares, links universais (iOS) e App Links (Android) fazem o sistema operacional abrir o app da Shopee quando ele está instalado e o domínio do link está associado ao app. Não são usados esquemas de URL próprios (como `shopee://`), porque não existe documentação oficial pública para eles e poderiam quebrar o rastreamento da comissão.

Limitações:

- A decisão de abrir o app é do sistema operacional e da Shopee, não do site. Sem o app instalado, ou se a associação do domínio não estiver ativa no aparelho, o link abre no navegador. A atribuição da comissão continua valendo, pois o link é o mesmo.
- Esse comportamento não foi validado em aparelhos reais (Android e iOS). Teste com um celular real após publicar.
- Os dois botões de abertura apontam para o mesmo link `https://`. A única diferença é que o botão do navegador sempre abre em nova aba. Não existe uma forma segura e documentada de forçar a abertura no navegador em um celular que tenha o app instalado: nesse caso o sistema pode abrir o app mesmo assim. No computador, ambos abrem no navegador.
- Alguns navegadores embutidos (por exemplo, dentro de aplicativos de mensagem) podem abrir o link na própria janela, sem chamar o app.

## Entrar na Shopee pelo meu link

Área independente da geração de links, no final da página. O botão **Entrar na Shopee** sempre abre primeiro um pop-up com as instruções ("Antes de continuar, leia com atenção!"). Só ao clicar em **Entendi, continuar para Shopee** o usuário é levado ao link de afiliado fixo, definido no atributo `href` do botão `continueShopeeButton` em `public/index.html`. Para trocar o link, altere apenas esse atributo. O botão **Voltar**, a tecla Esc e o clique fora da caixa fecham o pop-up.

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

Teste real, com as credenciais configuradas (inclua um teste em Android e outro em iPhone, tocando em **Abrir meu link de afiliado**):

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
