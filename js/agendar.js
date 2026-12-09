
/* =========================================================
   AGENDAMENTO - LUIZA RODRIGUES BELEZA E ESTÉTICA
   Arquivo: js/agendar.js
========================================================= */


/* =========================================================
   1. VARIÁVEIS GLOBAIS
========================================================= */

let procedimentosSelecionados = [];

let procedimentosInfo = {};
let procedimentosPorServico = {};

const API_PROCEDIMENTOS = "/admin/api/gerenciamento.php?ativos=1";

let carregamentoConcluido = false;

let inicioSemana = null;
let dataSelecionada = "";
let horarioSelecionado = "";

let anoSeletorMes = new Date().getFullYear();

let agendamentoEmAndamento = false;

const nomesMesesCalendario = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];

const nomesMesesCurtos = [
    "Jan", "Fev", "Mar", "Abr",
    "Mai", "Jun", "Jul", "Ago",
    "Set", "Out", "Nov", "Dez"
];


/* =========================================================
   2. FUNÇÕES AUXILIARES
========================================================= */

function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}


function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


function formatarDuracao(minutos) {
    minutos = Number(minutos || 0);

    const horas = Math.floor(minutos / 60);
    const restoMinutos = minutos % 60;

    if (horas > 0 && restoMinutos > 0) {
        return `${horas}h ${restoMinutos}min`;
    }

    if (horas > 0) {
        return `${horas}h`;
    }

    return `${restoMinutos}min`;
}


function formatarDataLocal(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}


function obterTotalProcedimentos() {
    return procedimentosSelecionados.reduce((total, nome) => {
        const info = procedimentosInfo[nome];

        return total + Number(info?.valor || 0);
    }, 0);
}


function obterDuracaoTotal() {
    return procedimentosSelecionados.reduce((total, nome) => {
        const info = procedimentosInfo[nome];

        return total + Number(info?.duracao || 0);
    }, 0);
}


/* =========================================================
   3. CARREGAMENTO DOS PROCEDIMENTOS PELA API
========================================================= */

async function carregarProcedimentos() {

    const selectServico = document.getElementById("servico");
    const selectProcedimento = document.getElementById("procedimento");

    if (!selectServico || !selectProcedimento) {
        return;
    }

    try {

        const resposta = await fetch(API_PROCEDIMENTOS);

        if (!resposta.ok) {
            throw new Error("Erro ao buscar os procedimentos.");
        }

        const dados = await resposta.json();

        if (!dados.sucesso || !Array.isArray(dados.procedimentos)) {
            throw new Error("Não foi possível carregar os procedimentos.");
        }

        selectServico.innerHTML = '<option value="">Selecione um serviço</option>';

        selectProcedimento.innerHTML = '<option value="">Selecione um procedimento</option>';

        procedimentosInfo = {};

        procedimentosPorServico = {};

        dados.procedimentos.forEach(item => {

            const servico = item.servico;
            const procedimento = item.procedimento;

            if (!servico || !procedimento) {
                return;
            }

            procedimentosInfo[procedimento] = {
                servico: servico,
                valor: Number(item.valor || 0),
                duracao: Number(item.duracao || 0)
            };

            if (!procedimentosPorServico[servico]) {
                procedimentosPorServico[servico] = [];
            }

            procedimentosPorServico[servico].push(procedimento);

        });

        Object.keys(procedimentosPorServico)
            .sort((a, b) => a.localeCompare(b, "pt-BR"))
            .forEach(servico => {

                const option = document.createElement("option");

                option.value = servico;
                option.textContent = servico;

                selectServico.appendChild(option);

            });

        carregamentoConcluido = true;

        // Recupera os parâmetros da URL, caso existam.
        const parametros = new URLSearchParams(window.location.search);

        const servicoURL = parametros.get("servico");
        const procedimentoURL = parametros.get("procedimento");

        if (servicoURL) {

            const servicoEncontrado = Object.keys(procedimentosPorServico)
                .find(servico =>
                    normalizarTexto(servico) === normalizarTexto(servicoURL)
                );

            if (servicoEncontrado) {

                selectServico.value = servicoEncontrado;

                mostrarProcedimentos();

                if (procedimentoURL) {

                    const procedimentoEncontrado =
                        procedimentosPorServico[servicoEncontrado]
                            .find(nome =>
                                normalizarTexto(nome) === normalizarTexto(procedimentoURL)
                            );

                    if (procedimentoEncontrado) {
                        selectProcedimento.value = procedimentoEncontrado;
                    }

                }

            }

        }

    } catch (erro) {

        console.error("Erro ao carregar procedimentos:", erro);

        selectServico.innerHTML =
            '<option value="">Erro ao carregar serviços</option>';

        Swal.fire({
            icon: "error",
            title: "Ops!",
            text: "Não foi possível carregar os procedimentos. Tente novamente."
        });

    }

}


