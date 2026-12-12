const CHAVE_HISTORICO = "linkaffiliate:historico";
const LIMITE_HISTORICO = 5;
const TEMPO_AVISO_MS = 2500;

const formulario = document.getElementById("formulario");
const campoUrl = document.getElementById("productUrl");
const botaoGerar = document.getElementById("generateButton");
const mensagemErro = document.getElementById("mensagemErro");
const areaFormulario = document.getElementById("areaFormulario");
const areaResultado = document.getElementById("areaResultado");
const campoLinkGerado = document.getElementById("linkGerado");
const botaoCopiar = document.getElementById("copyButton");
const botaoNovoLink = document.getElementById("newLinkButton");
const botaoAbrirLink = document.getElementById("openAffiliateLink");
const botaoAbrirNavegador = document.getElementById("openBrowserLink");
const botaoEntrarShopee = document.getElementById("enterShopeeButton");
const modalInstrucoes = document.getElementById("modalInstrucoes");
const botaoContinuarShopee = document.getElementById("continueShopeeButton");
const botaoFecharModal = document.getElementById("closeModalButton");
const areaHistorico = document.getElementById("areaHistorico");
const listaHistorico = document.getElementById("listaHistorico");
const botaoLimparHistorico = document.getElementById("clearHistoryButton");
const aviso = document.getElementById("aviso");

let temporizadorAviso = null;
let gerandoLink = false;

/* ---------- Interface ---------- */

function mostrarErro(texto) {
    mensagemErro.textContent = texto;
    mensagemErro.hidden = false;
    campoUrl.classList.add("campo-invalido");
}

function limparErro() {
    mensagemErro.textContent = "";
    mensagemErro.hidden = true;
    campoUrl.classList.remove("campo-invalido");
}

function mostrarAviso(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;

    clearTimeout(temporizadorAviso);

    temporizadorAviso = setTimeout(function () {
        aviso.hidden = true;
    }, TEMPO_AVISO_MS);
}

function definirCarregando(carregando) {
    gerandoLink = carregando;
    botaoGerar.disabled = carregando;
    botaoGerar.classList.toggle("carregando", carregando);
    botaoGerar.querySelector(".botao-texto").textContent = carregando
        ? "Gerando..."
        : "Gerar link";
}

// Usa exatamente o link de afiliado retornado pela Shopee, sem alterações.
// O sistema operacional decide se abre o app da Shopee (links universais).
function definirLinkParaAbrir(link) {
    const linkSeguro = link.startsWith("https://");

    botaoAbrirLink.hidden = !linkSeguro;
    botaoAbrirLink.href = linkSeguro ? link : "#";

    // O botão do navegador usa o mesmo link de afiliado, em nova aba.
    botaoAbrirNavegador.hidden = !linkSeguro;
    botaoAbrirNavegador.href = linkSeguro ? link : "#";
}

function mostrarResultado(link) {
    campoLinkGerado.value = link;
    definirLinkParaAbrir(link);
    areaFormulario.hidden = true;
    areaResultado.hidden = false;
}

function reiniciarFormulario() {
    campoUrl.value = "";
    limparErro();
    areaResultado.hidden = true;
    areaFormulario.hidden = false;
    campoUrl.focus();
}

/* ---------- Validação ---------- */

function validarCampo(valor) {
    if (!valor) {
        return "Cole o link do produto antes de continuar.";
    }

    try {
        new URL(valor);
    } catch (erro) {
        return "Esse texto não é um link válido.";
    }

    return null;
}

/* ---------- Área de transferência ---------- */

async function copiarTexto(texto) {
    try {
        await navigator.clipboard.writeText(texto);
        mostrarAviso("Link copiado!");
    } catch (erro) {
        // Alternativa para navegadores sem permissão da API moderna.
        campoLinkGerado.select();
        document.execCommand("copy");
        mostrarAviso("Link copiado!");
    }
}

/* ---------- Histórico (armazenamento local) ---------- */

function lerHistorico() {
    try {
        const salvo = localStorage.getItem(CHAVE_HISTORICO);
        const lista = salvo ? JSON.parse(salvo) : [];
        return Array.isArray(lista) ? lista : [];
    } catch (erro) {
        return [];
    }
}

function salvarHistorico(lista) {
    try {
        localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lista));
    } catch (erro) {
        // Sem armazenamento disponível: o histórico simplesmente não persiste.
    }
}

function adicionarAoHistorico(link) {
    const semRepetido = lerHistorico().filter(function (item) {
        return item !== link;
    });

    semRepetido.unshift(link);
    salvarHistorico(semRepetido.slice(0, LIMITE_HISTORICO));
}

function criarItemHistorico(link) {
    const item = document.createElement("li");
    item.className = "historico-item";

    const texto = document.createElement("span");
    texto.className = "historico-link";
    texto.textContent = link;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "historico-copiar";
    botao.textContent = "Copiar";
    botao.addEventListener("click", function () {
        copiarTexto(link);
    });

    item.append(texto, botao);
    return item;
}

function renderizarHistorico() {
    const lista = lerHistorico();

    listaHistorico.replaceChildren();
    areaHistorico.hidden = lista.length === 0;

    lista.forEach(function (link) {
        listaHistorico.appendChild(criarItemHistorico(link));
    });
}

/* ---------- Comunicação com o backend ---------- */

async function solicitarLink(url) {
    const resposta = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url })
    });

    let dados = {};

    try {
        dados = await resposta.json();
    } catch (erro) {
        // Resposta sem JSON: usa a mensagem padrão abaixo.
    }

    if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível gerar o link.");
    }

    return dados.link;
}

async function aoEnviarFormulario(evento) {
    evento.preventDefault();

    if (gerandoLink) {
        return;
    }

    limparErro();

    const url = campoUrl.value.trim();
    const problema = validarCampo(url);

    if (problema) {
        mostrarErro(problema);
        return;
    }

    definirCarregando(true);

    try {
        const link = await solicitarLink(url);

        adicionarAoHistorico(link);
        renderizarHistorico();
        mostrarResultado(link);
    } catch (erro) {
        mostrarErro(erro.message);
    } finally {
        definirCarregando(false);
    }
}

/* ---------- Eventos ---------- */

formulario.addEventListener("submit", aoEnviarFormulario);

campoUrl.addEventListener("input", limparErro);

botaoCopiar.addEventListener("click", function () {
    copiarTexto(campoLinkGerado.value);
});

botaoNovoLink.addEventListener("click", reiniciarFormulario);

// Pop-up "Entrar na Shopee": sempre mostra as instruções antes de redirecionar.
botaoEntrarShopee.addEventListener("click", function () {
    modalInstrucoes.showModal();
});

botaoFecharModal.addEventListener("click", function () {
    modalInstrucoes.close();
});

botaoContinuarShopee.addEventListener("click", function () {
    modalInstrucoes.close();
});

// Clique fora da caixa (no fundo escurecido) também fecha o pop-up.
modalInstrucoes.addEventListener("click", function (evento) {
    if (evento.target === modalInstrucoes) {
        modalInstrucoes.close();
    }
});

botaoLimparHistorico.addEventListener("click", function () {
    salvarHistorico([]);
    renderizarHistorico();
});

renderizarHistorico();
