const crypto = require("node:crypto");

const ENDPOINT = "https://open-api.affiliate.shopee.com.br/graphql";
const TEMPO_LIMITE_MS = 10000;

// Erro com mensagem segura para o usuário final.
class ErroShopee extends Error {
    constructor(mensagem, status) {
        super(mensagem);
        this.name = "ErroShopee";
        this.status = status || 502;
    }
}

function montarPayload(urlOriginal, subIds) {
    // JSON.stringify gera uma string compatível com GraphQL e evita injeção.
    const originUrl = JSON.stringify(urlOriginal);
    let entrada = "originUrl: " + originUrl;

    if (subIds && subIds.length > 0) {
        entrada += ", subIds: " + JSON.stringify(subIds);
    }

    const query = "mutation { generateShortLink(input: { "
        + entrada
        + " }) { shortLink } }";

    return JSON.stringify({ query: query });
}

// Assinatura: SHA256(AppID + Timestamp + Payload + Secret)
function gerarAssinatura(appId, timestamp, payload, secret) {
    return crypto
        .createHash("sha256")
        .update(appId + timestamp + payload + secret)
        .digest("hex");
}

function montarCabecalhoAutorizacao(appId, timestamp, assinatura) {
    return "SHA256 Credential=" + appId
        + ", Timestamp=" + timestamp
        + ", Signature=" + assinatura;
}

function traduzirErro(erros) {
    const primeiro = erros[0] || {};
    const codigo = primeiro.extensions && primeiro.extensions.code;

    // Nunca devolvemos a mensagem bruta da Shopee ao usuário.
    console.error("Erro da Shopee:", codigo, primeiro.message);

    if (codigo === 10020) {
        return new ErroShopee("Falha na autenticação com a Shopee. Avise o responsável pelo site.", 502);
    }

    if (codigo === 10030) {
        return new ErroShopee("A Shopee limitou as requisições. Tente novamente em instantes.", 429);
    }

    return new ErroShopee("A Shopee não conseguiu gerar o link para este produto.", 502);
}

async function gerarLinkAfiliado(urlOriginal, subIds) {
    const appId = process.env.SHOPEE_APP_ID;
    const secret = process.env.SHOPEE_APP_SECRET;

    if (!appId || !secret) {
        console.error("Variáveis SHOPEE_APP_ID e SHOPEE_APP_SECRET não configuradas.");
        throw new ErroShopee("O servidor ainda não foi configurado.", 500);
    }

    const timestamp = String(Math.floor(Date.now() / 1000));
    const payload = montarPayload(urlOriginal, subIds);
    const assinatura = gerarAssinatura(appId, timestamp, payload, secret);

    let resposta;

    try {
        resposta = await fetch(ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": montarCabecalhoAutorizacao(appId, timestamp, assinatura)
            },
            body: payload,
            signal: AbortSignal.timeout(TEMPO_LIMITE_MS)
        });
    } catch (erro) {
        console.error("Falha de rede ao chamar a Shopee:", erro.name);
        throw new ErroShopee("Não foi possível falar com a Shopee. Tente novamente.", 504);
    }

    let dados;

    try {
        dados = await resposta.json();
    } catch (erro) {
        throw new ErroShopee("Resposta inesperada da Shopee.", 502);
    }

    if (dados.errors && dados.errors.length > 0) {
        throw traduzirErro(dados.errors);
    }

    const link = dados.data
        && dados.data.generateShortLink
        && dados.data.generateShortLink.shortLink;

    if (!link) {
        throw new ErroShopee("A Shopee não retornou um link.", 502);
    }

    return link;
}

module.exports = {
    gerarLinkAfiliado,
    montarPayload,
    gerarAssinatura,
    montarCabecalhoAutorizacao,
    ErroShopee
};