/* =========================================================
   4. SELEÇÃO DE SERVIÇOS E PROCEDIMENTOS
========================================================= */

function mostrarProcedimentos() {

    const selectServico = document.getElementById("servico");
    const selectProcedimento = document.getElementById("procedimento");
    const grupoProcedimentos = document.getElementById("procedimentos-group");

    if (!selectServico || !selectProcedimento || !grupoProcedimentos) {
        return;
    }

    const servicoSelecionado = selectServico.value;

    selectProcedimento.innerHTML =
        '<option value="">Selecione um procedimento</option>';

    if (!servicoSelecionado || !procedimentosPorServico[servicoSelecionado]) {

        grupoProcedimentos.classList.add("hidden");

        return;
    }

    procedimentosPorServico[servicoSelecionado].forEach(nome => {

        const option = document.createElement("option");

        option.value = nome;
        option.textContent = nome;

        selectProcedimento.appendChild(option);

    });

    grupoProcedimentos.classList.remove("hidden");

}


function adicionarProcedimento() {

    const selectProcedimento = document.getElementById("procedimento");

    const procedimento = selectProcedimento.value;

    if (!procedimento) {

        Swal.fire({
            icon: "warning",
            title: "Selecione um procedimento",
            text: "Escolha um procedimento antes de adicionar."
        });

        return;
    }

    if (procedimentosSelecionados.includes(procedimento)) {

        Swal.fire({
            icon: "info",
            title: "Procedimento já adicionado",
            text: "Esse procedimento já está na sua lista."
        });

        return;
    }

    procedimentosSelecionados.push(procedimento);

    atualizarListaProcedimentos();

    selectProcedimento.value = "";

}


function atualizarListaProcedimentos() {

    const lista = document.getElementById("listaProcedimentos");

    const resumo = document.getElementById("resumoProcedimentos");

    const duracaoTotal = document.getElementById("duracaoTotal");

    const valorTotal = document.getElementById("valorTotal");

    if (!lista) {
        return;
    }

    lista.innerHTML = "";

    let totalValor = 0;
    let totalDuracao = 0;

    procedimentosSelecionados.forEach((nome, indice) => {

        const info = procedimentosInfo[nome];

        if (!info) {
            return;
        }

        totalValor += Number(info.valor || 0);

        totalDuracao += Number(info.duracao || 0);

        const item = document.createElement("div");

        item.className = "procedimento-selecionado";

        const nomeProcedimento = document.createElement("span");

        nomeProcedimento.textContent = nome;

        const informacoes = document.createElement("span");

        informacoes.textContent =
            `${formatarDuracao(info.duracao)} • ${formatarMoeda(info.valor)}`;

        const botaoRemover = document.createElement("button");

        botaoRemover.type = "button";

        botaoRemover.innerHTML = '<i class="fa-solid fa-trash"></i>';

        botaoRemover.setAttribute("aria-label", "Remover procedimento");

        botaoRemover.onclick = () => removerProcedimento(indice);

        item.appendChild(nomeProcedimento);

        item.appendChild(informacoes);

        item.appendChild(botaoRemover);

        lista.appendChild(item);

    });

    if (duracaoTotal) {
        duracaoTotal.textContent = formatarDuracao(totalDuracao);
    }

    if (valorTotal) {
        valorTotal.textContent = formatarMoeda(totalValor);
    }

    if (resumo) {

        if (procedimentosSelecionados.length > 0) {
            resumo.classList.remove("hidden");
        } else {
            resumo.classList.add("hidden");
        }

    }

}


