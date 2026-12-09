// Domínios permitidos (o domínio exato ou qualquer subdomínio dele).
const DOMINIOS_PERMITIDOS = [
    "shopee.com.br",
    "shp.ee",
    "shope.ee"
];

const TAMANHO_MAXIMO_URL = 2048;

function dominioPermitido(hostname) {
    const host = hostname.toLowerCase();

    return DOMINIOS_PERMITIDOS.some(function (dominio) {
        return host === dominio || host.endsWith("." + dominio);
    });
}

// Retorna { valida: true, url } ou { valida: false, motivo }.
function validarUrl(entrada) {
    if (typeof entrada !== "string" || entrada.trim() === "") {
        return { valida: false, motivo: "Informe o link do produto." };
    }

    const texto = entrada.trim();

    if (texto.length > TAMANHO_MAXIMO_URL) {
        return { valida: false, motivo: "O link informado é muito longo." };
    }

    let url;

    try {
        url = new URL(texto);
    } catch (erro) {
        return { valida: false, motivo: "O link informado não é uma URL válida." };
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") {
        return { valida: false, motivo: "Use um link que comece com https://." };
    }

    if (url.username || url.password) {
        return { valida: false, motivo: "O link informado não é válido." };
    }

    if (!dominioPermitido(url.hostname)) {
        return {
            valida: false,
            motivo: "Apenas links da Shopee Brasil são aceitos."
        };
    }

    return { valida: true, url: url.toString() };
}

module.exports = { validarUrl, dominioPermitido };
