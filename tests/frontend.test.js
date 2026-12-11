const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const pastaPublica = path.join(__dirname, "..", "public");

function lerArquivo(caminhoRelativo) {
    return fs.readFileSync(path.join(pastaPublica, caminhoRelativo), "utf8");
}

test("imagem de agradecimento existe e o HTML aponta para ela", function () {
    const html = lerArquivo("index.html");

    assert.ok(fs.existsSync(path.join(pastaPublica, "foto-agradecimento.jpeg")));
    assert.ok(html.includes('src="/foto-agradecimento.jpeg"'));
    assert.ok(!html.includes("Foto agradecimento"));
});

test("favicon existe e declara o tipo image/png", function () {
    const html = lerArquivo("index.html");

    assert.ok(fs.existsSync(path.join(pastaPublica, "favicon.png")));
    assert.match(html, /href="\/favicon\.png"\s+type="image\/png"/);
});

test("há exatamente os dois botões de uso do link", function () {
    const html = lerArquivo("index.html");

    assert.ok(html.includes('id="copyButton"'));
    assert.ok(html.includes('id="openAffiliateLink"'));
    assert.ok(html.includes("Abrir meu link de afiliado"));
});

test("o botão de abrir usa o link gerado, sem esquemas inventados", function () {
    const script = lerArquivo("js/script.js");

    assert.ok(script.includes("botaoAbrirLink.href"));
    assert.ok(!/shopee:\/\//.test(script));
    assert.ok(!/intent:\/\//.test(script));
});