function removerProcedimento(indice) {

    procedimentosSelecionados.splice(indice, 1);

    atualizarListaProcedimentos();

}


/* =========================================================
   5. MENU
========================================================= */

function toggleMenu() {

    const menu = document.getElementById("nav");

    if (menu) {
        menu.classList.toggle("ativo");
    }

}


/* =========================================================
   6. ABRIR E FECHAR MODAL DE AGENDAMENTO
========================================================= */

function abrirModalHorario() {

    const nome = document.getElementById("nome").value.trim();

    const telefone = document.getElementById("telefone").value.replace(/\D/g, "");

    if (!nome) {

        Swal.fire({
            icon: "warning",
            title: "Informe seu nome",
            text: "Preencha seu nome para continuar."
        });

        return;
    }

    if (telefone.length !== 11) {

        Swal.fire({
            icon: "warning",
            title: "Telefone inválido",
            text: "Informe um telefone com DDD e 11 números."
        });

        return;
    }

    if (procedimentosSelecionados.length === 0) {

        Swal.fire({
            icon: "warning",
            title: "Selecione um procedimento",
            text: "Adicione pelo menos um procedimento para continuar."
        });

        return;
    }

    const modal = document.getElementById("modalHorario");

    modal.style.display = "flex";

    document.getElementById("etapaHorario").style.display = "block";

    document.getElementById("etapaSinal").style.display = "none";

    inicializarSemanaCalendario();

    dataSelecionada = "";

    horarioSelecionado = "";
    ocultarResumoHorario();

    gerarDias();

}


function fecharModalHorario() {

    const modal = document.getElementById("modalHorario");

    if (modal) {
        modal.style.display = "none";
    }

}

/* =========================================================
   7. CALENDÁRIO SEMANAL
========================================================= */

function obterDataMinimaAgendamento() {

    const data = new Date();

    data.setHours(0, 0, 0, 0);
    data.setDate(data.getDate() + 1);

    return data;

}


function obterSegundaFeira(data) {

    const segunda = new Date(data);

    segunda.setHours(0, 0, 0, 0);

    const diaSemana = segunda.getDay();

    const diferenca = diaSemana === 0
        ? -6
        : 1 - diaSemana;

    segunda.setDate(segunda.getDate() + diferenca);

    return segunda;

}


function adicionarDias(data, quantidade) {

    const resultado = new Date(data);

    resultado.setDate(resultado.getDate() + quantidade);

    return resultado;

}


function mesmaData(data1, data2) {

    return (
        data1.getFullYear() === data2.getFullYear() &&
        data1.getMonth() === data2.getMonth() &&
        data1.getDate() === data2.getDate()
    );

}


function inicializarSemanaCalendario() {

    const dataMinima = obterDataMinimaAgendamento();

    inicioSemana = obterSegundaFeira(dataMinima);

    // Se amanhã for domingo, começa na próxima segunda-feira.
    if (dataMinima.getDay() === 0) {
        inicioSemana = adicionarDias(inicioSemana, 7);
    }

}


