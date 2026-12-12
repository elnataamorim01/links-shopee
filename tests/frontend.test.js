const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const pastaPublica = path.join(__dirname, "..", "public");

function lerArquivo(caminhoRelativo) {
    return fs.readFileSync(path.join(pastaPublica, caminhoRelativo), "utf8");
}

test("imagem de agradecimento foi removida sem referências quebradas", function () {
    const html = lerArquivo("index.html");
    const css = lerArquivo("css/style.css");

    assert.ok(!fs.existsSync(path.join(pastaPublica, "foto-agradecimento.jpeg")));
    assert.ok(!html.includes("foto-agradecimento"));
    assert.ok(!html.includes("<img"));
    assert.ok(!css.includes(".agradecimento img"));
    assert.ok(html.includes("Obrigado, quando ficar rico"));
});

test("favicon existe e declara o tipo image/png", function () {
    const html = lerArquivo("index.html");

    assert.ok(fs.existsSync(path.join(pastaPublica, "favicon.png")));
    assert.match(html, /href="\/favicon\.png"\s+type="image\/png"/);
});

test("o resultado tem copiar, abrir no app e abrir no navegador", function () {
    const html = lerArquivo("index.html");

    assert.ok(html.includes('id="copyButton"'));
    assert.ok(html.includes('id="openAffiliateLink"'));
    assert.ok(html.includes("Abrir no app Shopee"));
    assert.ok(html.includes('id="openBrowserLink"'));
    assert.ok(html.includes("Abrir no navegador"));
    assert.ok(html.indexOf("Abrir no app Shopee") < html.indexOf("Abrir no navegador"));
});

test("botão do navegador abre em nova aba com o mesmo link gerado", function () {
    const html = lerArquivo("index.html");
    const script = lerArquivo("js/script.js");
    const trecho = html.slice(html.indexOf('id="openBrowserLink"'));

    assert.match(trecho.slice(0, 200), /target="_blank"/);
    assert.ok(script.includes("botaoAbrirNavegador.href"));
});

test("o botão de abrir usa o link gerado, sem esquemas inventados", function () {
    const script = lerArquivo("js/script.js");

    assert.ok(script.includes("botaoAbrirLink.href"));
    assert.ok(!/shopee:\/\//.test(script));
    assert.ok(!/intent:\/\//.test(script));
});

test("segunda área e pop-up com os textos e o link de afiliado exatos", function () {
    const html = lerArquivo("index.html");

    assert.ok(html.includes("Entrar na Shopee pelo meu link"));
    assert.ok(html.includes("Ajude-me a testar meu link de afiliado!"));
    assert.ok(html.includes("Antes de continuar, leia com atenção!"));
    assert.ok(html.includes("Sobre o produto que será aberto:"));
    assert.ok(html.includes("Para ajudar no teste:"));
    assert.ok(html.includes("Entendi, continuar para Shopee"));
    assert.ok(html.includes('href="https://s.shopee.com.br/3B9hR9FCCz"'));
    assert.ok(!html.includes("Não é necessário realizar uma compra"));
});

test("o botão Entrar na Shopee não tem link direto (só abre o pop-up)", function () {
    const html = lerArquivo("index.html");
    const inicio = html.indexOf('id="enterShopeeButton"');
    const tag = html.slice(html.lastIndexOf("<", inicio), html.indexOf(">", inicio));

    assert.ok(tag.startsWith("<button"));
    assert.ok(!tag.includes("href"));
    assert.ok(lerArquivo("js/script.js").includes("modalInstrucoes.showModal()"));
});

test("fonte Montserrat carregada e usada nos botões", function () {
    assert.ok(lerArquivo("index.html").includes("family=Montserrat:wght@700"));
    assert.match(lerArquivo("css/style.css"), /\.botao \{[^}]*"Montserrat"/);
});
