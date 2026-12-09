// Limite de requisições por IP, mantido em memória.
// Observação: na Vercel cada instância tem sua própria memória,
// então o limite é aproximado. Serve bem para uso familiar.

const registros = new Map();

function lerConfiguracao() {
    const maximo = parseInt(process.env.RATE_LIMIT_MAX, 10) || 10;
    const janelaSegundos = parseInt(process.env.RATE_LIMIT_WINDOW_SECONDS, 10) || 60;

    return { maximo, janelaMs: janelaSegundos * 1000 };
}

function limparRegistrosAntigos(agora, janelaMs) {
    for (const [ip, registro] of registros) {
        if (agora - registro.inicio > janelaMs) {
            registros.delete(ip);
        }
    }
}

// Retorna { permitido, restante, segundosParaLiberar }.
function verificarLimite(ip) {
    const { maximo, janelaMs } = lerConfiguracao();
    const agora = Date.now();

    limparRegistrosAntigos(agora, janelaMs);

    let registro = registros.get(ip);

    if (!registro) {
        registro = { inicio: agora, contagem: 0 };
        registros.set(ip, registro);
    }

    registro.contagem += 1;

    const segundosParaLiberar = Math.ceil((registro.inicio + janelaMs - agora) / 1000);

    return {
        permitido: registro.contagem <= maximo,
        restante: Math.max(0, maximo - registro.contagem),
        segundosParaLiberar
    };
}

function obterIp(req) {
    const encaminhado = req.headers["x-forwarded-for"];

    if (encaminhado) {
        return String(encaminhado).split(",")[0].trim();
    }

    return (req.socket && req.socket.remoteAddress) || "desconhecido";
}

function reiniciarLimite() {
    registros.clear();
}

module.exports = { verificarLimite, obterIp, reiniciarLimite };