function gerarDias() {

    const container = document.getElementById("diasModal");

    const mesAtual = document.getElementById("mesAtual");

    if (!container || !mesAtual || !inicioSemana) {
        return;
    }

    container.innerHTML = "";

    const dataMinima = obterDataMinimaAgendamento();

    const diasSemana = [
        "Seg",
        "Ter",
        "Qua",
        "Qui",
        "Sex",
        "Sáb",
        "Dom"
    ];

    let primeiroDisponivel = null;

    for (let i = 0; i < 7; i++) {

        const data = adicionarDias(inicioSemana, i);

        const botao = document.createElement("button");

        botao.type = "button";

        botao.className = "dia-modal";

        botao.textContent = data.getDate();

        botao.setAttribute(
            "aria-label",
            `${diasSemana[i]}, ${data.toLocaleDateString("pt-BR")}`
        );

        const dataPassada = data < dataMinima;

        const domingo = data.getDay() === 0;

        if (dataPassada || domingo) {

            botao.disabled = true;

            if (domingo) {
                botao.classList.add("domingo");
            }

        } else {

            if (!primeiroDisponivel) {
                primeiroDisponivel = {
                    data: data,
                    botao: botao
                };
            }

            botao.addEventListener("click", () => {

                document.querySelectorAll("#diasModal .dia-modal")
                    .forEach(dia => dia.classList.remove("ativo"));

                botao.classList.add("ativo");

                dataSelecionada = formatarDataLocal(data);

                horarioSelecionado = "";

                buscarHorarios(dataSelecionada);

            });

        }

        container.appendChild(botao);

    }

    // O mês exibido acompanha o primeiro dia válido da semana.
    const dataReferencia = primeiroDisponivel
        ? primeiroDisponivel.data
        : inicioSemana;

    mesAtual.innerHTML = `
        ${nomesMesesCalendario[dataReferencia.getMonth()]}
        ${dataReferencia.getFullYear()}
        <i class="fa-solid fa-chevron-down"></i>
    `;

    // Mantém a seleção automática do primeiro dia disponível.
    if (primeiroDisponivel) {

        primeiroDisponivel.botao.classList.add("ativo");

        dataSelecionada = formatarDataLocal(primeiroDisponivel.data);

        buscarHorarios(dataSelecionada);

    } else {

        dataSelecionada = "";

        horarioSelecionado = "";

        const horarios = document.querySelector(".horarios-modal");

        if (horarios) {
            horarios.innerHTML =
                "<p>Não há dias disponíveis nesta semana.</p>";
        }

    }

}


/* =========================================================
   8. SELETOR DE MÊS E ANO
========================================================= */

function abrirSeletorMes() {

    const overlay = document.getElementById("seletorMesOverlay");

    if (!overlay) {
        return;
    }

    const dataReferencia = inicioSemana || obterDataMinimaAgendamento();

    anoSeletorMes = dataReferencia.getFullYear();

    renderizarSeletorMes();

    overlay.style.display = "flex";

}


function fecharSeletorMes(event) {

    const overlay = document.getElementById("seletorMesOverlay");

    if (!overlay) {
        return;
    }

    // Fecha somente quando o clique acontece no fundo.
    if (!event || event.target === overlay) {
        overlay.style.display = "none";
    }

}


function renderizarSeletorMes() {

    const lista = document.getElementById("listaMeses");

    const anoTexto = document.getElementById("anoSeletor");

    if (!lista || !anoTexto) {
        return;
    }

    lista.innerHTML = "";

    anoTexto.textContent = anoSeletorMes;

    const dataMinima = obterDataMinimaAgendamento();

    const mesMinimo = dataMinima.getMonth();

    const anoMinimo = dataMinima.getFullYear();

    const mesExibido = inicioSemana
        ? inicioSemana.getMonth()
        : mesMinimo;

    const anoExibido = inicioSemana
        ? inicioSemana.getFullYear()
        : anoMinimo;

    nomesMesesCalendario.forEach((nome, indice) => {

        const botao = document.createElement("button");

        botao.type = "button";

        botao.className = "mes-opcao";

        botao.textContent = nomesMesesCurtos[indice];

        const mesPassado =
            anoSeletorMes < anoMinimo ||
            (
                anoSeletorMes === anoMinimo &&
                indice < mesMinimo
            );

        if (mesPassado) {

            botao.disabled = true;

        }

        if (
            indice === mesExibido &&
            anoSeletorMes === anoExibido
        ) {

            botao.classList.add("ativo");

        }

        botao.addEventListener("click", () => {

            selecionarMesCalendario(indice, anoSeletorMes);

        });

        lista.appendChild(botao);

    });

}


