const CHAVE = "palco-eventos";

let eventos = carregar();
let situacaoAtual = "todos";
let idEditando = null;

const janela = document.getElementById("janela");
const form = document.getElementById("formEvento");

// Salvar e carregar no navegador
function carregar() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE)) || [];
    } catch (erro) {
        return [];
    }
}

function salvar() {
    try {
        localStorage.setItem(CHAVE, JSON.stringify(eventos));
    } catch (erro) {
        console.warn("Não foi possível salvar os eventos.", erro);
    }
}

// Quantos dias faltam (negativo = já passou)
function diasAte(data) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    return Math.round((new Date(data + "T00:00:00") - hoje) / 86400000);
}

function situacaoDe(evento) {
    if (evento.realizado) return "realizados";
    return diasAte(evento.data) < 0 ? "atrasados" : "proximos";
}

// Cria um elemento com texto (evita que o usuário injete HTML)
function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto) elemento.textContent = texto;
    return elemento;
}

function criarBotao(texto, acao) {
    const botao = criar("button", "", texto);
    botao.type = "button";
    botao.addEventListener("click", acao);
    return botao;
}

function criarIngresso(evento) {
    const situacao = situacaoDe(evento);
    const data = new Date(evento.data + "T00:00:00");

    const classes = { proximos: "", atrasados: "atrasado", realizados: "realizado" };
    const nomes = { proximos: "Próximo", atrasados: "Atrasado", realizados: "Realizado" };

    const ingresso = criar("article", "ingresso " + classes[situacao]);

    const dia = criar("div", "dia");
    dia.append(
        criar("strong", "", String(data.getDate()).padStart(2, "0")),
        criar("span", "", data.toLocaleDateString("pt-BR", { weekday: "short" }))
    );

    const acoes = criar("div", "acoes");
    acoes.append(
        criarBotao(evento.realizado ? "Reabrir" : "Concluir", function () {
            evento.realizado = !evento.realizado;
            atualizar();
        }),
        criarBotao("Editar", function () {
            abrirJanela(evento);
        }),
        criarBotao("Excluir", function () {
            if (confirm('Excluir "' + evento.nome + '"?')) {
                eventos = eventos.filter(e => e.id !== evento.id);
                atualizar();
            }
        })
    );

    const corpo = criar("div", "corpo");
    corpo.append(
        criar("p", "etiquetas", evento.categoria + " • " + nomes[situacao]),
        criar("h3", "", evento.nome),
        criar("p", "descricao", evento.descricao),
        acoes
    );

    ingresso.append(dia, corpo);
    return ingresso;
}

function mostrarEventos() {
    const lista = document.getElementById("listaEventos");
    const busca = document.getElementById("busca").value.toLowerCase().trim();
    const categoria = document.getElementById("filtroCategoria").value;

    const filtrados = eventos
        .filter(e => situacaoAtual === "todos" || situacaoDe(e) === situacaoAtual)
        .filter(e => categoria === "Todas" || e.categoria === categoria)
        .filter(e => (e.nome + " " + e.descricao).toLowerCase().includes(busca))
        .sort((a, b) => a.data.localeCompare(b.data));

    lista.replaceChildren();
    let mesAnterior = "";

    for (const evento of filtrados) {
        const mes = new Date(evento.data + "T00:00:00")
            .toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

        if (mes !== mesAnterior) {
            lista.append(criar("h2", "mes", mes));
            mesAnterior = mes;
        }

        lista.append(criarIngresso(evento));
    }

    document.getElementById("avisoVazio").hidden = filtrados.length > 0;
}

function atualizarResumo() {
    const contar = s => eventos.filter(e => situacaoDe(e) === s).length;
    const realizados = contar("realizados");
    const percentual = eventos.length ? Math.round(realizados / eventos.length * 100) : 0;

    document.getElementById("qtdTodos").textContent = eventos.length;
    document.getElementById("qtdProximos").textContent = contar("proximos");
    document.getElementById("qtdAtrasados").textContent = contar("atrasados");
    document.getElementById("qtdRealizados").textContent = realizados;
    document.getElementById("percentual").textContent = percentual + "%";
    document.getElementById("barra").value = percentual;

    const proximo = eventos
        .filter(e => situacaoDe(e) === "proximos")
        .sort((a, b) => a.data.localeCompare(b.data))[0];

    const dias = proximo ? diasAte(proximo.data) : null;

    document.getElementById("destaqueNome").textContent =
        proximo ? proximo.nome : "Sua agenda está livre";
    document.getElementById("destaqueInfo").textContent = proximo
        ? proximo.categoria + " • " + proximo.data.split("-").reverse().join("/")
        : "Crie um evento para começar.";
    document.getElementById("destaqueDias").textContent =
        dias === null ? "--" : dias === 0 ? "Hoje" : dias;
    document.getElementById("destaqueTexto").textContent =
        dias === 0 ? "" : dias === 1 ? "dia" : "dias";
}

function atualizar() {
    salvar();
    atualizarResumo();
    mostrarEventos();
}

// Janela de cadastro e edição
function abrirJanela(evento) {
    form.reset();
    idEditando = evento ? evento.id : null;
    document.getElementById("tituloJanela").textContent =
        evento ? "Editar evento" : "Criar evento";

    if (evento) {
        for (const campo of ["nome", "categoria", "data", "descricao"]) {
            document.getElementById(campo).value = evento[campo];
        }
    }

    janela.showModal();
}

form.addEventListener("submit", function (e) {
    e.preventDefault();

    const dados = {
        nome: document.getElementById("nome").value.trim(),
        categoria: document.getElementById("categoria").value,
        data: document.getElementById("data").value,
        descricao: document.getElementById("descricao").value.trim()
    };

    if (!dados.nome || !dados.descricao) {
        alert("Preencha o nome e a descrição.");
        return;
    }

    if (idEditando === null) {
        eventos.push({ id: Date.now(), realizado: false, ...dados });
    } else {
        Object.assign(eventos.find(ev => ev.id === idEditando), dados);
    }

    janela.close();
    atualizar();
});

document.getElementById("botaoNovo").addEventListener("click", () => abrirJanela());
document.getElementById("botaoCancelar").addEventListener("click", () => janela.close());
document.getElementById("busca").addEventListener("input", mostrarEventos);
document.getElementById("filtroCategoria").addEventListener("change", mostrarEventos);

document.querySelectorAll(".menu button").forEach(function (botao) {
    botao.addEventListener("click", function () {
        document.querySelector(".menu .ativo").classList.remove("ativo");
        botao.classList.add("ativo");
        situacaoAtual = botao.dataset.situacao;
        mostrarEventos();
    });
});

atualizar();
