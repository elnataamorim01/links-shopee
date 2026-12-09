const { validarUrl } = require("../lib/validarUrl");
const { verificarLimite, obterIp } = require("../lib/limiteRequisicoes");
const { gerarLinkAfiliado, ErroShopee } = require("../lib/shopee");

function responder(res, status, corpo) {
    res.status(status).json(corpo);
}

module.exports = async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");

    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return responder(res, 405, { erro: "Método não permitido." });
    }

    const limite = verificarLimite(obterIp(req));

    if (!limite.permitido) {
        res.setHeader("Retry-After", String(limite.segundosParaLiberar));
        return responder(res, 429, {
            erro: "Muitas tentativas. Aguarde " + limite.segundosParaLiberar + " segundos."
        });
    }

    const corpo = req.body || {};
    const validacao = validarUrl(corpo.url);

    if (!validacao.valida) {
        return responder(res, 400, { erro: validacao.motivo });
    }

    try {
        const link = await gerarLinkAfiliado(validacao.url);
        return responder(res, 200, { link: link });
    } catch (erro) {
        if (erro instanceof ErroShopee) {
            return responder(res, erro.status, { erro: erro.message });
        }

        console.error("Erro inesperado:", erro.name);
        return responder(res, 500, { erro: "Erro interno. Tente novamente." });
    }
};