function alterarAnoSeletor(diferenca) {

    const novoAno = anoSeletorMes + diferenca;

    const anoMinimo = obterDataMinimaAgendamento().getFullYear();

    if (novoAno < anoMinimo) {
        return;
    }

    anoSeletorMes = novoAno;

    renderizarSeletorMes();

}


function selecionarMesCalendario(mes, ano) {

    const dataMinima = obterDataMinimaAgendamento();

    let primeiroDia = new Date(ano, mes, 1);

    // Não permite selecionar um mês anterior ao atual.
    const ultimoDiaDoMes = new Date(ano, mes + 1, 0);

    if (ultimoDiaDoMes < dataMinima) {
        return;
    }

    // Se for o mês atual, começa a partir de amanhã.
    if (
        ano === dataMinima.getFullYear() &&
        mes === dataMinima.getMonth()
    ) {

        primeiroDia = new Date(dataMinima);

    }

    inicioSemana = obterSegundaFeira(primeiroDia);

    // Se o mês começar em um domingo e o primeiro dia válido
    // for domingo, pula para a próxima segunda-feira.
    if (primeiroDia.getDay() === 0) {
        inicioSemana = adicionarDias(inicioSemana, 7);
    }

    dataSelecionada = "";

    horarioSelecionado = "";

    const overlay = document.getElementById("seletorMesOverlay");

    if (overlay) {
        overlay.style.display = "none";
    }

    gerarDias();

}

/* =========================================================
   9. BUSCAR HORÁRIOS DISPONÍVEIS
========================================================= */

function ocultarResumoHorario() {

    const resumo = document.getElementById("resumoHorarioSelecionado");
    const botao = document.getElementById("btnContinuarHorario");

    if (resumo) {
        resumo.style.display = "none";
    }

    if (botao) {
        botao.disabled = true;
    }

}


function mostrarResumoHorario(horario) {

    const resumo = document.getElementById("resumoHorarioSelecionado");
    const botao = document.getElementById("btnContinuarHorario");

    const nome = document.getElementById("nome").value.trim();

    const data = new Date(`${dataSelecionada}T12:00:00`);

    document.getElementById("resumoHorarioNome").textContent = nome;

    document.getElementById("resumoHorarioData").textContent =
        data.toLocaleDateString("pt-BR");

    document.getElementById("resumoHorarioHora").textContent = horario;

    document.getElementById("resumoHorarioProcedimentos").textContent =
        procedimentosSelecionados.join(", ");

    resumo.style.display = "flex";

    botao.disabled = false;

}


