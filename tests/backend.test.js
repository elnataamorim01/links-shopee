const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");

const { validarUrl } = require("../lib/validarUrl");
const { verificarLimite, reiniciarLimite } = require("../lib/limiteRequisicoes");
const { gerarAssinatura, montarPayload } = require("../lib/shopee");
const handler = require("../api/generate");

function criarResposta() {
    const res = {
        statusCode: null,
        corpo: null,
        cabecalhos: {},
        setHeader(nome, valor) {
            this.cabecalhos[nome] = valor;
        },
        status(codigo) {
            this.statusCode = codigo;
            return this;
        },
        json(corpo) {
            this.corpo = corpo;
            return this;
        }
    };

    return res;
}

function criarRequisicao(url, ip) {
    return {
        method: "POST",
        headers: { "x-forwarded-for": ip || "1.1.1.1" },
        body: { url: url }
    };
}

test.beforeEach(function () {
    reiniciarLimite();
    process.env.SHOPEE_APP_ID = "123";
    process.env.SHOPEE_APP_SECRET = "segredo";
});

test("validarUrl: campo vazio", function () {
    assert.strictEqual(validarUrl("").valida, false);
    assert.strictEqual(validarUrl(undefined).valida, false);
});

test("validarUrl: texto que não é URL", function () {
    assert.strictEqual(validarUrl("abc").valida, false);
});

test("validarUrl: domínio não permitido", function () {
    assert.strictEqual(validarUrl("https://google.com").valida, false);
    assert.strictEqual(validarUrl("https://shopee.com.br.evil.com/x").valida, false);
    assert.strictEqual(validarUrl("https://evilshopee.com.br/x").valida, false);
});

test("validarUrl: domínios Shopee aceitos", function () {
    assert.strictEqual(validarUrl("https://shopee.com.br/produto-i.1.2").valida, true);
    assert.strictEqual(validarUrl("https://s.shopee.com.br/abc").valida, true);
    assert.strictEqual(validarUrl("https://shp.ee/abc").valida, true);
});

test("assinatura SHA256(AppID + Timestamp + Payload + Secret)", function () {
    const esperado = crypto
        .createHash("sha256")
        .update("123" + "1700000000" + "{}" + "segredo")
        .digest("hex");

    assert.strictEqual(gerarAssinatura("123", "1700000000", "{}", "segredo"), esperado);
});

test("payload escapa aspas da URL", function () {
    const payload = montarPayload('https://shopee.com.br/a"b');
    assert.doesNotThrow(function () {
        JSON.parse(payload);
    });
});

test("limite de requisições por IP", function () {
    process.env.RATE_LIMIT_MAX = "3";

    assert.strictEqual(verificarLimite("9.9.9.9").permitido, true);
    assert.strictEqual(verificarLimite("9.9.9.9").permitido, true);
    assert.strictEqual(verificarLimite("9.9.9.9").permitido, true);
    assert.strictEqual(verificarLimite("9.9.9.9").permitido, false);
    assert.strictEqual(verificarLimite("8.8.8.8").permitido, true);

    delete process.env.RATE_LIMIT_MAX;
});

test("handler: sucesso", async function () {
    global.fetch = async function (url, opcoes) {
        assert.match(opcoes.headers.Authorization, /^SHA256 Credential=123, Timestamp=\d+, Signature=[a-f0-9]{64}$/);

        return {
            json: async function () {
                return { data: { generateShortLink: { shortLink: "https://s.shopee.com.br/xyz" } } };
            }
        };
    };

    const res = criarResposta();
    await handler(criarRequisicao("https://shopee.com.br/p-i.1.2"), res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.corpo.link, "https://s.shopee.com.br/xyz");
});

test("handler: falha de autenticação não vaza detalhes", async function () {
    global.fetch = async function () {
        return {
            json: async function () {
                return { errors: [{ message: "Invalid Signature segredo", extensions: { code: 10020 } }] };
            }
        };
    };

    const res = criarResposta();
    await handler(criarRequisicao("https://shopee.com.br/p-i.1.2"), res);

    assert.strictEqual(res.statusCode, 502);
    assert.ok(!JSON.stringify(res.corpo).includes("segredo"));
});

test("handler: URL inválida e domínio errado", async function () {
    const res1 = criarResposta();
    await handler(criarRequisicao("não é url"), res1);
    assert.strictEqual(res1.statusCode, 400);

    const res2 = criarResposta();
    await handler(criarRequisicao("https://amazon.com.br/x"), res2);
    assert.strictEqual(res2.statusCode, 400);
});

test("handler: bloqueia após o limite", async function () {
    process.env.RATE_LIMIT_MAX = "1";

    const res1 = criarResposta();
    await handler(criarRequisicao("abc", "5.5.5.5"), res1);

    const res2 = criarResposta();
    await handler(criarRequisicao("abc", "5.5.5.5"), res2);

    assert.strictEqual(res2.statusCode, 429);
    delete process.env.RATE_LIMIT_MAX;
});

test("handler: sem credenciais configuradas", async function () {
    delete process.env.SHOPEE_APP_ID;

    const res = criarResposta();
    await handler(criarRequisicao("https://shopee.com.br/p-i.1.2"), res);

    assert.strictEqual(res.statusCode, 500);
});