async function buscarHorarios(data) {

    const container = document.querySelector(".horarios-modal");

    const status = document.getElementById("statusAgendamento");

    if (!container) {
        return;
    }

    container.innerHTML = "<p>Carregando horários...</p>";

    if (status) {
        status.textContent = "";
    }

    horarioSelecionado = "";

    ocultarResumoHorario();

    try {

        const dados = new FormData();

        dados.append("data", data);

        dados.append(
            "procedimentos",
            procedimentosSelecionados.join(", ")
        );

        const resposta = await fetch("buscar_horarios.php", {
            method: "POST",
            body: dados
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar os horários.");
        }

        const resultado = await resposta.json();

        container.innerHTML = "";

        const horarios = Array.isArray(resultado)
            ? resultado
            : resultado.horarios;

        if (
            !horarios ||
            !Array.isArray(horarios) ||
            horarios.length === 0
        ) {

            container.innerHTML =
                "<p>Não há horários disponíveis para esta data.</p>";

            return;

        }

        horarios.forEach(item => {

            const horario = typeof item === "string"
                ? item
                : item.horario;

            if (!horario) {
                return;
            }

            const botao = document.createElement("button");

            botao.type = "button";

            botao.className = "horario-opcao";

            botao.textContent = horario;

            botao.addEventListener("click", () => {

                document.querySelectorAll(".horario-opcao")
                    .forEach(opcao => opcao.classList.remove("ativo"));

                botao.classList.add("ativo");

                horarioSelecionado = horario;
                mostrarResumoHorario(horario);

                if (status) {
                    status.textContent = "";
                }

            });

            container.appendChild(botao);

        });

        if (container.children.length === 0) {

            container.innerHTML =
                "<p>Não há horários disponíveis para esta data.</p>";

        }

    } catch (erro) {

        console.error("Erro ao buscar horários:", erro);

        container.innerHTML =
            "<p>Erro ao carregar os horários. Tente novamente.</p>";

    }

}

/* =========================================================
   10. NAVEGAÇÃO DAS SEMANAS E HORÁRIOS
========================================================= */

function avancarDias() {

    if (!inicioSemana) {
        return;
    }

    inicioSemana = adicionarDias(inicioSemana, 7);

    dataSelecionada = "";

    horarioSelecionado = "";

    gerarDias();

}


function voltarDias() {

    if (!inicioSemana) {
        return;
    }

    const semanaAnterior = adicionarDias(inicioSemana, -7);

    const dataMinima = obterDataMinimaAgendamento();

    const domingoDaSemanaAnterior = adicionarDias(semanaAnterior, 6);

    // Não permite voltar para semanas totalmente anteriores
    // à primeira data possível de agendamento.
    if (domingoDaSemanaAnterior < dataMinima) {
        return;
    }

    inicioSemana = semanaAnterior;

    dataSelecionada = "";

    horarioSelecionado = "";

    gerarDias();

}


function avancarHorarios() {

    const container = document.querySelector(".horarios-modal");

    if (container) {

        container.scrollBy({
            left: 180,
            behavior: "smooth"
        });

    }

}


function voltarHorarios() {

    const container = document.querySelector(".horarios-modal");

    if (container) {

        container.scrollBy({
            left: -180,
            behavior: "smooth"
        });

    }

}


/* =========================================================
   11. ETAPA DO SINAL DE 20%
========================================================= */

function irParaEtapaSinal() {

    if (!dataSelecionada) {

        Swal.fire({
            icon: "warning",
            title: "Selecione uma data",
            text: "Escolha um dia disponível para continuar."
        });

        return;

    }

    if (!horarioSelecionado) {

        Swal.fire({
            icon: "warning",
            title: "Selecione um horário",
            text: "Escolha um dos horários disponíveis."
        });

        return;

    }

    if (procedimentosSelecionados.length === 0) {

        Swal.fire({
            icon: "warning",
            title: "Nenhum procedimento selecionado",
            text: "Volte e selecione pelo menos um procedimento."
        });

        return;

    }

    const data = new Date(`${dataSelecionada}T12:00:00`);

    const dataFormatada = data.toLocaleDateString("pt-BR");

    const total = obterTotalProcedimentos();

    const sinal = Math.round(total * 100 * 0.20);

    document.getElementById("sinalData").textContent = dataFormatada;

    document.getElementById("sinalHorario").textContent = horarioSelecionado;

    document.getElementById("sinalProcedimentos").textContent =
        procedimentosSelecionados.join(", ");

    document.getElementById("sinalTotal").textContent =
        formatarMoeda(total);

    document.getElementById("sinalValor").textContent =
        formatarMoeda(sinal / 100);

    document.getElementById("etapaHorario").style.display = "none";

    document.getElementById("etapaSinal").style.display = "block";

    document.getElementById("aceitePoliticaSinal").checked = false;

}


function voltarParaHorario() {

    document.getElementById("etapaSinal").style.display = "none";

    document.getElementById("etapaHorario").style.display = "block";

}


/* =========================================================
   12. INICIAR PAGAMENTO DO SINAL
========================================================= */

async function iniciarPagamentoSinal() {

    if (agendamentoEmAndamento) {
        return;
    }

    const aceite = document.getElementById("aceitePoliticaSinal");

    const botao = document.getElementById("btnPagamentoSinal");

    const nome = document.getElementById("nome").value.trim();

    const telefone = document.getElementById("telefone").value.replace(/\D/g, "");

    if (!aceite.checked) {

        Swal.fire({
            icon: "warning",
            title: "Confirme a política",
            text: "Você precisa concordar com a política de agendamento para continuar."
        });

        return;

    }

    if (!dataSelecionada || !horarioSelecionado) {

        Swal.fire({
            icon: "warning",
            title: "Horário não selecionado",
            text: "Volte e selecione uma data e um horário."
        });

        return;

    }

    if (procedimentosSelecionados.length === 0) {

        Swal.fire({
            icon: "warning",
            title: "Procedimentos não selecionados",
            text: "Selecione pelo menos um procedimento."
        });

        return;

    }

    if (!nome || nome.length < 3) {

        Swal.fire({
            icon: "warning",
            title: "Nome inválido",
            text: "Informe seu nome completo."
        });

        return;

    }

    if (telefone.length !== 11) {

        Swal.fire({
            icon: "warning",
            title: "Telefone inválido",
            text: "Confira o número de telefone informado."
        });

        return;

    }

    agendamentoEmAndamento = true;

    botao.disabled = true;

    botao.textContent = "AGUARDE...";

    try {

        const dados = {
            nome: nome,
            telefone: telefone,
            data: dataSelecionada,
            horario: horarioSelecionado,
            procedimentos: procedimentosSelecionados
        };

        const resposta = await fetch("criar_pagamento.php", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(dados)

        });

        const resultado = await resposta.json();

        if (!resposta.ok || !resultado.sucesso || !resultado.url) {

            throw new Error(
                resultado.mensagem ||
                "Não foi possível iniciar o pagamento."
            );

        }

        // Só permite redirecionamento para endereço HTTPS.
        const urlPagamento = new URL(resultado.url);

        if (urlPagamento.protocol !== "https:") {
            throw new Error("Endereço de pagamento inválido.");
        }

        window.location.href = urlPagamento.href;

    } catch (erro) {

        console.error("Erro ao iniciar pagamento:", erro);

        Swal.fire({
            icon: "error",
            title: "Erro ao iniciar pagamento",
            text: erro.message || "Não foi possível iniciar o pagamento. Tente novamente."
        });

        agendamentoEmAndamento = false;

        botao.disabled = false;

        botao.textContent = "IR PARA O PAGAMENTO";

    }

}


/* =========================================================
   13. MÁSCARA DO TELEFONE
========================================================= */

function configurarMascaraTelefone() {

    const telefoneInput = document.getElementById("telefone");

    if (!telefoneInput) {
        return;
    }

    telefoneInput.addEventListener("input", function (e) {

        let valor = e.target.value.replace(/\D/g, "");

        valor = valor.substring(0, 11);

        if (valor.length > 7) {

            valor = valor.replace(
                /^(\d{2})(\d{5})(\d{0,4}).*/,
                "($1) $2-$3"
            );

        } else if (valor.length > 2) {

            valor = valor.replace(
                /^(\d{2})(\d{0,5})/,
                "($1) $2"
            );

        } else if (valor.length > 0) {

            valor = valor.replace(/^(\d*)/, "($1");

        }

        e.target.value = valor;

    });

}


/* =========================================================
   14. INICIALIZAÇÃO
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    carregarProcedimentos();

    configurarMascaraTelefone();

});
