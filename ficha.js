const parametrosFicha = new URLSearchParams(window.location.search);
const idFicha = parametrosFicha.get("ficha");
const idCampanhaFicha = parametrosFicha.get("campanha");

if (idCampanhaFicha) document.body.classList.add("ficha-em-campanha");

const botaoVoltarFicha = document.querySelector(".botao-voltar");
if (botaoVoltarFicha) {
  botaoVoltarFicha.onclick = async () => {
    try {
      await aguardarSalvamentosPendentesFicha();
    } catch (erro) {
      console.error("Erro ao salvar antes de sair da ficha:",erro);
      alert("Não foi possível concluir o salvamento. A página permanecerá aberta para evitar perder alterações.");
      return;
    }
    if (idCampanhaFicha) {
      window.location.href = `index.html?campanha=${encodeURIComponent(idCampanhaFicha)}`;
      return;
    }
    window.location.href = "index-suas-fichas.html";
  };
}

const previewLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

const campoNomeFicha = document.getElementById("nome-personagem-ficha");
const campoFotoFicha = document.getElementById("input-foto-ficha");
const imagemFotoFicha = document.getElementById("imagem-foto-ficha");
const semFotoFicha = document.getElementById("sem-foto-ficha");
const botaoRemoverFotoFicha = document.getElementById("remover-foto-ficha");
const botaoAbrirInformacoesFicha = document.getElementById("abrir-informacoes-ficha");
const modalInformacoesFicha = document.getElementById("modal-informacoes-ficha");
const botaoFecharInformacoesFicha = document.getElementById("fechar-informacoes-ficha");
const conteudoInformacoesFicha = document.getElementById("conteudo-informacoes-ficha");
const areaPersonagensCampanhaFicha = document.getElementById("personagens-campanha-ficha");
const listaPersonagensCampanhaFicha = document.getElementById("lista-personagens-campanha-ficha");
const painelHistoricoCampanhaFicha = document.getElementById("historico-campanha-ficha");
const secaoHistoricoMestreCampanhaFicha = document.getElementById("historico-mestre-campanha-ficha");
const listaHistoricoJogadoresCampanhaFicha = document.getElementById("lista-historico-jogadores-campanha-ficha");
const listaHistoricoMestreCampanhaFicha = document.getElementById("lista-historico-mestre-campanha-ficha");

let dadosFichaAtual = null;
let nomeFichaSalvo = "";
let podeEditarFichaAtual = true;
let podeAlterarNiveisFicha = false;
let papelCampanhaFichaAtual = null;
let tipoFichaCampanhaAtual = null;
let cancelarEscutaVinculosPersonagensFicha = null;
let cancelamentosDadosPersonagensFicha = [];
let ordemPersonagensCampanhaFicha = [];
let dadosPersonagensCampanhaFicha = new Map();
let versaoEscutaPersonagensCampanhaFicha = 0;
let cancelarEscutaHistoricoJogadoresCampanhaFicha = null;
let cancelarEscutaHistoricoMestreCampanhaFicha = null;
let rolagensJogadoresCampanhaFicha = [];
let rolagensMestreCampanhaFicha = [];
let painelGruposCampanhaFicha = null;

/* Elementos da aba Informações */

const campoOcupacao1Ficha = document.getElementById("ocupacao-1-ficha");
const campoOcupacao2Ficha = document.getElementById("ocupacao-2-ficha");
const campoPerfilFicha = document.getElementById("perfil-ficha");
const campoIdadeFicha = document.getElementById("idade-ficha");
const campoAparenciaFicha = document.getElementById("aparencia-ficha");
const campoPassadoFicha = document.getElementById("passado-ficha");
const campoAnotacoesFicha = document.getElementById("anotacoes-ficha");

let ocupacoesFichaDisponiveis = [];

function verificarElementosPontosFicha() {
  const elementos = {
    "ncp-ficha": campoNcpFicha,
    "neo-ficha": campoNeoFicha,
    "credito-ficha": campoCreditoFicha,
    "contador-atributos-ficha": contadorAtributosFicha,

    "fisico-ficha": campoFisicoFicha,
    "cognicao-ficha": campoCognicaoFicha,
    "presenca-ficha": campoPresencaFicha,
    "deslocamento-metros-ficha": campoDeslocamentoMetrosFicha,
    "deslocamento-quadrados-ficha": campoDeslocamentoQuadradosFicha,

    "pv-atual-ficha": campoPvAtualFicha,
    "pv-maximo-ficha": campoPvMaximoFicha,
    "pd-atual-ficha": campoPdAtualFicha,
    "pd-maximo-ficha": campoPdMaximoFicha,

    "lista-pericias-ficha": listaPericiasFicha,

    "tipo-rolagem-ficha": tipoRolagemFicha,
    "rolagem-pericia-ficha": areaRolagemPericiaFicha,
    "rolagem-outro-ficha": areaRolagemOutroFicha,
    "pesquisa-pericia-rolagem": pesquisaPericiaRolagem,
    "quantidade-d20-ficha": quantidadeD20Ficha,
    "valor-teste-pericia": valorTestePericia,

    "rolar-ficha": botaoRolarFicha,
    "salvar-rolagem-ficha": botaoSalvarRolagemFicha,

    ".dados-resultado-ficha": dadosResultadoFicha,
    ".resultado-sucesso-ficha": resultadoSucessoFicha,

    "lista-historico-rolagens-ficha": listaHistoricoRolagensFicha,
    "lista-rolagens-salvas-ficha": listaRolagensSalvasFicha
  };

  const faltando = Object.entries(elementos)
    .filter(([, elemento]) => !elemento)
    .map(([nome]) => nome);

  if (faltando.length > 0) {
    throw new Error(
      `Elementos ausentes na tela de Pontos de Ficha: ${faltando.join(", ")}`
    );
  }
}

/* Acesso pela campanha */

function redirecionarSemAcessoFicha() {
  window.location.replace(idCampanhaFicha ? "index.html" : "index-suas-fichas.html");
}
async function prepararContextoCampanhaFicha(usuario) {
  if (
    !idCampanhaFicha ||
    !usuario ||
    !idFicha
  ) return null;

  const referenciaCampanha =
    db.collection("campanhas")
      .doc(idCampanhaFicha);

  const referenciaMembro =
    referenciaCampanha
      .collection("membros")
      .doc(usuario.uid);

  try {
    const membro =
      await referenciaMembro.get();

    if (!membro.exists) {
      return null;
    }

    const papel =
      membro.data().papel ||
      "jogador";

    /* Primeiro verifica se é uma ficha de Jogador */

    const vinculoJogador =
      await referenciaCampanha
        .collection("fichasJogadores")
        .doc(idFicha)
        .get();

    if (vinculoJogador.exists) {
      const dadosVinculo =
        vinculoJogador.data();

      if (
        (dadosVinculo.fichaId ||
          vinculoJogador.id) !==
        idFicha
      ) return null;

      await db.collection(
        "acessosFichas"
      )
        .doc(idFicha)
        .collection("usuarios")
        .doc(usuario.uid)
        .set({
          campanhaId:
            idCampanhaFicha
        });

      return {
        papel: papel,
        tipo: "jogador"
      };
    }

    /* NPCs só podem ser abertos por Mestres */

    if (papel !== "mestre") {
      return null;
    }

    const vinculoNpc =
      await referenciaCampanha
        .collection("fichasNpcs")
        .doc(idFicha)
        .get();

    if (!vinculoNpc.exists) {
      return null;
    }

    const dadosNpc =
      vinculoNpc.data();

    if (
      (dadosNpc.fichaId ||
        vinculoNpc.id) !==
      idFicha
    ) return null;

    await db.collection(
      "acessosFichas"
    )
      .doc(idFicha)
      .collection("usuarios")
      .doc(usuario.uid)
      .set({
        campanhaId:
          idCampanhaFicha
      });

    return {
      papel: papel,
      tipo: "npc"
    };

  } catch (erro) {
    console.error(
      "Erro ao preparar acesso da ficha pela campanha:",
      erro
    );

    return null;
  }
}
async function garantirAcessoPersonagemCampanhaFicha(fichaId) {
  const usuario = auth.currentUser;
  if (!usuario || !idCampanhaFicha || !fichaId) return false;

  try {
    await db.collection("acessosFichas").doc(fichaId).collection("usuarios").doc(usuario.uid).set({
      campanhaId: idCampanhaFicha
    });
    return true;
  } catch (erro) {
    console.error(`Erro ao liberar acesso ao personagem ${fichaId}:`,erro);
    return false;
  }
}

async function verificarPermissaoNiveisFicha(usuario) {
  if (previewLocal) return true;
  if (!usuario) return false;

  return (typeof UID_CRIADOR_CAMPANHAS !== "undefined" && usuario.uid === UID_CRIADOR_CAMPANHAS);
}

function restaurarCamposNiveisFicha() {
  const ncp =
    String(
      Number(dadosFichaAtual?.ncp) || 0
    );

  const neo =
    String(
      Number(dadosFichaAtual?.neo) || 0
    );

  campoNcpFicha.value = ncp;
  campoNeoFicha.value = neo;

  if (campoNivelPerfilHabilidadesFicha) {
    campoNivelPerfilHabilidadesFicha.value = ncp;
  }

  if (campoNivelOcupacaoHabilidadesFicha) {
    campoNivelOcupacaoHabilidadesFicha.value = neo;
  }
}

function aplicarPermissaoNiveisFicha() {
  const campos = [
    campoNcpFicha,
    campoNeoFicha,
    campoNivelPerfilHabilidadesFicha,
    campoNivelOcupacaoHabilidadesFicha
  ].filter(Boolean);

  campos.forEach(campo => {
    campo.disabled =
      !podeAlterarNiveisFicha;

    campo.title =
      podeAlterarNiveisFicha
        ? "Alterar Nível"
        : "Somente o Mestre principal pode alterar este Nível.";
  });
}

/* Permissão de edição */

function aplicarPermissaoEdicaoFicha() {
  if (podeEditarFichaAtual) return;

  document.body.classList.add("ficha-somente-leitura");

  document.querySelectorAll(".painel-ficha input, .painel-ficha textarea").forEach(campo => {
    if (campo.type === "file") campo.disabled = true;
    else campo.readOnly = true;
  });

  document.querySelectorAll(".painel-ficha select").forEach(campo => {
    campo.disabled = true;
  });

  document.querySelectorAll([
    "#remover-foto-ficha",
    ".sigla-atributo-pericia",
    ".adicionar-dado-rolagem",
    "#rolar-ficha",
    "#salvar-rolagem-ficha",
    ".botao-excluir-rolagem-salva",
    ".adicionar-habilidade-ficha",
    ".excluir-habilidade-ficha",
    ".adicionar-habilidade-catalogo",
    "#adicionar-item-ficha",
    "#criar-item-ficha",
    "#confirmar-criar-item-ficha",
    ".excluir-item-ficha",
    ".adicionar-catalogo-item-ficha",
    "#alterar-pericias-naturais-ficha",
    "#cancelar-editor-pericias-naturais",
    "#salvar-editor-pericias-naturais"
  ].join(",")).forEach(botao => {
    botao.disabled = true;
  });

  botaoRemoverFotoFicha.hidden = true;
}

/* Personagens da campanha acima da ficha */

function cancelarEscutasPersonagensCampanhaFicha() {
  if (cancelarEscutaVinculosPersonagensFicha) cancelarEscutaVinculosPersonagensFicha();
  cancelarEscutaVinculosPersonagensFicha = null;

  cancelamentosDadosPersonagensFicha.forEach(cancelar => cancelar());
  cancelamentosDadosPersonagensFicha = [];
}
function dividirLinhasPersonagensCampanhaFicha(total) {
  const linhas = [];
  let restante = total;

  while (restante > 0) {
    if (restante === 4) {
      linhas.push(2,2);
      break;
    }

    if (restante >= 3) {
      linhas.push(3);
      restante -= 3;
      continue;
    }

    linhas.push(restante);
    break;
  }

  return linhas;
}
function recursoCardSalvoValidoFicha(recurso) {
  return recurso && typeof recurso === "object" &&
    Number.isInteger(recurso.atual) && recurso.atual >= 0 &&
    Number.isInteger(recurso.maximo) && recurso.maximo >= 0;
}

function obterValorPericiaCardPersonagemFicha(ficha,nome) {
  const id = criarIdPericiaPontosFicha(nome);
  const salva = ficha?.pericias?.[id] || {};

  if (Number.isInteger(salva.valorAtual)) return salva.valorAtual;

  const valorDistribuido = Number(salva.valorDistribuido);
  const bonusNatural = Number(salva.bonusNatural) || 0;

  return Number.isFinite(valorDistribuido)
    ? valorDistribuido + bonusNatural
    : 4;
}

function calcularRecursoPadraoCardPersonagemFicha(ficha,tipo) {
  const atributos = ficha?.atributos || {};

  const fisico = Number.isInteger(atributos.fisico) ? atributos.fisico : 1;
  const presenca = Number.isInteger(atributos.presenca) ? atributos.presenca : 2;

  const progressao = ficha?.progressaoNiveis || {};

  if (tipo === "pv") {
    const fortitude = obterValorPericiaCardPersonagemFicha(ficha,"Fortitude");
    const atletismo = obterValorPericiaCardPersonagemFicha(ficha,"Atletismo");
    const bonusPv = Math.max(0,Number(progressao.bonusPv) || 0);
    const maximo = Math.floor(15 + fisico + fortitude / 3 + atletismo / 4) + bonusPv;

    return {atual:maximo,maximo};
  }

  const vontade = obterValorPericiaCardPersonagemFicha(ficha,"Vontade");
  const bonusPd = Math.max(0,Number(progressao.bonusPd) || 0);
  const maximo = Math.floor(20 + presenca + vontade / 2) + bonusPd;

  return {atual:maximo,maximo};
}

function obterDadosRecursoCardFicha(ficha,tipo) {
  const recurso = ficha?.[tipo];

  const dados = recursoCardSalvoValidoFicha(recurso)
    ? {
        atual:recurso.atual,
        maximo:recurso.maximo
      }
    : calcularRecursoPadraoCardPersonagemFicha(ficha,tipo);

  const porcentagem = dados.maximo > 0
    ? Math.max(0,Math.min(100,(dados.atual / dados.maximo) * 100))
    : 0;

  return {
    atual:dados.atual,
    maximo:dados.maximo,
    porcentagem
  };
}
function criarBarraPersonagemCampanhaFicha(rotulo,ficha,tipo,classe) {
  const dados = obterDadosRecursoCardFicha(ficha,tipo);
  const area = document.createElement("div");
  area.className = "recurso-card-personagem-ficha";

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-recurso-card-personagem-ficha";

  const nome = document.createElement("strong");
  nome.textContent = rotulo;

  const valor = document.createElement("span");
  valor.textContent = `${dados.atual} / ${dados.maximo}`;

  const barra = document.createElement("div");
  barra.className = `barra-card-personagem-ficha ${classe}`;

  const preenchimento = document.createElement("div");
  preenchimento.style.width = `${dados.porcentagem}%`;

  cabecalho.append(nome,valor);
  barra.appendChild(preenchimento);
  area.append(cabecalho,barra);

  return area;
}
function criarCardPersonagemCampanhaFicha(ficha) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card-personagem-campanha-ficha";

  const foto = document.createElement("div");
  foto.className = "foto-card-personagem-campanha-ficha";

  if (ficha.foto) {
    const imagem = document.createElement("img");
    imagem.src = ficha.foto;
    imagem.alt = `Foto de ${ficha.nome || "personagem"}`;
    foto.appendChild(imagem);
  } else {
    const semFoto = document.createElement("span");
    semFoto.textContent = "SEM FOTO";
    foto.appendChild(semFoto);
  }

  const informacoes = document.createElement("div");
  informacoes.className = "informacoes-card-personagem-campanha-ficha";

  const nome = document.createElement("strong");
  nome.className = "nome-card-personagem-campanha-ficha";
  nome.textContent = ficha.nome || "SEM NOME";

  const recursos = document.createElement("div");
  recursos.className = "recursos-card-personagem-campanha-ficha";
  recursos.append(
    criarBarraPersonagemCampanhaFicha("PV",ficha,"pv","pv-card-personagem-ficha"),
    criarBarraPersonagemCampanhaFicha("PD",ficha,"pd","pd-card-personagem-ficha")
  );

  informacoes.append(nome,recursos);
  card.append(foto,informacoes);

  card.addEventListener("click",async () => {
    const parametros = new URLSearchParams({ficha:ficha.id,campanha:idCampanhaFicha});
    await filaSalvamentoPontos;
    window.location.href = `index-ficha.html?${parametros.toString()}`;
  });

  return card;
}
function renderizarPersonagensCampanhaFicha() {
  const jogadores = ordemPersonagensCampanhaFicha.filter(id => id !== idFicha)
    .map(id => dadosPersonagensCampanhaFicha.get(id)).filter(Boolean);

  painelGruposCampanhaFicha?.atualizarJogadores(jogadores);
}
function iniciarEscutaPersonagensCampanhaFicha() {
  cancelarEscutasPersonagensCampanhaFicha();

  if (!idCampanhaFicha || !auth.currentUser) {
    if (areaPersonagensCampanhaFicha) areaPersonagensCampanhaFicha.hidden = true;
    return;
  }

  const campanhaEscuta = idCampanhaFicha;

  cancelarEscutaVinculosPersonagensFicha = db.collection("campanhas")
    .doc(campanhaEscuta)
    .collection("fichasJogadores")
    .orderBy("adicionadoEm","asc")
    .onSnapshot(resultado => {
      const versao = ++versaoEscutaPersonagensCampanhaFicha;

      cancelamentosDadosPersonagensFicha.forEach(cancelar => cancelar());
      cancelamentosDadosPersonagensFicha = [];
      ordemPersonagensCampanhaFicha = resultado.docs.map(documento => documento.id);
      dadosPersonagensCampanhaFicha.clear();
      renderizarPersonagensCampanhaFicha();
      renderizarHistoricosCampanhaFicha();

      resultado.docs.forEach(async documentoVinculo => {
        const dadosVinculo = documentoVinculo.data();
        const fichaId = dadosVinculo.fichaId || documentoVinculo.id;
        const acessoLiberado = await garantirAcessoPersonagemCampanhaFicha(fichaId);

        if (!acessoLiberado || versao !== versaoEscutaPersonagensCampanhaFicha) return;

        const cancelar = db.collection("fichas").doc(fichaId).onSnapshot(documentoFicha => {
          if (versao !== versaoEscutaPersonagensCampanhaFicha) return;

          if (!documentoFicha.exists) {
            dadosPersonagensCampanhaFicha.delete(fichaId);
            renderizarPersonagensCampanhaFicha();
            renderizarHistoricosCampanhaFicha();
            return;
          }

          dadosPersonagensCampanhaFicha.set(fichaId,{
            id: documentoFicha.id,
            ...documentoFicha.data()
          });

          renderizarPersonagensCampanhaFicha();
          renderizarHistoricosCampanhaFicha();
          aplicarPermissaoEdicaoFicha();
        },erro => {
          console.error(`Erro ao acompanhar personagem ${fichaId}:`,erro);
        });

        cancelamentosDadosPersonagensFicha.push(cancelar);
      });
    },erro => {
      console.error("Erro ao acompanhar personagens da campanha na ficha:",erro);
    });
}

/* Histórico geral da campanha */

function cancelarEscutasHistoricoCampanhaFicha() {
  if (cancelarEscutaHistoricoJogadoresCampanhaFicha) cancelarEscutaHistoricoJogadoresCampanhaFicha();
  if (cancelarEscutaHistoricoMestreCampanhaFicha) cancelarEscutaHistoricoMestreCampanhaFicha();

  cancelarEscutaHistoricoJogadoresCampanhaFicha = null;
  cancelarEscutaHistoricoMestreCampanhaFicha = null;
}
function obterFichaHistoricoCampanhaFicha(fichaIdHistorico) {
  const fichaCampanha = dadosPersonagensCampanhaFicha.get(fichaIdHistorico);

  if (fichaCampanha) return fichaCampanha;

  if (fichaIdHistorico === idFicha && dadosFichaAtual) {
    return {
      id:idFicha,
      ...dadosFichaAtual
    };
  }

  return null;
}
function criarItemHistoricoCampanhaFicha(rolagem) {
  const ficha = obterFichaHistoricoCampanhaFicha(rolagem.fichaId);

  const item = document.createElement("article");
  item.className = "item-historico-campanha-ficha";

  const foto = document.createElement("div");
  foto.className = "foto-historico-campanha-ficha";

  if (ficha?.foto) {
    const imagem = document.createElement("img");
    imagem.src = ficha.foto;
    imagem.alt = `Foto de ${ficha.nome || "personagem"}`;
    foto.appendChild(imagem);
  } else {
    const semFoto = document.createElement("span");
    semFoto.textContent = "?";
    foto.appendChild(semFoto);
  }

  const conteudo = document.createElement("div");
  conteudo.className = "conteudo-historico-campanha-ficha";

  const personagem = document.createElement("strong");
  personagem.className = "nome-personagem-historico-campanha-ficha";
  personagem.textContent = ficha?.nome || "Personagem";

  const teste = document.createElement("strong");
  teste.className = "teste-historico-campanha-ficha";
  teste.textContent = rolagem.nomeTeste || "Rolagem";

  const detalhes = document.createElement("span");
  detalhes.className = "detalhes-historico-campanha-ficha";

  if (rolagem.tipo === "pericia") {
    detalhes.textContent = `${rolagem.quantidadeDados}d20 • Valor ${rolagem.valor}`;
  } else {
    detalhes.textContent = (rolagem.dados || [])
      .map(dado => `${dado.quantidade}d${dado.lados}`)
      .join(" + ");
  }

  const numeros = document.createElement("div");
  numeros.className = "numeros-historico-campanha-ficha";

  if (rolagem.tipo === "pericia") {
    (rolagem.resultados || []).forEach(valorDado => {
      const numero = document.createElement("span");

      numero.className = `numero-historico resultado-${categoriaIndividualPericiaFicha(valorDado,rolagem.valor)}`;
      numero.textContent = valorDado;

      numeros.appendChild(numero);
    });
  } else {
    (rolagem.resultados || []).forEach(resultado => {
      const numero = document.createElement("span");

      numero.className = "numero-historico";
      numero.textContent = resultado.valor;

      numeros.appendChild(numero);
    });
  }

  const final = document.createElement("strong");
  final.className = "final-historico-campanha-ficha";

  if (rolagem.tipo === "pericia") {
    final.classList.add(`resultado-${rolagem.resultadoCategoria}`);
    final.textContent = nomeCategoriaRolagemFicha(rolagem.resultadoCategoria);
  } else {
    final.classList.add("resultado-soma");
    final.textContent = `Soma: ${rolagem.soma ?? 0}`;
  }

  conteudo.append(personagem,teste,detalhes,numeros,final);
  item.append(foto,conteudo);

  return item;
}
function renderizarListaHistoricoCampanhaFicha(rolagens,destino,textoVazio) {
  if (!destino) return;

  destino.replaceChildren();

  if (rolagens.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "historico-campanha-vazio";
    vazio.textContent = textoVazio;
    destino.appendChild(vazio);
    return;
  }

  const fragmento = document.createDocumentFragment();

  rolagens.forEach(rolagem => {
    fragmento.appendChild(criarItemHistoricoCampanhaFicha(rolagem));
  });

  destino.appendChild(fragmento);
}
function renderizarHistoricosCampanhaFicha() {
  renderizarListaHistoricoCampanhaFicha(
    rolagensJogadoresCampanhaFicha,
    listaHistoricoJogadoresCampanhaFicha,
    "Nenhuma rolagem dos jogadores."
  );

  if (papelCampanhaFichaAtual === "mestre") {
    renderizarListaHistoricoCampanhaFicha(
      rolagensMestreCampanhaFicha,
      listaHistoricoMestreCampanhaFicha,
      "Nenhuma rolagem do Mestre."
    );
  }
}
function iniciarEscutasHistoricoCampanhaFicha() {
  cancelarEscutasHistoricoCampanhaFicha();

  if (!idCampanhaFicha || !auth.currentUser || !painelHistoricoCampanhaFicha) {
    if (painelHistoricoCampanhaFicha) painelHistoricoCampanhaFicha.hidden = true;
    return;
  }

  const mestre = papelCampanhaFichaAtual === "mestre";

  painelHistoricoCampanhaFicha.hidden = false;
  painelHistoricoCampanhaFicha.classList.toggle("historico-campanha-com-mestre",mestre);

  if (secaoHistoricoMestreCampanhaFicha) {
    secaoHistoricoMestreCampanhaFicha.hidden = !mestre;
  }

  cancelarEscutaHistoricoJogadoresCampanhaFicha = db.collection("campanhas")
    .doc(idCampanhaFicha)
    .collection("historicoJogadores")
    .orderBy("criadoEm","desc")
    .limit(30)
    .onSnapshot(resultado => {
      rolagensJogadoresCampanhaFicha = resultado.docs.map(documento => ({
        id:documento.id,
        ...documento.data()
      }));

      renderizarHistoricosCampanhaFicha();
    },erro => {
      console.error("Erro ao acompanhar Histórico dos Jogadores:",erro);
    });

  if (!mestre) {
    rolagensMestreCampanhaFicha = [];
    return;
  }

  cancelarEscutaHistoricoMestreCampanhaFicha = db.collection("campanhas")
    .doc(idCampanhaFicha)
    .collection("historicoMestre")
    .orderBy("criadoEm","desc")
    .limit(30)
    .onSnapshot(resultado => {
      rolagensMestreCampanhaFicha = resultado.docs.map(documento => ({
        id:documento.id,
        ...documento.data()
      }));

      renderizarHistoricosCampanhaFicha();
    },erro => {
      console.error("Erro ao acompanhar Histórico do Mestre:",erro);
    });
}

/* Cabeçalho da ficha */

function mostrarFotoFicha(foto) {
  const possuiFoto = typeof foto === "string" && foto.startsWith("data:image/");

  imagemFotoFicha.hidden = !possuiFoto;
  semFotoFicha.hidden = possuiFoto;
  botaoRemoverFotoFicha.hidden = !possuiFoto || !podeEditarFichaAtual;

  if (possuiFoto) {
    imagemFotoFicha.src = foto;
  } else {
    imagemFotoFicha.removeAttribute("src");
  }
}
function preencherCabecalhoFicha(ficha) {
  dadosFichaAtual = ficha;

  nomeFichaSalvo = ficha.nome || "Nome do Personagem";
  campoNomeFicha.value = nomeFichaSalvo;
  document.title = `${nomeFichaSalvo}: A Realidade RPG`;

  mostrarFotoFicha(ficha.foto || "");
}
campoNomeFicha.addEventListener("change", async () => {
  if (!podeEditarFichaAtual) return;

  const novoNome = campoNomeFicha.value.trim();

  if (!novoNome) {
    campoNomeFicha.value = nomeFichaSalvo || "Nome do Personagem";
    return;
  }

  if (previewLocal) {
    nomeFichaSalvo = novoNome;
    document.title = `${novoNome}: A Realidade RPG`;
    return;
  }

  if (!auth.currentUser || !idFicha || novoNome === nomeFichaSalvo) return;

  try {
    await db.collection("fichas").doc(idFicha).update({
      nome: novoNome,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    nomeFichaSalvo = novoNome;
    if (dadosFichaAtual) {
      dadosFichaAtual.nome = novoNome;
    }
    document.title = `${novoNome}: A Realidade RPG`;

  } catch (erro) {
    console.error("Erro ao alterar nome da ficha:", erro);
    campoNomeFicha.value = nomeFichaSalvo;
  }
});

function carregarImagemArquivo(arquivo) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const imagem = new Image();

    imagem.onload = () => {
      URL.revokeObjectURL(url);
      resolve(imagem);
    };

    imagem.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir a imagem."));
    };

    imagem.src = url;
  });
}

async function prepararFotoFicha(arquivo) {
  const imagem = await carregarImagemArquivo(arquivo);

  let largura = imagem.width;
  let altura = imagem.height;

  const tamanhoMaximo = 500;

  if (largura > tamanhoMaximo || altura > tamanhoMaximo) {
    const escala = Math.min(tamanhoMaximo / largura, tamanhoMaximo / altura);

    largura = Math.round(largura * escala);
    altura = Math.round(altura * escala);
  }

  const canvas = document.createElement("canvas");

  canvas.width = largura;
  canvas.height = altura;

  canvas.getContext("2d").drawImage(imagem, 0, 0, largura, altura);

  let qualidade = 0.82;
  let foto = canvas.toDataURL("image/jpeg", qualidade);

  while (foto.length > 600000 && qualidade > 0.45) {
    qualidade -= 0.07;
    foto = canvas.toDataURL("image/jpeg", qualidade);
  }

  if (foto.length > 650000) {
    throw new Error("A imagem continua grande demais.");
  }

  return foto;
}

campoFotoFicha.addEventListener("change", async () => {
  if (!podeEditarFichaAtual) return;

  const arquivo = campoFotoFicha.files?.[0];

  if (!arquivo) return;

  try {
    const foto = await prepararFotoFicha(arquivo);

    mostrarFotoFicha(foto);

    if (previewLocal) return;

    if (!auth.currentUser || !idFicha) return;

    await db.collection("fichas").doc(idFicha).update({
      foto: foto,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    if (dadosFichaAtual) {
      dadosFichaAtual.foto = foto;
    }

  } catch (erro) {
    console.error("Erro ao alterar foto da ficha:", erro);

    mostrarFotoFicha(dadosFichaAtual?.foto || "");
  } finally {
    campoFotoFicha.value = "";
  }
});

botaoRemoverFotoFicha.addEventListener("click", async evento => {
  evento.preventDefault();
  evento.stopPropagation();

  if (!podeEditarFichaAtual) return;

  if (previewLocal) {
    mostrarFotoFicha("");

    if (dadosFichaAtual) {
      dadosFichaAtual.foto = "";
    }

    return;
  }

  if (!auth.currentUser || !idFicha) return;

  const fotoAnterior = dadosFichaAtual?.foto || "";

  botaoRemoverFotoFicha.disabled = true;

  try {
    await db.collection("fichas").doc(idFicha).update({
      foto: "",
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    if (dadosFichaAtual) {
      dadosFichaAtual.foto = "";
    }

    mostrarFotoFicha("");

  } catch (erro) {
    console.error("Erro ao remover foto da ficha:", erro);
    mostrarFotoFicha(fotoAnterior);

  } finally {
    botaoRemoverFotoFicha.disabled = false;
  }
});

async function carregarFichaAutenticada(usuario) {
  if (!usuario || !idFicha) {
    redirecionarSemAcessoFicha();
    return;
  }

  podeAlterarNiveisFicha = await verificarPermissaoNiveisFicha(usuario);

  let contextoCampanha = null;

  if (idCampanhaFicha) {
    contextoCampanha = await prepararContextoCampanhaFicha(usuario);

    if (!contextoCampanha) {
      redirecionarSemAcessoFicha();
      return;
    }

    papelCampanhaFichaAtual = contextoCampanha.papel;
    tipoFichaCampanhaAtual = contextoCampanha.tipo;
  }

  let documento;

  /* Ler a ficha no Firestore */

  try {
    documento = await db.collection("fichas").doc(idFicha).get();

  } catch (erro) {
    console.error("Erro ao ler a ficha no Firestore:",erro);

    if (
      erro?.code === "permission-denied" ||
      erro?.code === "not-found"
    ) {
      redirecionarSemAcessoFicha();
    }

    return;
  }

  if (!documento.exists) {
    redirecionarSemAcessoFicha();
    return;
  }

  const ficha = documento.data();
  const donoDaFicha = ficha.donoUid === usuario.uid;

  if (!idCampanhaFicha && !donoDaFicha && !podeAlterarNiveisFicha) {
    redirecionarSemAcessoFicha();
    return;
  }

  podeEditarFichaAtual = donoDaFicha || papelCampanhaFichaAtual === "mestre" || podeAlterarNiveisFicha;

  if (ficha.estado !== "pronta") {
    if (donoDaFicha) {
      window.location.replace(`index-criacao-de-ficha.html?ficha=${encodeURIComponent(idFicha)}`);
    } else {
      redirecionarSemAcessoFicha();
    }
    return;
  }

  /* Montar a interface */

  try {
    preencherCabecalhoFicha(ficha);

    await preencherInformacoesFicha(ficha);
    await preencherPontosFicha(ficha);
    await preencherHabilidadesFicha(ficha);
    await preencherInventarioFicha(ficha);
    
    aplicarPermissaoEdicaoFicha();
    aplicarPermissaoNiveisFicha();
    iniciarEscutasRolagensFicha();
    iniciarEscutaRecursosFicha();

    if (idCampanhaFicha) {
      painelGruposCampanhaFicha?.destruir();
      painelGruposCampanhaFicha = criarPainelGruposCampanha({
        campanhaId:idCampanhaFicha,
        area:areaPersonagensCampanhaFicha,
        lista:listaPersonagensCampanhaFicha,
        mestre:papelCampanhaFichaAtual === "mestre",
        excluirTipo:tipoFichaCampanhaAtual === "npc" ? "npc" : "jogador",
        excluirId:idFicha,
        aguardarSalvamento:() => aguardarSalvamentosPendentesFicha()
      });
      iniciarEscutaPersonagensCampanhaFicha();
      iniciarEscutasHistoricoCampanhaFicha();

      window.iniciarMusicaCampanha?.({
        campanhaId: idCampanhaFicha,
        papel: papelCampanhaFichaAtual
      });
    }

  } catch (erro) {
    console.error("Erro ao montar a interface da ficha:",erro);
  }
}

/* Navegação das abas da ficha */

const botoesAbasFicha = [...document.querySelectorAll(".aba-ficha")];
const conteudosAbasFicha = [...document.querySelectorAll(".conteudo-aba-ficha")];
const indicadorMenuFicha = document.getElementById("indicador-menu-ficha");

function posicionarIndicadorFicha(botao, animar = true) {
  if (!botao || !indicadorMenuFicha) return;

  if (!animar) {
    indicadorMenuFicha.style.transition = "none";
  }

  indicadorMenuFicha.style.left = `${botao.offsetLeft}px`;
  indicadorMenuFicha.style.width = `${botao.offsetWidth}px`;

  if (!animar) {
    requestAnimationFrame(() => {
      indicadorMenuFicha.style.transition = "";
    });
  }
}

function abrirAbaFicha(nomeAba) {
  const botaoAtivo = botoesAbasFicha.find(botao => botao.dataset.aba === nomeAba);
  if (!botaoAtivo) return;

  botoesAbasFicha.forEach(botao => {
    const ativa = botao === botaoAtivo;
    botao.classList.toggle("ativa", ativa);
    botao.setAttribute("aria-selected", String(ativa));
  });

  conteudosAbasFicha.forEach(conteudo => {
    conteudo.classList.toggle("ativo", conteudo.id === `aba-${nomeAba}`);
  });

  posicionarIndicadorFicha(botaoAtivo);
}

botoesAbasFicha.forEach(botao => {
  botao.addEventListener("click", () => {
    abrirAbaFicha(botao.dataset.aba);
  });
});

window.addEventListener("resize", () => {
  posicionarIndicadorFicha(document.querySelector(".aba-ficha.ativa"), false);
});

requestAnimationFrame(() => {
  posicionarIndicadorFicha(document.querySelector(".aba-ficha.ativa"), false);
});

/* Ocupações da ficha */

function normalizarOcupacaoFicha(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function criarIdOcupacaoFicha(nome) {
  return normalizarOcupacaoFicha(nome)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
function limparNomePericiaOcupacaoFicha(pericia) {
  return pericia.trim().replace(/\.$/,"").replace(/^Área\s*-\s*/i,"Área - ");
}

function textoOcupacaoFichaComQuebras(elemento) {
  const copia = elemento.cloneNode(true);

  copia.querySelectorAll("br").forEach(br => {
    br.replaceWith("\n");
  });

  return copia.textContent
    .replace(/\u00a0/g," ")
    .replace(/[ \t]+/g," ")
    .replace(/\s*\n\s*/g,"\n")
    .trim();
}

function extrairOcupacaoFichaDoSistema(item) {
  const nome = item.querySelector("b")?.textContent.trim().replace(/:$/,"");
  if (!nome) return null;

  const texto = textoOcupacaoFichaComQuebras(item);

  const blocoPericias = texto.match(
    /Perícias\s*:\s*([\s\S]*?)\n\s*(\d+(?:[.,]\d+)?)\s*PC/i
  );

  if (!blocoPericias) return null;

  const textoPericias = blocoPericias[1].trim();

  const linhaAreas = textoPericias.match(
    /Áreas?\s*-\s*([^;\n]+)/i
  );

  const linhaGerais = textoPericias.match(
    /Ger(?:al|ais)\s*[-:]\s*([^;\n.]+)/i
  );

  let pericias = [];
  let areasObrigatorias = [];

  if (linhaAreas && linhaGerais) {
    areasObrigatorias = linhaAreas[1]
      .split(",")
      .map(pericia => "Área - " + pericia.trim());

    const gerais = linhaGerais[1]
      .split(",")
      .map(limparNomePericiaOcupacaoFicha);

    pericias = [...areasObrigatorias,...gerais];
  } else {
    pericias = textoPericias
      .replace(/\n/g," ")
      .split(",")
      .map(limparNomePericiaOcupacaoFicha)
      .filter(Boolean);
  }

  return {
    id: criarIdOcupacaoFicha(nome),
    nome,
    pericias,
    areasObrigatorias
  };
}
function renderizarOpcoesOcupacoesFicha() {
  campoOcupacao1Ficha.replaceChildren();
  campoOcupacao2Ficha.replaceChildren();

  const opcaoInicial = document.createElement("option");
  opcaoInicial.value = "";
  opcaoInicial.textContent = "Selecione uma Ocupação";
  opcaoInicial.disabled = true;

  campoOcupacao1Ficha.appendChild(opcaoInicial);

  const opcaoNenhuma = document.createElement("option");
  opcaoNenhuma.value = "";
  opcaoNenhuma.textContent = "Nenhuma";

  campoOcupacao2Ficha.appendChild(opcaoNenhuma);

  ocupacoesFichaDisponiveis.forEach(ocupacao => {
    const opcao1 = document.createElement("option");
    opcao1.value = ocupacao.id;
    opcao1.textContent = ocupacao.nome;

    const opcao2 = opcao1.cloneNode(true);

    campoOcupacao1Ficha.appendChild(opcao1);
    campoOcupacao2Ficha.appendChild(opcao2);
  });
}

async function carregarOcupacoesFichaDoSistema() {
  try {
    const resposta = await fetch("index-sistema.html");

    if (!resposta.ok) {
      throw new Error("Não foi possível abrir index-sistema.html.");
    }

    const html = await resposta.text();
    const documento = new DOMParser().parseFromString(html, "text/html");

    const itens = [
      ...documento.querySelectorAll("#lista-ocupacoes-personagem > li")
    ];

    ocupacoesFichaDisponiveis = itens
      .map(extrairOcupacaoFichaDoSistema)
      .filter(Boolean);

    renderizarOpcoesOcupacoesFicha();

    return true;

  } catch (erro) {
    console.error("Erro ao carregar Ocupações da ficha:", erro);

    campoOcupacao1Ficha.innerHTML =
      `<option value="">Não foi possível carregar</option>`;

    campoOcupacao2Ficha.innerHTML =
      `<option value="">Não foi possível carregar</option>`;

    return false;
  }
}

const promessaOcupacoesFicha = carregarOcupacoesFichaDoSistema();

/* Preencher a aba Informações */

async function preencherInformacoesFicha(ficha) {
  await promessaOcupacoesFicha;

  const ocupacoes =
    Array.isArray(ficha.ocupacoes)
      ? ficha.ocupacoes.slice(0, 2)
      : [];

  campoOcupacao1Ficha.value =
    ocupacoes[0] || "";

  campoOcupacao2Ficha.value =
    ocupacoes[1] || "";

  campoPerfilFicha.value =
    ficha.perfil || "";

  campoIdadeFicha.value =
    ficha.idade ?? "";

  campoAparenciaFicha.value =
    ficha.aparencia || "";

  campoPassadoFicha.value =
    ficha.passado || "";

  campoAnotacoesFicha.value =
    ficha.anotacoes || "";
}

/* Salvamento da aba Informações */

let filaSalvamentoInformacoes = Promise.resolve();
let versaoSalvamentoInformacoes = 0;

function obterDadosInformacoesFicha() {
  const ocupacao1 = campoOcupacao1Ficha.value;
  let ocupacao2 = campoOcupacao2Ficha.value;

  if (!ocupacao1) {
    return {
      valido: false,
      mensagem: "A primeira Ocupação não pode ficar vazia."
    };
  }

  if (ocupacao2 === ocupacao1) {
    ocupacao2 = "";
    campoOcupacao2Ficha.value = "";
  }

  const idade = Number(campoIdadeFicha.value);

  if (!Number.isInteger(idade) || idade < 0) {
    return {
      valido: false,
      mensagem: "A idade precisa ser um número inteiro igual ou maior que 0."
    };
  }

  return {
    valido: true,
    dados: {
      perfil: campoPerfilFicha.value,
      ocupacoes: ocupacao2
        ? [ocupacao1, ocupacao2]
        : [ocupacao1],
      idade: idade,
      aparencia: campoAparenciaFicha.value,
      passado: campoPassadoFicha.value,
      anotacoes: campoAnotacoesFicha.value
    }
  };
}

function atualizarDadosLocaisInformacoes(dados) {
  if (!dadosFichaAtual) return;

  dadosFichaAtual.perfil = dados.perfil;
  dadosFichaAtual.ocupacoes = [...dados.ocupacoes];
  dadosFichaAtual.idade = dados.idade;
  dadosFichaAtual.aparencia = dados.aparencia;
  dadosFichaAtual.passado = dados.passado;
  dadosFichaAtual.anotacoes = dados.anotacoes;
}

function salvarInformacoesFicha() {
  if (!podeEditarFichaAtual) return;

  const resultado = obterDadosInformacoesFicha();

  if (!resultado.valido) {
    console.warn(resultado.mensagem);

    if (dadosFichaAtual) {
      preencherInformacoesFicha(dadosFichaAtual);
    }

    return;
  }

  const dados = resultado.dados;
  const versao = ++versaoSalvamentoInformacoes;

  if (previewLocal) {
    atualizarDadosLocaisInformacoes(dados);
    return;
  }

  if (!auth.currentUser || !idFicha || !dadosFichaAtual) return;

  const uidUsuario = auth.currentUser.uid;

  filaSalvamentoInformacoes = filaSalvamentoInformacoes
    .catch(() => {})
    .then(async () => {
      try {
        if (auth.currentUser?.uid !== uidUsuario) return;

        await db.collection("fichas").doc(idFicha).update({
          perfil: dados.perfil,
          ocupacoes: [...dados.ocupacoes],
          idade: dados.idade,
          aparencia: dados.aparencia,
          passado: dados.passado,
          anotacoes: dados.anotacoes,
          atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        atualizarDadosLocaisInformacoes(dados);

      } catch (erro) {
        console.error("Erro ao salvar Informações da ficha:", erro);

        if (
          versao === versaoSalvamentoInformacoes &&
          dadosFichaAtual
        ) {
          await preencherInformacoesFicha(dadosFichaAtual);
        }
      }
    });
}

/* Alterações dos campos de Informações */

campoOcupacao1Ficha.addEventListener("change", () => {
  if (
    campoOcupacao2Ficha.value &&
    campoOcupacao2Ficha.value === campoOcupacao1Ficha.value
  ) {
    campoOcupacao2Ficha.value = "";
  }

  salvarInformacoesFicha();
});

campoOcupacao2Ficha.addEventListener("change", () => {
  if (
    campoOcupacao2Ficha.value &&
    campoOcupacao2Ficha.value === campoOcupacao1Ficha.value
  ) {
    campoOcupacao2Ficha.value = "";
  }

  salvarInformacoesFicha();
});

campoPerfilFicha.addEventListener("change", salvarInformacoesFicha);
campoIdadeFicha.addEventListener("change", salvarInformacoesFicha);
campoAparenciaFicha.addEventListener("change", salvarInformacoesFicha);
campoPassadoFicha.addEventListener("change", salvarInformacoesFicha);
campoAnotacoesFicha.addEventListener("change", salvarInformacoesFicha);

/* Dados para o Live Preview */

if (previewLocal) {
  const fichaPreview = {
    nome: "Nome do Personagem",
    foto: "",
    perfil: "proativo",
    ocupacoes: [],
    idade: 24,
    aparencia: "Descrição da aparência do personagem.",
    passado: "História e passado do personagem.",
    anotacoes: ""
  };

  preencherCabecalhoFicha(fichaPreview);
  preencherInformacoesFicha(fichaPreview);
}

/* Habilidades */

const botoesAreasHabilidades = [...document.querySelectorAll(".botao-area-habilidade")];
const paineisAreasHabilidades = [...document.querySelectorAll("[data-painel-habilidade]")];

const campoPerfilHabilidadesFicha = document.getElementById("perfil-habilidades-ficha");
const campoOcupacaoHabilidadesFicha = document.getElementById("ocupacao-habilidades-ficha");
const campoOcupacao2HabilidadesFicha = document.getElementById("ocupacao-2-habilidades-ficha");
const campoNivelPerfilHabilidadesFicha = document.getElementById("nivel-perfil-habilidades-ficha");
const campoNivelOcupacaoHabilidadesFicha = document.getElementById("nivel-ocupacao-habilidades-ficha");

const listaHabilidadesPerfil = document.getElementById("lista-habilidades-perfil-ficha");
const listaHabilidadesPessoais = document.getElementById("lista-habilidades-pessoais-ficha");
const listaHabilidadesOcupacao = document.getElementById("lista-habilidades-ocupacao-ficha");
const botaoAdicionarHabilidadePessoal = document.getElementById("adicionar-habilidade-pessoal-ficha");

const botaoAdicionarHabilidadePerfil =
  document.getElementById(
    "adicionar-habilidade-perfil-ficha"
  );

const botaoAdicionarHabilidadeOcupacao =
  document.getElementById(
    "adicionar-habilidade-ocupacao-ficha"
  );

const fundoCatalogoHabilidades =
  document.getElementById(
    "fundo-catalogo-habilidades"
  );

const catalogoHabilidadesFicha =
  document.getElementById(
    "catalogo-habilidades-ficha"
  );

const fecharCatalogoHabilidades =
  document.getElementById(
    "fechar-catalogo-habilidades"
  );

const pesquisaCatalogoHabilidades =
  document.getElementById(
    "pesquisa-catalogo-habilidades"
  );

const menuPerfisCatalogoHabilidades =
  document.getElementById(
    "menu-perfis-catalogo-habilidades"
  );

const menuOcupacoesCatalogoHabilidades =
  document.getElementById(
    "menu-ocupacoes-catalogo-habilidades"
  );

const ocupacaoCatalogoHabilidades =
  document.getElementById(
    "ocupacao-catalogo-habilidades"
  );

const listaCatalogoHabilidades =
  document.getElementById(
    "lista-catalogo-habilidades"
  );

const botoesPerfisCatalogoHabilidades = [
  ...document.querySelectorAll(
    ".botao-perfil-catalogo-habilidades"
  )
];

let catalogoHabilidadesSistema = {
  perfis: {},
  ocupacoes: {}
};

let catalogoCompletoHabilidadesSistema = {
  perfis: {},
  ocupacoes: {}
};

let tipoCatalogoHabilidadesAberto = null;
let perfilCatalogoHabilidadesAtivo = "adaptativo";

let estadoHabilidadesFicha = {
  inicializadas: false,
  perfil: [],
  pessoais: [],
  ocupacao: [],
  escolhaOcupacaoPendente: false
};
let evolucaoPessoalEmEdicao = null;

function copiarVersaoHabilidadePessoal(h = {}) {
  return {
    catalogoId:textoHabilidadeSeguro(h.catalogoId),
    nivel:Number.isInteger(Number(h.nivel)) ? Number(h.nivel) : null,
    linhaEvolucao:textoHabilidadeSeguro(h.linhaEvolucao),
    categoria:Number.isInteger(Number(h.categoria)) ? Number(h.categoria) : 1,
    nome:textoHabilidadeSeguro(h.nome),
    custo:textoHabilidadeSeguro(h.custo),
    acao:textoHabilidadeSeguro(h.acao),
    alvo:textoHabilidadeSeguro(h.alvo),
    alcance:textoHabilidadeSeguro(h.alcance),
    resistencia:textoHabilidadeSeguro(h.resistencia),
    descricao:textoHabilidadeSeguro(h.descricao),
    origem:textoHabilidadeSeguro(h.origem)
  };
}
function normalizarEvolucaoPessoal(dados) {
  if (!dados || typeof dados !== "object") return null;

  const nivel = Number(dados.nivel);
  const beneficioId = textoHabilidadeSeguro(dados.beneficioId);

  if (dados.tipo !== "ncp" || !Number.isInteger(nivel) || nivel < 0 || !beneficioId) return null;

  return {
    tipo:"ncp",
    nivel,
    beneficioId,
    anterior:copiarVersaoHabilidadePessoal(dados.anterior),
    nova:copiarVersaoHabilidadePessoal(dados.nova)
  };
}
function versoesHabilidadePessoalIguais(a,b) {
  const campos = ["categoria","nome","custo","acao","alvo","alcance","resistencia","descricao","origem"];
  return campos.every(campo => String(a?.[campo] ?? "") === String(b?.[campo] ?? ""));
}

function sincronizarEvolucoesPessoaisComNcp(ncp) {
  let alteradas = 0;

  estadoHabilidadesFicha.pessoais.forEach(habilidade => {
    const evolucoes = (habilidade.evolucoes || [])
      .filter(evolucao => evolucao?.tipo === "ncp")
      .sort((a,b) => a.nivel - b.nivel);

    if (!evolucoes.length) return;

    const aplicaveis = evolucoes.filter(evolucao => evolucao.nivel <= ncp);

    const versaoCorreta = aplicaveis.length
      ? aplicaveis[aplicaveis.length - 1].nova
      : evolucoes[0].anterior;

    if (!versaoCorreta || versoesHabilidadePessoalIguais(habilidade,versaoCorreta)) return;

    Object.assign(habilidade,copiarVersaoHabilidadePessoal(versaoCorreta));
    alteradas++;
  });

  return alteradas;
}
let filaSalvamentoHabilidades = Promise.resolve();
let timerSalvamentoHabilidades = null;
let sequenciaHabilidadePessoal = 0;

/* Menu responsivo */

function abrirAreaHabilidadesFicha(area) {
  botoesAreasHabilidades.forEach(botao => {
    botao.classList.toggle(
      "ativa",
      botao.dataset.areaHabilidade === area
    );
  });

  paineisAreasHabilidades.forEach(painel => {
    painel.classList.toggle(
      "area-habilidade-ativa",
      painel.dataset.painelHabilidade === area
    );
  });
}

botoesAreasHabilidades.forEach(botao => {
  botao.addEventListener("click", () => {
    abrirAreaHabilidadesFicha(
      botao.dataset.areaHabilidade
    );
  });
});


/* Utilidades */

function normalizarTextoHabilidade(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function criarIdHabilidadeFicha(
  tipo,
  categoria,
  origem = ""
) {
  const origemNormalizada =
    normalizarTextoHabilidade(origem)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  return [
    tipo,
    `categoria-${categoria}`,
    origemNormalizada || "geral"
  ].join("-");
}

function criarIdHabilidadePessoalFicha() {
  sequenciaHabilidadePessoal += 1;

  return (
    `pessoal-${Date.now()}-` +
    `${sequenciaHabilidadePessoal}`
  );
}

function nomeOcupacaoHabilidadeFicha(
  ocupacaoId
) {
  const ocupacao =
    ocupacoesFichaDisponiveis.find(
      item =>
        item.id === ocupacaoId
    );

  return (
    ocupacao?.nome ||
    ocupacaoId ||
    ""
  );
}
function textoHabilidadeSeguro(valor) {
  return typeof valor === "string"
    ? valor
    : "";
}
function normalizarProgressaoOrigemHabilidade(dados) {
  if (!dados || typeof dados !== "object") return null;

  const tipo = dados.tipo === "ncp" || dados.tipo === "neo" ? dados.tipo : "";
  const nivel = Number(dados.nivel);
  const beneficioId = textoHabilidadeSeguro(dados.beneficioId);

  if (!tipo || !Number.isInteger(nivel) || nivel < 0 || !beneficioId) return null;

  return {
    tipo,
    nivel,
    beneficioId
  };
}
function normalizarReducaoCustoHabilidade(dados) {
  if (!dados || typeof dados !== "object") return null;

  const nivel = Number(dados.nivel);
  const beneficioId = textoHabilidadeSeguro(dados.beneficioId);
  const valor = Math.max(1,Number(dados.valor) || 1);

  if (dados.tipo !== "neo" || !Number.isInteger(nivel) || nivel < 0 || !beneficioId) return null;

  return {
    tipo:"neo",
    nivel,
    beneficioId,
    valor,
    custoAnterior:textoHabilidadeSeguro(dados.custoAnterior),
    custoAplicado:textoHabilidadeSeguro(dados.custoAplicado)
  };
}
function obterValorPdCustoHabilidade(custo) {
  const resultado = String(custo || "").match(/(\d+)\s*PD\b/i);
  return resultado ? Number(resultado[1]) : null;
}
function alterarValorPdCustoHabilidade(custo,diferenca) {
  const texto = String(custo || "");
  const resultado = texto.match(/(\d+)\s*PD\b/i);

  if (!resultado) return null;

  const atual = Number(resultado[1]);
  const novo = Math.max(0,atual + diferenca);

  return texto.replace(resultado[0],`${novo} PD`);
}
function renderizarInformacoesFicha() {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const neo = Number(dadosFichaAtual?.neo) || 0;
  const pendencias = obterPendenciasInformacoesFicha();

  const niveis = document.createElement("div");
  niveis.className = "resumo-niveis-informacoes-ficha";
  niveis.innerHTML = `<strong>NCP ${ncp}</strong><strong>NEO ${neo}</strong>`;

  const estado = document.createElement("div");
  estado.className = `estado-informacoes-ficha ${pendencias.length ? "com-pendencias" : "regular"}`;
  estado.textContent = pendencias.length ? `⚠ Esta ficha possui ${pendencias.length} pendência(s).` : "✓ FICHA REGULAR — não há ajustes pendentes.";

  const fragmento = document.createDocumentFragment();
  pendencias.forEach(item => {
    const card = document.createElement("div");
    const titulo = document.createElement("strong");
    const texto = document.createElement("p");

    card.className = "pendencia-informacoes-ficha";
    titulo.textContent = item.titulo;
    texto.textContent = item.texto;

    card.append(titulo,texto);
    fragmento.appendChild(card);
  });

  conteudoInformacoesFicha.replaceChildren(niveis,estado,fragmento);
}
function abrirInformacoesFicha() {
  renderizarInformacoesFicha();
  modalInformacoesFicha.hidden = false;
}

function fecharInformacoesFicha() {
  modalInformacoesFicha.hidden = true;
}

botaoAbrirInformacoesFicha.addEventListener("click",abrirInformacoesFicha);
botaoFecharInformacoesFicha.addEventListener("click",fecharInformacoesFicha);
modalInformacoesFicha.addEventListener("click",evento => {
  if (evento.target === modalInformacoesFicha) fecharInformacoesFicha();
});
document.addEventListener("keydown",evento => {
  if (evento.key === "Escape" && !modalInformacoesFicha.hidden) fecharInformacoesFicha();
});
function habilidadeVaziaCategoriaZero() {
  return {
    categoria: 0,
    nome: "",
    custo: "",
    acao: "",
    alvo: "",
    alcance: "",
    resistencia: "",
    descricao: ""
  };
}

function normalizarHabilidadeSalva(habilidade, tipo, indice) {
  const dados = habilidade && typeof habilidade === "object" ? habilidade : {};

  const categoriaNumero = Number(dados.categoria);

  const categoria =
    Number.isInteger(categoriaNumero)
      ? categoriaNumero
      : (
          tipo === "pessoais"
            ? indice + 1
            : 0
        );

  const nivelNumero = Number(dados.nivel);

  const nivel =
    tipo === "pessoais"
      ? null
      : (
          Number.isInteger(nivelNumero) &&
          nivelNumero >= 1
            ? nivelNumero
            : 1
        );

  const nome =
    textoHabilidadeSeguro(
      dados.nome
    );

  const origem =
    textoHabilidadeSeguro(
      dados.origem
    );

  const linhaEvolucao =
    tipo === "perfil"
      ? (
          textoHabilidadeSeguro(
            dados.linhaEvolucao
          ) ||
          criarLinhaEvolucaoPerfil(
            origem,
            categoria,
            nome
          )
        )
      : "";

  return {
    catalogoId: textoHabilidadeSeguro(dados.catalogoId),
    id: textoHabilidadeSeguro(dados.id) || criarIdHabilidadeFicha(tipo, categoria, origem || String(indice)),

    categoria: categoria,

    nivel:nivel,

    linhaEvolucao:linhaEvolucao,
    
    nome:nome,

    custo: textoHabilidadeSeguro(dados.custo),

    acao: textoHabilidadeSeguro(dados.acao),

    alvo: textoHabilidadeSeguro(dados.alvo),

    alcance: textoHabilidadeSeguro(dados.alcance),

    resistencia: textoHabilidadeSeguro(dados.resistencia),

    descricao: textoHabilidadeSeguro(dados.descricao),

    origem: origem,
    
    progressaoOrigem:normalizarProgressaoOrigemHabilidade(dados.progressaoOrigem),
    
    evolucoes:Array.isArray(dados.evolucoes) ? dados.evolucoes.map(normalizarEvolucaoPessoal).filter(Boolean) : [],
    
    reducoesCusto:Array.isArray(dados.reducoesCusto) ? dados.reducoesCusto.map(normalizarReducaoCustoHabilidade).filter(Boolean) : []
  };
}

function normalizarEstadoHabilidadesFicha(
  habilidades
) {
  const dados =
    habilidades &&
    typeof habilidades === "object"
      ? habilidades
      : {};

  return {
    inicializadas:
      dados.inicializadas === true,

    perfil:
      Array.isArray(dados.perfil)
        ? dados.perfil.map(
            (item, indice) =>
              normalizarHabilidadeSalva(
                item,
                "perfil",
                indice
              )
          )
        : [],

    pessoais:
      Array.isArray(dados.pessoais)
        ? dados.pessoais.map(
            (item, indice) =>
              normalizarHabilidadeSalva(
                item,
                "pessoais",
                indice
              )
          )
        : [],

    ocupacao:
      Array.isArray(dados.ocupacao)
        ? dados.ocupacao.map(
            (item, indice) =>
              normalizarHabilidadeSalva(
                item,
                "ocupacao",
                indice
              )
          )
        : [],

    escolhaOcupacaoPendente:
      dados.escolhaOcupacaoPendente ===
        true
  };
}

function copiarEstadoHabilidadesFicha() {
  const copiarLista =
    lista => lista.map(habilidade => ({
      catalogoId: habilidade.catalogoId || "",

      id: habilidade.id,

      categoria: habilidade.categoria,

      nivel:
        Number.isInteger(Number(habilidade.nivel))
          ? Number(habilidade.nivel)
          : null,

      linhaEvolucao:
        habilidade.linhaEvolucao || "",

      nome: habilidade.nome,

      custo: habilidade.custo,

      acao: habilidade.acao,

      alvo: habilidade.alvo,

      alcance: habilidade.alcance,

      resistencia: habilidade.resistencia,

      descricao: habilidade.descricao,

      origem: habilidade.origem,

      progressaoOrigem:habilidade.progressaoOrigem ? {...habilidade.progressaoOrigem} : null,

      evolucoes: (habilidade.evolucoes || []).map(e => ({
        tipo: e.tipo,
        nivel: e.nivel,
        beneficioId: e.beneficioId,
        anterior: {...e.anterior},
        nova: {...e.nova}
      })),

      reducoesCusto:(habilidade.reducoesCusto || []).map(reducao => ({...reducao}))
    }));

  return {
    inicializadas: true,

    perfil:
      copiarLista(
        estadoHabilidadesFicha.perfil
      ),

    pessoais:
      copiarLista(
        estadoHabilidadesFicha.pessoais
      ),

    ocupacao:
      copiarLista(
        estadoHabilidadesFicha.ocupacao
      ),

    escolhaOcupacaoPendente:
      estadoHabilidadesFicha
        .escolhaOcupacaoPendente ===
          true
  };
}

/* Ler Habilidades do Sistema */

function encontrarTabelaDepoisDoTitulo(
  titulo
) {
  let elemento =
    titulo.nextElementSibling;

  while (
    elemento &&
    !elemento.matches(
      "h2, h3, table"
    )
  ) {
    elemento =
      elemento.nextElementSibling;
  }

  return elemento?.matches(
    "table.tabela-habilidades"
  )
    ? elemento
    : null;
}

function extrairHabilidadeCategoriaZero(
  tabela
) {
  if (!tabela) {
    return habilidadeVaziaCategoriaZero();
  }

  const cabecalhos = [
    ...tabela.querySelectorAll(
      "thead th"
    )
  ].map(
    th =>
      normalizarTextoHabilidade(
        th.textContent
      )
  );

  const linhas = [
    ...tabela.querySelectorAll(
      "tbody tr"
    )
  ];

  const indiceCategoria =
    cabecalhos.indexOf(
      "categoria"
    ) >= 0
      ? cabecalhos.indexOf(
          "categoria"
        )
      : 0;

  const linhaCategoriaZero =
    linhas.find(
      linha => {
        const celulas = [
          ...linha.querySelectorAll(
            "td"
          )
        ];

        return (
          Number(
            celulas[
              indiceCategoria
            ]?.textContent
              ?.trim()
          ) === 0
        );
      }
    );

  if (!linhaCategoriaZero) {
    return habilidadeVaziaCategoriaZero();
  }

  const celulas = [
    ...linhaCategoriaZero
      .querySelectorAll("td")
  ];

  function valorCampo(
    nomes,
    indicePadrao = -1
  ) {
    let indice = -1;

    for (const nome of nomes) {
      const encontrado =
        cabecalhos.indexOf(
          normalizarTextoHabilidade(
            nome
          )
        );

      if (encontrado >= 0) {
        indice =
          encontrado;

        break;
      }
    }

    if (
      indice < 0 &&
      indicePadrao >= 0
    ) {
      indice =
        indicePadrao;
    }

    return (
      celulas[indice]
        ?.textContent
        ?.trim() ||
      ""
    );
  }

  return {
    categoria: 0,

    nome:
      valorCampo(
        ["habilidade", "nome"],
        1
      ),

    custo:
      valorCampo(
        ["custo"]
      ),

    alvo:
      valorCampo(
        ["alvo"]
      ),

    alcance:
      valorCampo(
        ["alcance"]
      ),

    resistencia:
      valorCampo(
        ["resistencia"]
      ),

    descricao:
      valorCampo(
        ["descricao"],
        2
      )
  };
}
function criarLinhaEvolucaoPerfil(origem,categoria,nome) {
  const nomeNormalizado =
    normalizarTextoHabilidade(nome)
      .replace(/[^a-z0-9]+/g,"-")
      .replace(/^-+|-+$/g,"");

  if (!nomeNormalizado) return "";

  return [
    "perfil",
    origem,
    categoria,
    nomeNormalizado
  ].join("|");
}
function extrairTodasHabilidadesTabela(tabela, tipo, origem) {
  if (!tabela) {
    return [];
  }

  const cabecalhos = [
    ...tabela.querySelectorAll(
      "thead th"
    )
  ].map(
    th =>
      normalizarTextoHabilidade(
        th.textContent
      )
  );

  const linhas = [
    ...tabela.querySelectorAll(
      "tbody tr"
    )
  ];

  function indiceCampo(
    nomes,
    indicePadrao = -1
  ) {
    for (const nome of nomes) {
      const indice =
        cabecalhos.indexOf(
          normalizarTextoHabilidade(
            nome
          )
        );

      if (indice >= 0) {
        return indice;
      }
    }

    return indicePadrao;
  }

  const indiceCategoria = indiceCampo(["categoria"], 0);

  const indiceNivel = indiceCampo(["nivel"], -1);

  const indiceNome =
    indiceCampo(
      ["habilidade", "nome"],
      1
    );

  const indiceCusto =
    indiceCampo(
      ["custo"]
    );

  const indiceAcao =
    indiceCampo(
      ["acao"]
    );

  const indiceAlvo =
    indiceCampo(
      ["alvo"]
    );

  const indiceAlcance =
    indiceCampo(
      ["alcance"]
    );

  const indiceResistencia =
    indiceCampo(
      ["resistencia"]
    );

  const indiceDescricao =
    indiceCampo(
      ["descricao"],
      2
    );

  function textoCelula(
    celulas,
    indice
  ) {
    if (indice < 0) {
      return "";
    }

    return (
      celulas[indice]
        ?.textContent
        ?.trim() ||
      ""
    );
  }

  return linhas.map(
    (linha, indiceLinha) => {
      const celulas = [
        ...linha.querySelectorAll(
          "td"
        )
      ];

      const categoriaNumero =
        Number(
          textoCelula(
            celulas,
            indiceCategoria
          )
        );

      const categoria =
        Number.isInteger(
          categoriaNumero
        )
          ? categoriaNumero
          : 0;

      const nivelNumero =
        Number(
          textoCelula(
            celulas,
            indiceNivel
          )
        );

      const nivel =
        Number.isInteger(nivelNumero) &&
        nivelNumero >= 1
          ? nivelNumero
          : 1;

      const nome =
        textoCelula(
          celulas,
          indiceNome
        );

      const linhaEvolucao =
        tipo === "perfil" && nome
          ? criarLinhaEvolucaoPerfil(
              origem,
              categoria,
              nome
            )
          : "";

      return {
        catalogoId:
          [
            tipo,
            origem,
            categoria,
            nivel,
            indiceLinha
          ].join("|"),

        categoria:
          categoria,

        nivel:
          nivel,

        linhaEvolucao:
          linhaEvolucao,

        nome:
          nome,

        custo:
          textoCelula(
            celulas,
            indiceCusto
          ),

        acao:
          textoCelula(
            celulas,
            indiceAcao
          ),

        alvo:
          textoCelula(
            celulas,
            indiceAlvo
          ),

        alcance:
          textoCelula(
            celulas,
            indiceAlcance
          ),

        resistencia:
          textoCelula(
            celulas,
            indiceResistencia
          ),

        descricao:
          textoCelula(
            celulas,
            indiceDescricao
          ),

        origem:
          origem
      };
    }
  );
}

async function carregarCatalogoHabilidadesSistema() {
  try {
    const resposta =
      await fetch(
        "index-sistema.html"
      );

    if (!resposta.ok) {
      throw new Error(
        "Não foi possível abrir index-sistema.html."
      );
    }

    const html =
      await resposta.text();

    const documento =
      new DOMParser()
        .parseFromString(
          html,
          "text/html"
        );

    const tela =
      documento.querySelector(
        "#tela-niveis-habilidades"
      );

    if (!tela) {
      throw new Error(
        "A área de Níveis e Habilidades não foi encontrada."
      );
    }

    const catalogo = {
      perfis: {},
      ocupacoes: {}
    };

    const catalogoCompleto = {
      perfis: {},
      ocupacoes: {}
    };

    [
      ...tela.querySelectorAll(
        "h3"
      )
    ].forEach(
      titulo => {
        const texto =
          titulo.textContent
            .trim();

        const textoNormalizado =
          normalizarTextoHabilidade(
            texto
          );

        const tabela =
          encontrarTabelaDepoisDoTitulo(
            titulo
          );

        if (
          textoNormalizado.startsWith(
            "perfil -"
          )
        ) {
          const nome =
            texto
              .replace(
                /^Perfil\s*-\s*/i,
                ""
              )
              .trim();

          const id =
            normalizarTextoHabilidade(
              nome
            )
              .replace(
                /[^a-z0-9]+/g,
                "-"
              )
              .replace(
                /^-+|-+$/g,
                ""
              );

          const habilidades =
            extrairTodasHabilidadesTabela(
              tabela,
              "perfil",
              id
            );

          catalogoCompleto.perfis[id] =
            habilidades;

          catalogo.perfis[id] =
            habilidades.find(
              habilidade =>
                habilidade.categoria === 0 &&
                Number(habilidade.nivel) === 1
            ) ||
            habilidadeVaziaCategoriaZero();

          return;
        }

        if (
          textoNormalizado.startsWith(
            "ocupacao -"
          )
        ) {
          const nome =
            texto
              .replace(
                /^Ocupação\s*-\s*/i,
                ""
              )
              .trim();

          const id =
            criarIdOcupacaoFicha(
              nome
            );

          const habilidades =
            extrairTodasHabilidadesTabela(
              tabela,
              "ocupacao",
              id
            );

          catalogoCompleto.ocupacoes[id] =
            habilidades;

          catalogo.ocupacoes[id] =
            habilidades.find(
              habilidade =>
                habilidade.categoria === 0
            ) ||
            habilidadeVaziaCategoriaZero();
        }
      }
    );

    catalogoHabilidadesSistema =
      catalogo;

    catalogoCompletoHabilidadesSistema =
      catalogoCompleto;

    return catalogo;

  } catch (erro) {
    console.error(
      "Erro ao carregar Habilidades do Sistema:",
      erro
    );

    catalogoHabilidadesSistema = {
      perfis: {},
      ocupacoes: {}
    };

    catalogoCompletoHabilidadesSistema = {
      perfis: {},
      ocupacoes: {}
    };

    return catalogoHabilidadesSistema;
  }
}

const promessaCatalogoHabilidadesSistema =
  carregarCatalogoHabilidadesSistema();

/* Estado inicial */

function criarHabilidadeDoSistema(
  tipo,
  origem,
  dadosSistema
) {
  const dados =
    dadosSistema &&
    typeof dadosSistema === "object"
      ? dadosSistema
      : habilidadeVaziaCategoriaZero();

  return {
    catalogoId:
      textoHabilidadeSeguro(
        dados.catalogoId
      ),

    id:
      criarIdHabilidadeFicha(
        tipo,
        0,
        origem
      ),

    categoria: 0,

    nivel:
      Number.isInteger(Number(dados.nivel))
        ? Number(dados.nivel)
        : 1,

    linhaEvolucao:
      textoHabilidadeSeguro(dados.linhaEvolucao) ||
      criarLinhaEvolucaoPerfil(
        origem,
        0,
        dados.nome
      ),

    nome:
      textoHabilidadeSeguro(
        dados.nome
      ),

    custo:
      textoHabilidadeSeguro(
        dados.custo
      ),

    acao:
      textoHabilidadeSeguro(
        dados.acao
      ),

    alvo:
      textoHabilidadeSeguro(
        dados.alvo
      ),

    alcance:
      textoHabilidadeSeguro(
        dados.alcance
      ),

    resistencia:
      textoHabilidadeSeguro(
        dados.resistencia
      ),

    descricao:
      textoHabilidadeSeguro(
        dados.descricao
      ),

    origem:
      origem,

    progressaoOrigem:null,
    evolucoes:[],
    reducoesCusto:[]
  };
}
function criarHabilidadePessoalVaziaFicha(categoria,progressaoOrigem = null) {
  return {
    id:criarIdHabilidadePessoalFicha(),
    categoria,
    nome:"",
    custo:"",
    acao:"",
    alvo:"",
    alcance:"",
    resistencia:"",
    descricao:"",
    origem:"",
    progressaoOrigem:progressaoOrigem ? {...progressaoOrigem} : null,
    evolucoes:[],
    reducoesCusto:[]
  };
}
function garantirHabilidadePessoalUmFicha() {
  const possuiPessoalUm = estadoHabilidadesFicha.pessoais.some(
    habilidade => Number(habilidade.categoria) === 1
  );

  if (possuiPessoalUm) return false;

  estadoHabilidadesFicha.pessoais.unshift(
    criarHabilidadePessoalVaziaFicha(1)
  );

  estadoHabilidadesFicha.pessoais.sort(
    (a,b) => Number(a.categoria) - Number(b.categoria)
  );

  return true;
}
async function criarEstadoInicialHabilidadesFicha(
  ficha
) {
  await promessaCatalogoHabilidadesSistema;

  const perfil =
    [
      "proativo",
      "reflexivo",
      "adaptativo"
    ].includes(ficha.perfil)
      ? ficha.perfil
      : "adaptativo";

  const ocupacoes =
    Array.isArray(ficha.ocupacoes)
      ? ficha.ocupacoes
          .filter(
            ocupacao =>
              typeof ocupacao ===
                "string" &&
              ocupacao
          )
          .slice(0, 2)
      : [];

  const habilidadePerfil =
    criarHabilidadeDoSistema(
      "perfil",
      perfil,
      catalogoHabilidadesSistema
        .perfis[perfil]
    );

  const habilidadesOcupacao =
    ocupacoes.map(
      ocupacao =>
        criarHabilidadeDoSistema(
          "ocupacao",
          ocupacao,
          catalogoHabilidadesSistema
            .ocupacoes[ocupacao]
        )
    );

  return {
    inicializadas: true,

    perfil: [
      habilidadePerfil
    ],

    pessoais:[
      criarHabilidadePessoalVaziaFicha(1)
    ],

    ocupacao:
      habilidadesOcupacao,

    escolhaOcupacaoPendente:
      habilidadesOcupacao.length > 1
  };
}


/* Salvamento */

function salvarEstadoHabilidadesFichaAgora() {
  if (!podeEditarFichaAtual) return Promise.resolve();

  const copia =
    copiarEstadoHabilidadesFicha();

  if (dadosFichaAtual) {
    dadosFichaAtual.habilidades =
      copia;
  }

  if (
    previewLocal ||
    !auth.currentUser ||
    !idFicha
  ) {
    return Promise.resolve();
  }

  filaSalvamentoHabilidades =
    filaSalvamentoHabilidades
      .catch(() => {})
      .then(
        async () => {
          await db
            .collection("fichas")
            .doc(idFicha)
            .update({
              habilidades:
                copia,

              atualizadoEm:
                firebase.firestore
                  .FieldValue
                  .serverTimestamp()
            });
        }
      );

  return filaSalvamentoHabilidades
    .catch(
      erro => {
        console.error(
          "Erro ao salvar Habilidades:",
          erro
        );

        throw erro;
      }
    );
}

function agendarSalvamentoHabilidadesFicha() {
  clearTimeout(
    timerSalvamentoHabilidades
  );

  timerSalvamentoHabilidades =
    setTimeout(
      () => {
        salvarEstadoHabilidadesFichaAgora().catch(erro => {
          console.error("Erro no salvamento automático das Habilidades:",erro);
        });
      },
      400
    );
}

function salvarHabilidadesFichaImediatamente() {
  clearTimeout(
    timerSalvamentoHabilidades
  );

  return salvarEstadoHabilidadesFichaAgora();
}


/* Cabeçalho */

function preencherOpcoesOcupacaoHabilidadesFicha(
  ocupacao1Atual,
  ocupacao2Atual = ""
) {
  if (
    !campoOcupacaoHabilidadesFicha ||
    !campoOcupacao2HabilidadesFicha
  ) {
    return;
  }

  campoOcupacaoHabilidadesFicha
    .replaceChildren();

  campoOcupacao2HabilidadesFicha
    .replaceChildren();


  /* Opção inicial da Ocupação 1 */

  const opcaoInicial =
    document.createElement(
      "option"
    );

  opcaoInicial.value = "";

  opcaoInicial.textContent =
    "Selecione uma Ocupação";

  opcaoInicial.disabled = true;

  campoOcupacaoHabilidadesFicha
    .appendChild(
      opcaoInicial
    );


  /* Opção Nenhuma da Ocupação 2 */

  const opcaoNenhuma =
    document.createElement(
      "option"
    );

  opcaoNenhuma.value = "";

  opcaoNenhuma.textContent =
    "Nenhuma";

  campoOcupacao2HabilidadesFicha
    .appendChild(
      opcaoNenhuma
    );


  /* Todas as Ocupações */

  ocupacoesFichaDisponiveis.forEach(
    ocupacao => {
      const opcao1 =
        document.createElement(
          "option"
        );

      opcao1.value =
        ocupacao.id;

      opcao1.textContent =
        ocupacao.nome;

      const opcao2 =
        opcao1.cloneNode(
          true
        );

      campoOcupacaoHabilidadesFicha
        .appendChild(
          opcao1
        );

      campoOcupacao2HabilidadesFicha
        .appendChild(
          opcao2
        );
    }
  );


  /* Garante Ocupações antigas que não estejam mais na lista */

  function adicionarOcupacaoAusente(
    campo,
    valor
  ) {
    if (!valor) return;

    const existe = [
      ...campo.options
    ].some(
      opcao =>
        opcao.value ===
          valor
    );

    if (existe) return;

    const opcao =
      document.createElement(
        "option"
      );

    opcao.value =
      valor;

    opcao.textContent =
      nomeOcupacaoHabilidadeFicha(
        valor
      );

    campo.appendChild(
      opcao
    );
  }

  adicionarOcupacaoAusente(
    campoOcupacaoHabilidadesFicha,
    ocupacao1Atual
  );

  adicionarOcupacaoAusente(
    campoOcupacao2HabilidadesFicha,
    ocupacao2Atual
  );


  /* Valores atuais */

  campoOcupacaoHabilidadesFicha.value =
    ocupacao1Atual || "";

  campoOcupacao2HabilidadesFicha.value =
    ocupacao2Atual || "";
}


async function preencherCabecalhoHabilidadesFicha(
  ficha
) {
  await promessaOcupacoesFicha;

  const ocupacoes =
    Array.isArray(
      ficha.ocupacoes
    )
      ? ficha.ocupacoes
          .slice(0, 2)
      : [];

  const ocupacao1Atual =
    ocupacoes[0] || "";

  const ocupacao2Atual =
    ocupacoes[1] || "";

  campoPerfilHabilidadesFicha.value =
    ficha.perfil ||
    "adaptativo";

  preencherOpcoesOcupacaoHabilidadesFicha(
    ocupacao1Atual,
    ocupacao2Atual
  );

  campoNivelPerfilHabilidadesFicha.value =
    String(
      Number.isInteger(
        ficha.ncp
      )
        ? ficha.ncp
        : 0
    );

  campoNivelOcupacaoHabilidadesFicha.value =
    String(
      Number.isInteger(
        ficha.neo
      )
        ? ficha.neo
        : 0
    );
}


function sincronizarCabecalhoHabilidadesComFicha() {
  campoPerfilHabilidadesFicha.value =
    campoPerfilFicha.value ||
    dadosFichaAtual?.perfil ||
    "adaptativo";

  const ocupacao1 =
    campoOcupacao1Ficha.value ||
    dadosFichaAtual
      ?.ocupacoes?.[0] ||
    "";

  const ocupacao2 =
    campoOcupacao2Ficha.value ||
    dadosFichaAtual
      ?.ocupacoes?.[1] ||
    "";

  preencherOpcoesOcupacaoHabilidadesFicha(
    ocupacao1,
    ocupacao2
  );

  campoNivelPerfilHabilidadesFicha.value =
    document.getElementById(
      "ncp-ficha"
    )?.value || "0";

  campoNivelOcupacaoHabilidadesFicha.value =
    document.getElementById(
      "neo-ficha"
    )?.value || "0";
}


/* Crescimento automático dos campos */

function ajustarAlturaCampoHabilidade(
  campo
) {
  campo.style.height =
    "auto";

  campo.style.height =
    `${campo.scrollHeight}px`;
}
function obterBeneficioEvolucaoPessoalFicha(habilidade) {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const categoria = Number(habilidade.categoria);

  return estadoProgressaoNiveisFicha.beneficiosPendentes.find(item => {
    if (item.origem !== "ncp" || item.nivel > ncp || beneficioProgressaoResolvidoFicha(item)) return false;
    if (item.chave === "evolucao-ou-habilidade-pessoal") return categoria === 1;
    if (item.chave === "evolucao-habilidade-pessoal") return categoria === 1 || categoria === 2;
    return false;
  }) || null;
}

function iniciarEvolucaoPessoalFicha(id) {
  if (evolucaoPessoalEmEdicao) {
    alert("Conclua ou cancele a evolução atual antes de iniciar outra.");
    return;
  }

  const habilidade = estadoHabilidadesFicha.pessoais.find(item => item.id === id);
  if (!habilidade) return;

  const beneficio = obterBeneficioEvolucaoPessoalFicha(habilidade);

  if (!beneficio) {
    alert("Não há uma evolução disponível para esta Habilidade Pessoal no NCP atual.");
    return;
  }

  const anterior = copiarVersaoHabilidadePessoal(habilidade);

  evolucaoPessoalEmEdicao = {
    habilidadeId:id,
    beneficioId:beneficio.id,
    nivel:beneficio.nivel,
    anterior,
    rascunho:{...anterior}
  };

  renderizarHabilidadesFicha(id);
}
function cancelarEvolucaoPessoalFicha() {
  const id = evolucaoPessoalEmEdicao?.habilidadeId;
  evolucaoPessoalEmEdicao = null;
  renderizarHabilidadesFicha(id);
}

async function concluirEvolucaoPessoalFicha() {
  const edicao = evolucaoPessoalEmEdicao;
  if (!edicao) return;

  const habilidade = estadoHabilidadesFicha.pessoais.find(item => item.id === edicao.habilidadeId);
  const beneficio = estadoProgressaoNiveisFicha.beneficiosPendentes.find(item => item.id === edicao.beneficioId);

  if (!habilidade || !beneficio || beneficio.nivel > (Number(dadosFichaAtual?.ncp) || 0)) {
    alert("Esta evolução não está mais disponível no NCP atual.");
    cancelarEvolucaoPessoalFicha();
    return;
  }

  const versaoAnterior = copiarVersaoHabilidadePessoal(habilidade);
  const evolucoesAnteriores = [...(habilidade.evolucoes || [])];
  const nova = copiarVersaoHabilidadePessoal(edicao.rascunho);

  Object.assign(habilidade,nova);
  habilidade.evolucoes = [...evolucoesAnteriores,{
    tipo:"ncp",
    nivel:beneficio.nivel,
    beneficioId:beneficio.id,
    anterior:{...edicao.anterior},
    nova:{...nova}
  }];

  try {
    await salvarHabilidadesFichaImediatamente();
    evolucaoPessoalEmEdicao = null;
    renderizarHabilidadesFicha(habilidade.id);
  } catch (erro) {
    Object.assign(habilidade,versaoAnterior);
    habilidade.evolucoes = evolucoesAnteriores;
    alert("Não foi possível salvar a evolução da Habilidade.");
  }
}
function copiarVersaoHabilidadePerfil(habilidade = {}) {
  return {
    catalogoId:textoHabilidadeSeguro(habilidade.catalogoId),
    categoria:Number.isInteger(Number(habilidade.categoria)) ? Number(habilidade.categoria) : 0,
    nivel:Number.isInteger(Number(habilidade.nivel)) ? Number(habilidade.nivel) : 1,
    linhaEvolucao:textoHabilidadeSeguro(habilidade.linhaEvolucao),
    nome:textoHabilidadeSeguro(habilidade.nome),
    custo:textoHabilidadeSeguro(habilidade.custo),
    acao:textoHabilidadeSeguro(habilidade.acao),
    alvo:textoHabilidadeSeguro(habilidade.alvo),
    alcance:textoHabilidadeSeguro(habilidade.alcance),
    resistencia:textoHabilidadeSeguro(habilidade.resistencia),
    descricao:textoHabilidadeSeguro(habilidade.descricao),
    origem:textoHabilidadeSeguro(habilidade.origem)
  };
}

function obterProximaEvolucaoPerfilCatalogo(habilidade) {
  if (!habilidade?.origem) return null;

  const nivelAtual =
    Number.isInteger(Number(habilidade.nivel))
      ? Number(habilidade.nivel)
      : 1;

  const linhaEvolucao =
    habilidade.linhaEvolucao ||
    criarLinhaEvolucaoPerfil(
      habilidade.origem,
      habilidade.categoria,
      habilidade.nome
    );

  return (
    catalogoCompletoHabilidadesSistema
      .perfis[habilidade.origem] ||
    []
  )
    .filter(item =>
      item.nome &&
      item.linhaEvolucao === linhaEvolucao &&
      Number(item.nivel) > nivelAtual
    )
    .sort((a,b) => Number(a.nivel) - Number(b.nivel))[0] || null;
}

function obterBeneficioEvolucaoPerfilFicha(habilidade) {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const categoria = Number(habilidade.categoria);

  if (!obterProximaEvolucaoPerfilCatalogo(habilidade)) return null;

  return estadoProgressaoNiveisFicha.beneficiosPendentes.find(item => {
    if (
      item.origem !== "ncp" ||
      item.nivel > ncp ||
      beneficioProgressaoResolvidoFicha(item)
    ) {
      return false;
    }

    if (
      item.chave ===
      "evolucao-ou-habilidade-perfil"
    ) {
      return categoria === 0;
    }

    if (
      item.chave ===
      "evolucao-habilidade-perfil"
    ) {
      return categoria >= 0 && categoria <= 3;
    }

    return false;
  }) || null;
}

function aplicarReducoesAtuaisNaEvolucaoPerfil(custo,habilidade) {
  let resultado = custo;

  (habilidade.reducoesCusto || []).forEach(reducao => {
    const ajustado =
      alterarValorPdCustoHabilidade(
        resultado,
        -Math.max(1,Number(reducao.valor) || 1)
      );

    if (ajustado !== null) {
      resultado = ajustado;
    }
  });

  return resultado;
}

async function evoluirHabilidadePerfilFicha(id) {
  if (!podeEditarFichaAtual) return;

  const habilidade =
    estadoHabilidadesFicha.perfil.find(
      item => item.id === id
    );

  if (!habilidade) return;

  const beneficio =
    obterBeneficioEvolucaoPerfilFicha(
      habilidade
    );

  const proxima =
    obterProximaEvolucaoPerfilCatalogo(
      habilidade
    );

  if (!beneficio) {
    alert("Não há uma evolução de Perfil disponível para esta Habilidade no NCP atual.");
    return;
  }

  if (!proxima) {
    alert("Esta Habilidade não possui uma evolução cadastrada.");
    return;
  }

  const nivelAtual =
    Number(habilidade.nivel) || 1;

  if (
    !confirm(
      `Evoluir "${habilidade.nome}" do Nível ${nivelAtual} para o Nível ${proxima.nivel} usando o benefício do NCP ${beneficio.nivel}?`
    )
  ) {
    return;
  }

  const anterior =
    copiarVersaoHabilidadePerfil(
      habilidade
    );

  const evolucoesAnteriores =
    JSON.parse(
      JSON.stringify(
        habilidade.evolucoes || []
      )
    );

  const nova =
    copiarVersaoHabilidadePerfil(
      proxima
    );

  nova.custo =
    aplicarReducoesAtuaisNaEvolucaoPerfil(
      nova.custo,
      habilidade
    );

  Object.assign(
    habilidade,
    nova
  );

  habilidade.evolucoes = [
    ...evolucoesAnteriores,
    {
      tipo:"ncp",
      nivel:beneficio.nivel,
      beneficioId:beneficio.id,
      anterior:{...anterior},
      nova:{...nova}
    }
  ];

  try {
    await salvarHabilidadesFichaImediatamente();

    renderizarHabilidadesFicha(
      habilidade.id
    );

    if (!modalInformacoesFicha.hidden) {
      renderizarInformacoesFicha();
    }

  } catch (erro) {
    Object.assign(
      habilidade,
      anterior
    );

    habilidade.evolucoes =
      evolucoesAnteriores;

    console.error(
      "Erro ao evoluir Habilidade de Perfil:",
      erro
    );

    alert(
      "Não foi possível salvar a evolução da Habilidade."
    );
  }
}
function obterBeneficioReducaoCustoDisponivelFicha() {
  const neo = Number(dadosFichaAtual?.neo) || 0;

  return estadoProgressaoNiveisFicha.beneficiosPendentes.find(item =>
    item.origem === "neo" &&
    item.chave === "reducao-custo" &&
    item.nivel <= neo &&
    !beneficioProgressaoResolvidoFicha(item)
  ) || null;
}
function ajustarCustoHistoricoEvolucoesPessoais(habilidade,diferenca) {
  (habilidade.evolucoes || []).forEach(evolucao => {
    ["anterior","nova"].forEach(chave => {
      if (!evolucao[chave]) return;

      const custoAjustado = alterarValorPdCustoHabilidade(
        evolucao[chave].custo,
        diferenca
      );

      if (custoAjustado !== null) {
        evolucao[chave].custo = custoAjustado;
      }
    });
  });
}
async function aplicarReducaoCustoHabilidadeFicha(id) {
  const habilidade = obterTodasHabilidadesFicha().find(item => item.id === id);
  const beneficio = obterBeneficioReducaoCustoDisponivelFicha();

  if (!habilidade || !beneficio) return;

  const valor = Math.max(1,Number(beneficio.valor) || 1);
  const custoAtualPd = obterValorPdCustoHabilidade(habilidade.custo);

  if (custoAtualPd === null) {
    alert("Esta Habilidade não possui um custo numérico em PD.");
    return;
  }

  if (custoAtualPd <= 0) {
    alert("O custo desta Habilidade já é 0 PD.");
    return;
  }

  const custoAnterior = habilidade.custo;
  const reducoesAnteriores = (habilidade.reducoesCusto || []).map(item => ({...item}));
  const evolucoesAnteriores = JSON.parse(JSON.stringify(habilidade.evolucoes || []));

  const custoNovo = alterarValorPdCustoHabilidade(custoAnterior,-valor);
  if (custoNovo === null) return;

  habilidade.custo = custoNovo;

  habilidade.reducoesCusto = [
    ...(habilidade.reducoesCusto || []),
    {
      tipo:"neo",
      nivel:beneficio.nivel,
      beneficioId:beneficio.id,
      valor,
      custoAnterior,
      custoAplicado:custoNovo
    }
  ];

  ajustarCustoHistoricoEvolucoesPessoais(habilidade,-valor);

  try {
    await salvarHabilidadesFichaImediatamente();
    renderizarHabilidadesFicha(habilidade.id);
  } catch (erro) {
    habilidade.custo = custoAnterior;
    habilidade.reducoesCusto = reducoesAnteriores;
    habilidade.evolucoes = evolucoesAnteriores;

    console.error("Erro ao aplicar redução de custo:",erro);
    alert("Não foi possível aplicar a redução de custo.");
  }
}
async function removerReducaoCustoHabilidadeFicha(habilidadeId,beneficioId) {
  const habilidade = obterTodasHabilidadesFicha().find(item => item.id === habilidadeId);
  if (!habilidade) return;

  const reducoes = habilidade.reducoesCusto || [];
  const indice = reducoes.findIndex(item => item.beneficioId === beneficioId);

  if (indice < 0) return;

  const reducao = reducoes[indice];
  const neo = Number(dadosFichaAtual?.neo) || 0;

  if (reducao.nivel <= neo) {
    alert("Essa redução de custo ainda é válida no NEO atual.");
    return;
  }

  const nome = habilidade.nome?.trim() || "Habilidade sem nome";

  if (!confirm(`Remover a redução de -${reducao.valor} PD de "${nome}"? O custo será aumentado novamente.`)) {
    return;
  }

  const custoAntes = habilidade.custo;
  const reducoesAntes = reducoes.map(item => ({...item}));
  const evolucoesAntes = JSON.parse(JSON.stringify(habilidade.evolucoes || []));

  const custoRestaurado = alterarValorPdCustoHabilidade(
    habilidade.custo,
    reducao.valor
  );

  if (custoRestaurado === null) {
    alert("Não foi possível restaurar automaticamente o custo desta Habilidade.");
    return;
  }

  habilidade.custo = custoRestaurado;
  habilidade.reducoesCusto = reducoes.filter((_,i) => i !== indice);

  ajustarCustoHistoricoEvolucoesPessoais(
    habilidade,
    reducao.valor
  );

  try {
    await salvarHabilidadesFichaImediatamente();

    renderizarHabilidadesFicha(habilidade.id);

    if (!modalInformacoesFicha.hidden) {
      renderizarInformacoesFicha();
    }

  } catch (erro) {
    habilidade.custo = custoAntes;
    habilidade.reducoesCusto = reducoesAntes;
    habilidade.evolucoes = evolucoesAntes;

    console.error("Erro ao remover redução de custo:",erro);
    alert("Não foi possível remover a redução de custo.");
  }
}

/* Cards */

function criarCardHabilidadeFicha(
  habilidade,
  tipo,
  opcoes = {}
) {
  const card =
    document.createElement(
      "article"
    );

  const abertoInicial =
    opcoes.aberto === true;

  const evoluindo = tipo === "pessoais" && evolucaoPessoalEmEdicao?.habilidadeId === habilidade.id;
  const dadosEdicao = evoluindo ? evolucaoPessoalEmEdicao.rascunho : habilidade;

  card.className =
    "card-habilidade-ficha";

  if (abertoInicial) {
    card.classList.add(
      "aberta"
    );
  }

  card.dataset.categoriaHabilidade =
    String(
      habilidade.categoria
    );

  card.dataset.idHabilidade =
    habilidade.id;

  card.innerHTML = `
    <div class="cabecalho-card-habilidade">
      <span class="categoria-habilidade"></span>

      <input
        class="nome-habilidade-ficha"
        type="text"
        aria-label="Nome da Habilidade"
      >

      <button
        class="expandir-habilidade-ficha"
        type="button"
        aria-label="Expandir Habilidade"
      >
        ▶
      </button>

      <button
        class="excluir-habilidade-ficha"
        type="button"
        aria-label="Excluir Habilidade"
      >
        🗑
      </button>
    </div>

    <div class="conteudo-card-habilidade">

      <div class="linha-tripla-habilidade">

        <label>
          <span>CUSTO</span>
          <textarea
            rows="1"
            data-campo-habilidade="custo"
          ></textarea>
        </label>

        <label>
          <span>AÇÃO</span>
          <textarea
            rows="1"
            data-campo-habilidade="acao"
          ></textarea>
        </label>

        <label>
          <span>ALVO</span>
          <textarea
            rows="1"
            data-campo-habilidade="alvo"
          ></textarea>
        </label>

        <label>
          <span>ALCANCE</span>
          <textarea
            rows="1"
            data-campo-habilidade="alcance"
          ></textarea>
        </label>

      </div>

      <label class="campo-largo-habilidade">
        <span>RESISTÊNCIA</span>

        <textarea
          rows="1"
          data-campo-habilidade="resistencia"
        ></textarea>
      </label>

      <label class="campo-largo-habilidade">
        <span>DESCRIÇÃO</span>

        <textarea
          class="descricao-habilidade-ficha"
          rows="3"
          data-campo-habilidade="descricao"
        ></textarea>
      </label>

    </div>
  `;

  card.querySelector(
    ".categoria-habilidade"
  ).textContent =
    String(
      habilidade.categoria
    );

  const nome =
    card.querySelector(
      ".nome-habilidade-ficha"
    );

  const conteudo =
    card.querySelector(
      ".conteudo-card-habilidade"
    );

  const botaoExpandir =
    card.querySelector(
      ".expandir-habilidade-ficha"
    );

  const botaoExcluir = card.querySelector(".excluir-habilidade-ficha");

  if (tipo === "perfil") {
    const acoes =
      document.createElement("div");

    const evoluir =
      document.createElement("button");

    const beneficio =
      obterBeneficioEvolucaoPerfilFicha(
        habilidade
      );

    const proxima =
      obterProximaEvolucaoPerfilCatalogo(
        habilidade
      );

    acoes.className =
      "acoes-evolucao-habilidade-perfil";

    evoluir.type = "button";
    evoluir.className =
      "botao-evoluir-habilidade-perfil";

    evoluir.textContent =
      "EVOLUIR";

    evoluir.disabled =
      !podeEditarFichaAtual ||
      !beneficio ||
      !proxima;

    if (!proxima) {
      evoluir.title =
        "Esta Habilidade não possui uma evolução cadastrada.";
    } else if (!beneficio) {
      evoluir.title =
        `Próxima versão: Nível ${proxima.nivel}. Nenhum benefício de evolução disponível.`;
    } else {
      evoluir.title =
        `Evoluir para o Nível ${proxima.nivel} usando o benefício do NCP ${beneficio.nivel}.`;
    }

    evoluir.addEventListener(
      "click",
      () =>
        evoluirHabilidadePerfilFicha(
          habilidade.id
        )
    );

    acoes.appendChild(
      evoluir
    );

    conteudo.appendChild(
      acoes
    );
  }

  if (tipo === "pessoais" && Number(habilidade.categoria) === 1) {
    botaoExcluir.disabled = true;
    botaoExcluir.title = "A Habilidade Pessoal 1 é recebida no NCP 0.";
  }

  nome.value = dadosEdicao.nome;

  if (tipo === "pessoais") {
    nome.placeholder =
      "Nome da Habilidade";
  }

  if (!evoluindo) {
    const beneficioReducao = obterBeneficioReducaoCustoDisponivelFicha();

    if (beneficioReducao) {
      const areaReducao = document.createElement("div");
      const botaoReducao = document.createElement("button");
      const custoPd = obterValorPdCustoHabilidade(habilidade.custo);

      areaReducao.className = "acoes-reducao-custo-habilidade";

      botaoReducao.type = "button";
      botaoReducao.className = "botao-reduzir-custo-habilidade";
      botaoReducao.textContent = "REDUZIR CUSTO -1 PD";

      botaoReducao.disabled =
        !podeEditarFichaAtual ||
        custoPd === null ||
        custoPd <= 0;

      botaoReducao.title =
        custoPd === null
          ? "Esta Habilidade não possui custo numérico em PD"
          : `Usar redução recebida no NEO ${beneficioReducao.nivel}`;

      botaoReducao.addEventListener("click",() => {
        aplicarReducaoCustoHabilidadeFicha(habilidade.id);
      });

      areaReducao.appendChild(botaoReducao);
      conteudo.appendChild(areaReducao);
    }
  }

  conteudo.hidden =
    !abertoInicial;

  botaoExpandir.addEventListener(
    "click",
    () => {
      const abrir =
        conteudo.hidden;

      conteudo.hidden =
        !abrir;

      card.classList.toggle(
        "aberta",
        abrir
      );

      if (abrir) {
        requestAnimationFrame(
          () => {
            conteudo
              .querySelectorAll(
                "textarea"
              )
              .forEach(
                ajustarAlturaCampoHabilidade
              );
          }
        );
      }
    }
  );

  botaoExcluir.addEventListener(
    "click",
    () => {
      excluirHabilidadeFicha(
        tipo,
        habilidade.id
      );
    }
  );

  nome.addEventListener("input", () => {
    dadosEdicao.nome = nome.value;
    if (!evoluindo) agendarSalvamentoHabilidadesFicha();
  });

  conteudo
    .querySelectorAll(
      "[data-campo-habilidade]"
    )
    .forEach(
      campo => {
        const chave =
          campo.dataset
            .campoHabilidade;

        campo.value =
          dadosEdicao[chave] ||
          "";

        campo.addEventListener(
          "input",
          () => {
            dadosEdicao[chave] = campo.value;
            ajustarAlturaCampoHabilidade(campo);
            if (!evoluindo) agendarSalvamentoHabilidadesFicha();
          }
        );
      }
    );

  if (tipo === "pessoais") {
    const acoes = document.createElement("div");
    acoes.className = "acoes-evolucao-habilidade-pessoal";

    if (evoluindo) {
      const concluir = document.createElement("button");
      const cancelar = document.createElement("button");

      concluir.type = cancelar.type = "button";
      concluir.className = "botao-concluir-evolucao-pessoal";
      cancelar.className = "botao-cancelar-evolucao-pessoal";
      concluir.textContent = "CONCLUIR";
      cancelar.textContent = "CANCELAR";

      concluir.addEventListener("click",concluirEvolucaoPessoalFicha);
      cancelar.addEventListener("click",cancelarEvolucaoPessoalFicha);

      acoes.append(cancelar,concluir);
    } else {
      const evoluir = document.createElement("button");
      const beneficio = obterBeneficioEvolucaoPessoalFicha(habilidade);

      evoluir.type = "button";
      evoluir.className = "botao-evoluir-habilidade-pessoal";
      evoluir.textContent = "EVOLUIR";
      evoluir.disabled = !podeEditarFichaAtual || !beneficio;
      evoluir.title = beneficio ? `Usar evolução do NCP ${beneficio.nivel}` : "Nenhuma evolução disponível";

      evoluir.addEventListener("click",() => iniciarEvolucaoPessoalFicha(habilidade.id));
      acoes.appendChild(evoluir);
    }

    conteudo.appendChild(acoes);
  }

  if (
    opcoes.mostrarEscolha ===
      true
  ) {
    const escolha =
      document.createElement(
        "div"
      );

    escolha.className =
      "escolha-habilidade-ocupacao";

    const origem =
      document.createElement(
        "span"
      );

    origem.className =
      "origem-habilidade-ocupacao";

    origem.textContent =
      nomeOcupacaoHabilidadeFicha(
        habilidade.origem
      );

    const botaoEscolher =
      document.createElement(
        "button"
      );

    botaoEscolher.type =
      "button";

    botaoEscolher.className =
      "botao-escolher-habilidade-ocupacao";

    botaoEscolher.textContent =
      "ESCOLHER";

    botaoEscolher.addEventListener(
      "click",
      () => {
        escolherHabilidadeOcupacaoFicha(
          habilidade.id
        );
      }
    );

    escolha.append(
      origem,
      botaoEscolher
    );

    card.appendChild(
      escolha
    );
  }

  if (abertoInicial) {
    requestAnimationFrame(
      () => {
        conteudo
          .querySelectorAll(
            "textarea"
          )
          .forEach(
            ajustarAlturaCampoHabilidade
          );
      }
    );
  }

  return card;
}

function renderizarListaHabilidadesFicha(
  tipo,
  lista,
  destino,
  idAbrir = null
) {
  destino.replaceChildren();

  const escolhaOcupacao =
    tipo === "ocupacao" &&
    estadoHabilidadesFicha
      .escolhaOcupacaoPendente &&
    lista.length > 1;

  if (escolhaOcupacao) {
    const aviso =
      document.createElement(
        "p"
      );

    aviso.className =
      "aviso-escolha-habilidade-ocupacao";

    aviso.textContent =
      "Escolha uma das Habilidades de Categoria 0. Você pode abrir os cards antes de confirmar.";

    destino.appendChild(
      aviso
    );
  }

  lista.forEach(
    habilidade => {
      destino.appendChild(
        criarCardHabilidadeFicha(
          habilidade,
          tipo,
          {
            aberto:
              habilidade.id ===
                idAbrir,

            mostrarEscolha:
              escolhaOcupacao
          }
        )
      );
    }
  );
}

function renderizarHabilidadesFicha(
  idAbrir = null
) {
  renderizarListaHabilidadesFicha(
    "perfil",
    estadoHabilidadesFicha.perfil,
    listaHabilidadesPerfil,
    idAbrir
  );

  renderizarListaHabilidadesFicha(
    "pessoais",
    estadoHabilidadesFicha.pessoais,
    listaHabilidadesPessoais,
    idAbrir
  );

  renderizarListaHabilidadesFicha(
    "ocupacao",
    estadoHabilidadesFicha.ocupacao,
    listaHabilidadesOcupacao,
    idAbrir
  );
  atualizarBotaoAdicionarHabilidadePessoalFicha();
}


/* Excluir */

function excluirHabilidadeFicha(tipo, id) {
  const listas = {
    perfil:
      estadoHabilidadesFicha.perfil,

    pessoais:
      estadoHabilidadesFicha.pessoais,

    ocupacao:
      estadoHabilidadesFicha.ocupacao
  };

  const lista =
    listas[tipo];

  if (!lista) return;

  const habilidade =
    lista.find(
      item =>
        item.id === id
    );

  if (!habilidade) return;

  if (tipo === "pessoais" && Number(habilidade.categoria) === 1) {
    alert("A Habilidade Pessoal 1 é recebida no NCP 0 e não pode ser excluída.");
    return;
  }

  const nome =
    habilidade.nome.trim() ||
    "esta Habilidade";

  const confirmar =
    window.confirm(
      `Excluir "${nome}"?`
    );

  if (!confirmar) return;

  const novaLista =
    lista.filter(
      item =>
        item.id !== id
    );

  if (tipo === "perfil") {
    estadoHabilidadesFicha.perfil =
      novaLista;
  }

  if (tipo === "pessoais") {
    estadoHabilidadesFicha.pessoais =
      novaLista;
  }

  if (tipo === "ocupacao") {
    estadoHabilidadesFicha.ocupacao =
      novaLista;

    if (
      novaLista.length <= 1
    ) {
      estadoHabilidadesFicha
        .escolhaOcupacaoPendente =
          false;
    }
  }

  renderizarHabilidadesFicha();

  salvarHabilidadesFichaImediatamente()
    .catch(
      () => {
        alert(
          "Não foi possível salvar a exclusão da Habilidade."
        );
      }
    );
}


/* Escolha entre duas Ocupações */

function escolherHabilidadeOcupacaoFicha(
  id
) {
  const habilidade =
    estadoHabilidadesFicha
      .ocupacao
      .find(
        item =>
          item.id === id
      );

  if (!habilidade) return;

  const nomeOcupacao =
    nomeOcupacaoHabilidadeFicha(
      habilidade.origem
    );

  const confirmar =
    window.confirm(
      `Escolher a Habilidade de ${nomeOcupacao}? A outra opção será removida.`
    );

  if (!confirmar) return;

  const estadoAnterior = {
    ocupacao: [
      ...estadoHabilidadesFicha
        .ocupacao
    ],

    escolhaOcupacaoPendente:
      estadoHabilidadesFicha
        .escolhaOcupacaoPendente
  };

  estadoHabilidadesFicha.ocupacao = [
    habilidade
  ];

  estadoHabilidadesFicha
    .escolhaOcupacaoPendente =
      false;

  renderizarHabilidadesFicha();

  salvarHabilidadesFichaImediatamente()
    .catch(
      () => {
        estadoHabilidadesFicha
          .ocupacao =
            estadoAnterior.ocupacao;

        estadoHabilidadesFicha
          .escolhaOcupacaoPendente =
            estadoAnterior
              .escolhaOcupacaoPendente;

        renderizarHabilidadesFicha();

        alert(
          "Não foi possível confirmar a escolha da Habilidade."
        );
      }
    );
}


/* Criar Habilidade Pessoal */

function habilidadePessoalLivreNpcFicha() {
  return tipoFichaCampanhaAtual === "npc" && papelCampanhaFichaAtual === "mestre" && podeEditarFichaAtual;
}
function obterProximaCategoriaPessoal() {
  const categorias =
    estadoHabilidadesFicha
      .pessoais
      .map(
        habilidade =>
          Number(
            habilidade.categoria
          )
      )
      .filter(
        Number.isInteger
      );

  return categorias.length
    ? Math.max(...categorias) + 1
    : 1;
}
function obterBeneficioNovaHabilidadePessoalFicha(categoria) {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;

  let chave = "";

  if (categoria === 2) {
    chave = "evolucao-ou-habilidade-pessoal";
  } else if (categoria === 3) {
    chave = "habilidade-perfil-ou-pessoal";
  } else {
    return null;
  }

  return estadoProgressaoNiveisFicha.beneficiosPendentes.find(item =>
    item.origem === "ncp" &&
    item.nivel <= ncp &&
    item.chave === chave &&
    !beneficioProgressaoResolvidoFicha(item)
  ) || null;
}
function atualizarBotaoAdicionarHabilidadePessoalFicha() {
  if (!botaoAdicionarHabilidadePessoal) return;

  const categoria = obterProximaCategoriaPessoal();
  const beneficio =
    categoria === 1
      ? true
      : obterBeneficioNovaHabilidadePessoalFicha(categoria);

  const disponivel = categoria <= 3 && (Boolean(beneficio) || habilidadePessoalLivreNpcFicha());

  botaoAdicionarHabilidadePessoal.disabled =
    !podeEditarFichaAtual ||
    !disponivel;

  if (!podeEditarFichaAtual) {
    botaoAdicionarHabilidadePessoal.title = "Você não pode editar esta ficha.";
  } else if (categoria > 3) {
    botaoAdicionarHabilidadePessoal.title = "Todas as Habilidades Pessoais disponíveis já foram recebidas.";
  } else if (habilidadePessoalLivreNpcFicha()) {
    botaoAdicionarHabilidadePessoal.title = `Criar Habilidade Pessoal ${categoria} no NPC.`;
  } else if (!beneficio) {
  botaoAdicionarHabilidadePessoal.title = `Nenhum benefício disponível para receber a Habilidade Pessoal ${categoria}.`;
  } else if (categoria === 1) {
    botaoAdicionarHabilidadePessoal.title = "Criar Habilidade Pessoal 1.";
  } else {
    botaoAdicionarHabilidadePessoal.title = `Usar benefício do NCP ${beneficio.nivel} para receber a Habilidade Pessoal ${categoria}.`;
  }
}
function criarHabilidadePessoalFicha() {
  const categoria = obterProximaCategoriaPessoal();

  if (categoria > 3) {
    alert("Não há uma nova Habilidade Pessoal disponível.");
    return;
  }

  let beneficio = null;

  if (categoria > 1 && !habilidadePessoalLivreNpcFicha()) {
    beneficio = obterBeneficioNovaHabilidadePessoalFicha(categoria);

    if (!beneficio) {
      alert("Não há um benefício de progressão disponível para criar esta Habilidade Pessoal.");
      return;
    }
  }

  const progressaoOrigem = beneficio
    ? {
        tipo:beneficio.origem,
        nivel:beneficio.nivel,
        beneficioId:beneficio.id
      }
    : null;

  const habilidade = criarHabilidadePessoalVaziaFicha(
    categoria,
    progressaoOrigem
  );

  estadoHabilidadesFicha.pessoais.push(habilidade);

  renderizarHabilidadesFicha(habilidade.id);

  salvarHabilidadesFichaImediatamente().catch(erro => {
    console.error("Erro ao salvar Habilidade Pessoal:",erro);
  });

  requestAnimationFrame(() => {
    listaHabilidadesPessoais
      .querySelector(`[data-id-habilidade="${habilidade.id}"]`)
      ?.querySelector(".nome-habilidade-ficha")
      ?.focus();
  });
}
botaoAdicionarHabilidadePessoal ?.addEventListener("click", criarHabilidadePessoalFicha);

/* Catálogo de Habilidades */

function obterHabilidadesAdquiridasPorTipo(
  tipo
) {
  if (tipo === "perfil") {
    return estadoHabilidadesFicha.perfil;
  }

  if (tipo === "ocupacao") {
    return estadoHabilidadesFicha.ocupacao;
  }

  return [];
}


function habilidadeCatalogoJaAdquirida(
  tipo,
  habilidade
) {
  const adquiridas =
    obterHabilidadesAdquiridasPorTipo(
      tipo
    );

  return adquiridas.some(
    adquirida => {
      if (
        adquirida.catalogoId &&
        habilidade.catalogoId &&
        adquirida.catalogoId ===
          habilidade.catalogoId
      ) {
        return true;
      }

      const mesmaOrigem =
        adquirida.origem ===
          habilidade.origem;

      const mesmaCategoria =
        Number(
          adquirida.categoria
        ) ===
          Number(
            habilidade.categoria
          );

      if (
        !mesmaOrigem ||
        !mesmaCategoria
      ) {
        return false;
      }

      /*
        Compatibilidade com fichas antigas,
        cuja Categoria 0 ainda não possuía
        catalogoId.
      */

      if (
        Number(
          habilidade.categoria
        ) === 0 &&
        !adquirida.catalogoId
      ) {
        return true;
      }

      const nomeAdquirida =
        normalizarTextoHabilidade(
          adquirida.nome
        );

      const nomeCatalogo =
        normalizarTextoHabilidade(
          habilidade.nome
        );

      return (
        nomeAdquirida &&
        nomeAdquirida ===
          nomeCatalogo
      );
    }
  );
}


function habilidadeCatalogoCompativel(
  tipo,
  habilidade
) {
  if (tipo === "perfil") {
    return (
      habilidade.origem ===
        campoPerfilHabilidadesFicha
          .value
    );
  }

  if (tipo === "ocupacao") {
    const ocupacoesPersonagem = [
      campoOcupacaoHabilidadesFicha
        .value,

      campoOcupacao2HabilidadesFicha
        .value
    ].filter(Boolean);

    return ocupacoesPersonagem.includes(
      habilidade.origem
    );
  }

  return false;
}


function textoIncompatibilidadeHabilidade(
  tipo,
  habilidade
) {
  if (tipo === "perfil") {
    const perfil =
      habilidade.origem
        ? habilidade.origem
            .charAt(0)
            .toUpperCase() +
          habilidade.origem.slice(1)
        : "desconhecido";

    return (
      `Esta Habilidade pertence ao Perfil ${perfil} ` +
      "e não é compatível com o Perfil atual do personagem."
    );
  }

  const ocupacao =
    nomeOcupacaoHabilidadeFicha(
      habilidade.origem
    ) ||
    "esta Ocupação";

  return (
    `Esta Habilidade pertence à Ocupação ${ocupacao} ` +
    "e não é compatível com as Ocupações atuais do personagem."
  );
}


function habilidadeCombinaComPesquisa(
  habilidade,
  pesquisa
) {
  const termo =
    normalizarTextoHabilidade(
      pesquisa
    );

  if (!termo) {
    return true;
  }

  const textoCompleto =
    [
      habilidade.nome,
      habilidade.custo,
      habilidade.acao,
      habilidade.alvo,
      habilidade.alcance,
      habilidade.resistencia,
      habilidade.descricao
    ]
      .map(
        normalizarTextoHabilidade
      )
      .join(" ");

  return textoCompleto.includes(
    termo
  );
}
function copiarHabilidadeDoCatalogo(tipo,habilidade) {
  return {
    catalogoId:habilidade.catalogoId,
    id:["adquirida",tipo,Date.now(),Math.random().toString(36).slice(2,8)].join("-"),
    categoria:habilidade.categoria,
    nivel:Number.isInteger(Number(habilidade.nivel)) ? Number(habilidade.nivel) : 1,
    linhaEvolucao:habilidade.linhaEvolucao || "",
    nome:habilidade.nome,
    custo:habilidade.custo,
    acao:habilidade.acao,
    alvo:habilidade.alvo,
    alcance:habilidade.alcance,
    resistencia:habilidade.resistencia,
    descricao:habilidade.descricao,
    origem:habilidade.origem,
    progressaoOrigem:null,
    evolucoes:[],
    reducoesCusto:[]
  };
}
function beneficioProgressaoJaUsadoFicha(id) {
  return obterTodasHabilidadesFicha().some(habilidade =>
    habilidade.progressaoOrigem?.beneficioId === id ||
    (habilidade.evolucoes || []).some(evolucao =>
      evolucao.beneficioId === id
    ) ||
    (habilidade.reducoesCusto || []).some(reducao =>
      reducao.beneficioId === id
    )
  );
}
function obterBeneficioProgressaoNovaHabilidadeFicha(tipo,habilidade) {
  const origem = tipo === "perfil" ? "ncp" : "neo";
  const nivelAtual = origem === "ncp" ? Number(dadosFichaAtual?.ncp) || 0 : Number(dadosFichaAtual?.neo) || 0;
  const categoria = Number(habilidade.categoria);
  const chaves = tipo === "perfil"
    ? ["habilidade-perfil","evolucao-ou-habilidade-perfil","habilidade-perfil-ou-pessoal"]
    : ["habilidade-ocupacao"];

  return estadoProgressaoNiveisFicha.beneficiosPendentes.find(item => {
    if (item.origem !== origem || item.nivel > nivelAtual || !chaves.includes(item.chave)) return false;
    if (Number.isInteger(item.categoriaMin) && categoria < item.categoriaMin) return false;
    if (Number.isInteger(item.categoriaMax) && categoria > item.categoriaMax) return false;
    return !beneficioProgressaoJaUsadoFicha(item.id);
  }) || null;
}
async function adicionarHabilidadeDoCatalogo(tipo, habilidade) {
  if (habilidadeCatalogoJaAdquirida(tipo, habilidade)) {
    alert("Esta Habilidade já foi adicionada ao personagem.");
    return;
  }

  if (!habilidadeCatalogoCompativel(tipo, habilidade)) {
    alert(textoIncompatibilidadeHabilidade(tipo, habilidade));
    return;
  }

  const novaHabilidade = copiarHabilidadeDoCatalogo(tipo, habilidade);

  const beneficioProgressao = obterBeneficioProgressaoNovaHabilidadeFicha(tipo,novaHabilidade);

  if (beneficioProgressao) {
    novaHabilidade.progressaoOrigem = {
      tipo:beneficioProgressao.origem,
      nivel:beneficioProgressao.nivel,
      beneficioId:beneficioProgressao.id
    };
  }

  if (tipo === "perfil") {
    estadoHabilidadesFicha
      .perfil
      .push(
        novaHabilidade
      );
  }

  if (tipo === "ocupacao") {
    estadoHabilidadesFicha
      .ocupacao
      .push(
        novaHabilidade
      );
  }

  renderizarHabilidadesFicha(
    novaHabilidade.id
  );

  renderizarCatalogoHabilidades();

  try {
    await salvarHabilidadesFichaImediatamente();

  } catch (erro) {
    console.error(
      "Erro ao adicionar Habilidade:",
      erro
    );

    alert(
      "Não foi possível salvar a Habilidade."
    );
  }
}


function criarCardCatalogoHabilidade(
  habilidade
) {
  const tipo =
    tipoCatalogoHabilidadesAberto;

  const adquirida =
    habilidadeCatalogoJaAdquirida(
      tipo,
      habilidade
    );

  const compativel =
    habilidadeCatalogoCompativel(
      tipo,
      habilidade
    );

  const card =
    document.createElement(
      "article"
    );

  card.className =
    "card-catalogo-habilidade";

  const cabecalho =
    document.createElement(
      "div"
    );

  cabecalho.className =
    "cabecalho-card-catalogo-habilidade";

  const categoria =
    document.createElement(
      "span"
    );

  categoria.className =
    "categoria-habilidade-catalogo";

  categoria.textContent =
    String(
      habilidade.categoria
    );

  const nome =
    document.createElement(
      "strong"
    );

  nome.className =
    "nome-habilidade-catalogo";

  nome.textContent =
    habilidade.nome;

  const botaoExpandir =
    document.createElement(
      "button"
    );

  botaoExpandir.type =
    "button";

  botaoExpandir.className =
    "expandir-habilidade-catalogo";

  botaoExpandir.textContent =
    "▶";

  botaoExpandir.setAttribute(
    "aria-label",
    "Abrir Habilidade"
  );

  const botaoAdicionar =
    document.createElement(
      "button"
    );

  botaoAdicionar.type =
    "button";

  botaoAdicionar.className =
    "adicionar-habilidade-catalogo";

  if (adquirida) {
    botaoAdicionar.classList.add(
      "ja-adicionada"
    );

    botaoAdicionar.textContent =
      "✓";

    botaoAdicionar.title =
      "Habilidade já adicionada";

  } else {
    botaoAdicionar.textContent =
      "+";

    if (!compativel) {
      botaoAdicionar.classList.add(
        "incompativel"
      );

      botaoAdicionar.setAttribute(
        "aria-disabled",
        "true"
      );

      botaoAdicionar.title =
        "Habilidade incompatível";
    }
  }

  cabecalho.append(
    categoria,
    nome,
    botaoExpandir,
    botaoAdicionar
  );

  /* Conteúdo expandido */

  const conteudo =
    document.createElement(
      "div"
    );

  conteudo.className =
    "conteudo-card-catalogo-habilidade";

  conteudo.hidden = true;

  conteudo.innerHTML = `
    <div class="linha-tripla-habilidade">

      <label>
        <span>CUSTO</span>
        <textarea
          rows="1"
          readonly
          data-campo-catalogo="custo"
        ></textarea>
      </label>

      <label>
        <span>AÇÃO</span>
        <textarea
          rows="1"
          readonly
          data-campo-catalogo="acao"
        ></textarea>
      </label>

      <label>
        <span>ALVO</span>
        <textarea
          rows="1"
          readonly
          data-campo-catalogo="alvo"
        ></textarea>
      </label>

      <label>
        <span>ALCANCE</span>
        <textarea
          rows="1"
          readonly
          data-campo-catalogo="alcance"
        ></textarea>
      </label>

    </div>

    <label class="campo-largo-habilidade">
      <span>RESISTÊNCIA</span>

      <textarea
        rows="1"
        readonly
        data-campo-catalogo="resistencia"
      ></textarea>
    </label>

    <label class="campo-largo-habilidade">
      <span>DESCRIÇÃO</span>

      <textarea
        class="descricao-habilidade-catalogo"
        rows="3"
        readonly
        data-campo-catalogo="descricao"
      ></textarea>
    </label>
  `;

  conteudo
    .querySelectorAll(
      "[data-campo-catalogo]"
    )
    .forEach(
      campo => {
        const chave =
          campo.dataset
            .campoCatalogo;

        campo.value =
          habilidade[chave] || "";
      }
    );

  /* Abrir e fechar */

  botaoExpandir.addEventListener(
    "click",
    () => {
      const abrir =
        conteudo.hidden;

      conteudo.hidden =
        !abrir;

      card.classList.toggle(
        "aberta",
        abrir
      );

      if (abrir) {
        requestAnimationFrame(
          () => {
            conteudo
              .querySelectorAll(
                "textarea"
              )
              .forEach(
                ajustarAlturaCampoHabilidade
              );
          }
        );
      }
    }
  );


  /* Adicionar */

  botaoAdicionar.addEventListener(
    "click",
    () => {
      if (adquirida) {
        alert(
          "Esta Habilidade já foi adicionada ao personagem."
        );

        return;
      }

      if (!compativel) {
        alert(
          textoIncompatibilidadeHabilidade(
            tipo,
            habilidade
          )
        );

        return;
      }

      adicionarHabilidadeDoCatalogo(
        tipo,
        habilidade
      );
    }
  );

  card.append(
    cabecalho,
    conteudo
  );

  return card;
}


function obterHabilidadesCatalogoAtual() {
  if (
    tipoCatalogoHabilidadesAberto ===
      "perfil"
  ) {
    return (
      catalogoCompletoHabilidadesSistema
        .perfis[
          perfilCatalogoHabilidadesAtivo
        ] ||
      []
    ).filter(
      habilidade =>
        Number(habilidade.nivel) === 1 &&
        Boolean(habilidade.nome?.trim())
    );
  }

  if (
    tipoCatalogoHabilidadesAberto ===
      "ocupacao"
  ) {
    return (
      catalogoCompletoHabilidadesSistema
        .ocupacoes[
          ocupacaoCatalogoHabilidades
            .value
        ] ||
      []
    );
  }

  return [];
}


function renderizarCatalogoHabilidades() {
  if (
    !tipoCatalogoHabilidadesAberto
  ) {
    return;
  }

  const pesquisa =
    pesquisaCatalogoHabilidades
      .value;

  const habilidades =
    obterHabilidadesCatalogoAtual()
      .filter(
        habilidade =>
          habilidadeCombinaComPesquisa(
            habilidade,
            pesquisa
          )
      );

  listaCatalogoHabilidades
    .replaceChildren();

  if (!habilidades.length) {
    const aviso =
      document.createElement(
        "p"
      );

    aviso.className =
      "catalogo-habilidades-vazio";

    aviso.textContent =
      pesquisa
        ? "Nenhuma Habilidade encontrada."
        : "Nenhuma Habilidade disponível.";

    listaCatalogoHabilidades
      .appendChild(
        aviso
      );

    return;
  }

  const fragmento =
    document.createDocumentFragment();

  habilidades.forEach(
    habilidade => {
      fragmento.appendChild(
        criarCardCatalogoHabilidade(
          habilidade
        )
      );
    }
  );

  listaCatalogoHabilidades
    .appendChild(
      fragmento
    );
}


function preencherSelectOcupacoesCatalogo() {
  ocupacaoCatalogoHabilidades
    .replaceChildren();

  const ocupacoesCatalogo =
    Object.keys(
      catalogoCompletoHabilidadesSistema
        .ocupacoes
    );

  ocupacoesCatalogo.forEach(
    id => {
      const opcao =
        document.createElement(
          "option"
        );

      opcao.value =
        id;

      opcao.textContent =
        nomeOcupacaoHabilidadeFicha(
          id
        );

      ocupacaoCatalogoHabilidades
        .appendChild(
          opcao
        );
    }
  );

  const ocupacoesPersonagem = [
    campoOcupacaoHabilidadesFicha
      .value,

    campoOcupacao2HabilidadesFicha
      .value
  ].filter(Boolean);

  const primeiraCompativel =
    ocupacoesPersonagem.find(
      id =>
        ocupacoesCatalogo.includes(
          id
        )
    );

  ocupacaoCatalogoHabilidades.value =
    primeiraCompativel ||
    ocupacoesCatalogo[0] ||
    "";
}

function atualizarMenuPerfisCatalogo() {
  botoesPerfisCatalogoHabilidades
    .forEach(
      botao => {
        botao.classList.toggle(
          "ativa",
          botao.dataset
            .perfilCatalogo ===
              perfilCatalogoHabilidadesAtivo
        );
      }
    );
}


function abrirCatalogoHabilidades(
  tipo
) {
  tipoCatalogoHabilidadesAberto =
    tipo;

  pesquisaCatalogoHabilidades.value =
    "";

  fundoCatalogoHabilidades.hidden =
    false;

  document.body.classList.add(
    "catalogo-habilidades-aberto"
  );

  if (tipo === "perfil") {
    menuPerfisCatalogoHabilidades.hidden =
      false;

    menuOcupacoesCatalogoHabilidades.hidden =
      true;

    perfilCatalogoHabilidadesAtivo =
      campoPerfilHabilidadesFicha
        .value ||
      "adaptativo";

    atualizarMenuPerfisCatalogo();

  } else {
    menuPerfisCatalogoHabilidades.hidden =
      true;

    menuOcupacoesCatalogoHabilidades.hidden =
      false;

    preencherSelectOcupacoesCatalogo();
  }

  renderizarCatalogoHabilidades();

  requestAnimationFrame(
    () => {
      pesquisaCatalogoHabilidades
        .focus();
    }
  );
}


function fecharCatalogoHabilidadesFicha() {
  fundoCatalogoHabilidades.hidden =
    true;

  tipoCatalogoHabilidadesAberto =
    null;

  document.body.classList.remove(
    "catalogo-habilidades-aberto"
  );
}


botaoAdicionarHabilidadePerfil
  ?.addEventListener(
    "click",
    () => {
      abrirCatalogoHabilidades(
        "perfil"
      );
    }
  );


botaoAdicionarHabilidadeOcupacao ?.addEventListener("click", () => {
  abrirCatalogoHabilidades("ocupacao");
});


fecharCatalogoHabilidades
  ?.addEventListener(
    "click",
    fecharCatalogoHabilidadesFicha
  );


fundoCatalogoHabilidades
  ?.addEventListener(
    "click",
    evento => {
      if (
        evento.target ===
          fundoCatalogoHabilidades
      ) {
        fecharCatalogoHabilidadesFicha();
      }
    }
  );


document.addEventListener(
  "keydown",
  evento => {
    if (
      evento.key === "Escape" &&
      !fundoCatalogoHabilidades.hidden
    ) {
      fecharCatalogoHabilidadesFicha();
    }
  }
);


pesquisaCatalogoHabilidades
  ?.addEventListener(
    "input",
    renderizarCatalogoHabilidades
  );


botoesPerfisCatalogoHabilidades.forEach(botao => {
  botao.addEventListener("click", () => {
    perfilCatalogoHabilidadesAtivo = botao.dataset.perfilCatalogo;

    atualizarMenuPerfisCatalogo();
    renderizarCatalogoHabilidades();
  });
});

ocupacaoCatalogoHabilidades ?.addEventListener("change", renderizarCatalogoHabilidades);

function preencherAcoesAntigasHabilidadesFicha() {
  let alterou = false;

  const procurarNoCatalogo = (habilidade,tipo) => {
    const grupos =
      tipo === "perfil"
        ? catalogoCompletoHabilidadesSistema.perfis
        : catalogoCompletoHabilidadesSistema.ocupacoes;

    const habilidades =
      Object.values(grupos).flat();

    return habilidades.find(item =>
      habilidade.catalogoId &&
      habilidade.catalogoId === item.catalogoId
    ) || habilidades.find(item =>
      item.origem === habilidade.origem &&
      Number(item.categoria) === Number(habilidade.categoria) &&
      normalizarTextoHabilidade(item.nome) === normalizarTextoHabilidade(habilidade.nome)
    );
  };

  [
    ["perfil",estadoHabilidadesFicha.perfil],
    ["ocupacao",estadoHabilidadesFicha.ocupacao]
  ].forEach(([tipo,lista]) => {
    lista.forEach(habilidade => {
      if (habilidade.acao) return;

      const habilidadeSistema =
        procurarNoCatalogo(
          habilidade,
          tipo
        );

      if (!habilidadeSistema?.acao) return;

      habilidade.acao =
        habilidadeSistema.acao;

      alterou = true;
    });
  });

  return alterou;
}

/* Preencher a aba */

async function preencherHabilidadesFicha(ficha) {
  await promessaOcupacoesFicha;
  await promessaCatalogoHabilidadesSistema;

  await preencherCabecalhoHabilidadesFicha(ficha);

  const salvo = normalizarEstadoHabilidadesFicha(ficha.habilidades);

  if (salvo.inicializadas) {
    estadoHabilidadesFicha = salvo;

    const acoesAtualizadas = preencherAcoesAntigasHabilidadesFicha();
    const pessoalUmCriada = garantirHabilidadePessoalUmFicha();

    if ((acoesAtualizadas || pessoalUmCriada) && podeEditarFichaAtual) {
      try {
        await salvarHabilidadesFichaImediatamente();
      } catch (erro) {
        console.error("Não foi possível atualizar as Habilidades antigas:",erro);
      }
    }

  } else {
    estadoHabilidadesFicha = await criarEstadoInicialHabilidadesFicha(ficha);

    try {
      await salvarHabilidadesFichaImediatamente();

    } catch (erro) {
      console.error("Não foi possível salvar a inicialização das Habilidades:", erro);
    }
  }

  const evolucoesAjustadas = sincronizarEvolucoesPessoaisComNcp(Number(ficha.ncp) || 0);

  if (evolucoesAjustadas > 0 && podeEditarFichaAtual) {
    try {
      await salvarHabilidadesFichaImediatamente();
    } catch (erro) {
      console.error("Não foi possível sincronizar as evoluções pessoais com o NCP:",erro);
    }
  }

  renderizarHabilidadesFicha();
}


/* Sincronização com Informações e Painel Principal */

campoPerfilHabilidadesFicha ?.addEventListener("change", () => {
  campoPerfilFicha.value = campoPerfilHabilidadesFicha.value;
  salvarInformacoesFicha();
});

campoOcupacaoHabilidadesFicha ?.addEventListener("change", () => {
  const novaOcupacao = campoOcupacaoHabilidadesFicha.value;
  campoOcupacao1Ficha.value = novaOcupacao;

  if (novaOcupacao && campoOcupacao2Ficha.value === novaOcupacao) {
    campoOcupacao2Ficha.value = "";
    campoOcupacao2HabilidadesFicha.value = "";
  }
  
  salvarInformacoesFicha();
});

campoOcupacao2HabilidadesFicha
  ?.addEventListener(
    "change",
    () => {
      const novaOcupacao =
        campoOcupacao2HabilidadesFicha
          .value;

      if (
        novaOcupacao &&
        novaOcupacao ===
          campoOcupacao1Ficha.value
      ) {
        campoOcupacao2HabilidadesFicha.value =
          "";

        campoOcupacao2Ficha.value =
          "";

      } else {
        campoOcupacao2Ficha.value =
          novaOcupacao;
      }

      salvarInformacoesFicha();
    }
  );

campoNivelPerfilHabilidadesFicha ?.addEventListener("change", () => {

  if (!podeAlterarNiveisFicha) {
    restaurarCamposNiveisFicha();
    return;
  }

  const campoNcp = document.getElementById("ncp-ficha");

  if (!campoNcp) return;
  
  campoNcp.value = campoNivelPerfilHabilidadesFicha.value;

  campoNcp.dispatchEvent(new Event("change"));
});

campoNivelOcupacaoHabilidadesFicha ?.addEventListener("change", () => {

  if (!podeAlterarNiveisFicha) {
    restaurarCamposNiveisFicha();
    return;
  }

  const campoNeo = document.getElementById("neo-ficha");

  if (!campoNeo) return;

  campoNeo.value = campoNivelOcupacaoHabilidadesFicha.value;

  campoNeo.dispatchEvent(new Event("change"));
});

campoPerfilFicha.addEventListener(
  "change",
  () => {
    campoPerfilHabilidadesFicha.value =
      campoPerfilFicha.value;
  }
);

campoOcupacao1Ficha.addEventListener(
  "change",
  sincronizarCabecalhoHabilidadesComFicha
);

campoOcupacao2Ficha.addEventListener(
  "change",
  sincronizarCabecalhoHabilidadesComFicha
);
document
  .getElementById(
    "ncp-ficha"
  )
  ?.addEventListener(
    "change",
    evento => {
      campoNivelPerfilHabilidadesFicha.value =
        evento.target.value;
    }
  );

document.getElementById("neo-ficha")?.addEventListener("change", evento => {
  campoNivelOcupacaoHabilidadesFicha.value = evento.target.value;
});

/* Inventário */
const listaInventarioFicha = document.getElementById("lista-inventario-ficha");
const contadorCargaFicha = document.getElementById("contador-carga-ficha");
const creditoInventarioFicha = document.getElementById("credito-inventario-ficha");
const botaoAdicionarItemFicha = document.getElementById("adicionar-item-ficha");
const botaoCriarItemFicha = document.getElementById("criar-item-ficha");
const criadorItemFicha = document.getElementById("criador-item-ficha");
const nomeCriarItemFicha = document.getElementById("nome-criar-item-ficha");
const pesoCriarItemFicha = document.getElementById("peso-criar-item-ficha");
const custoPcCriarItemFicha = document.getElementById("custo-pc-criar-item-ficha");
const custoCreditoCriarItemFicha = document.getElementById("custo-credito-criar-item-ficha");
const descricaoCriarItemFicha = document.getElementById("descricao-criar-item-ficha");
const confirmarCriarItemFicha = document.getElementById("confirmar-criar-item-ficha");
const fundoCatalogoItensFicha = document.getElementById("fundo-catalogo-itens");
const fecharCatalogoItensFicha = document.getElementById("fechar-catalogo-itens");
const pesquisaCatalogoItensFicha = document.getElementById("pesquisa-catalogo-itens");
const creditoCatalogoItensFicha = document.getElementById("credito-catalogo-itens");
const listaCatalogoItensFicha = document.getElementById("lista-catalogo-itens");
let inventarioFicha = [];
let catalogoItensFicha = [];
let custosCreditoItensFicha = {};
let capacidadeCargaMaximaFicha = 0;
let filaSalvamentoInventarioFicha = Promise.resolve();
let timerSalvamentoInventarioFicha = null;
let operacaoInventarioFichaEmAndamento = false;
function formatarNumeroInventarioFicha(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "0";
  return new Intl.NumberFormat("pt-BR",{minimumFractionDigits: 0,maximumFractionDigits: 2}).format(numero);
}
function formatarCreditoInventarioFicha(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "0";
  return new Intl.NumberFormat("pt-BR",{minimumFractionDigits: 0,maximumFractionDigits: 2}).format(numero);
}
function normalizarNomeItemFicha(nome) {
  return String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s*[—–-]\s*\d+\s+balas?\s*$/i,"").replace(/[^a-z0-9]+/g," ").trim();
}
function criarIdItemFicha(nome,categoria = "item") {
  return `${categoria}-${normalizarNomeItemFicha(nome).replace(/\s+/g,"-")}`;
}
function extrairNumeroItemFicha(texto) {
  const resultado = String(texto || "").match(/-?\d+(?:[.,]\d+)?/);
  return resultado ? Number(resultado[0].replace(",",".")) : NaN;
}
function extrairCreditoItemFicha(texto) {
  const valor = String(texto || "").replace(/[^\d,.-]/g,"").replace(/\./g,"").replace(",",".");
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}
function extrairTextoComQuebrasItemFicha(celula) {
  if (!celula) return "";
  const copia = celula.cloneNode(true);
  copia.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
  return copia.textContent.replace(/[ \t]+\n/g,"\n").replace(/\n[ \t]+/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}
function obterCreditoAtualInventarioFicha() {
  const campo = document.getElementById("credito-ficha");
  const creditoCampo = Number(campo?.value);
  if (Number.isFinite(creditoCampo)) return creditoCampo;
  const creditoSalvo = Number(dadosFichaAtual?.credito);
  return Number.isFinite(creditoSalvo) ? creditoSalvo : 0;
}
function definirCreditoAtualInventarioFicha(valor) {
  const credito = Math.round(Number(valor) * 100) / 100;
  const campo = document.getElementById("credito-ficha");
  if (campo) campo.value = credito;
  if (dadosFichaAtual) dadosFichaAtual.credito = credito;
  atualizarCreditoInventarioFicha();
}
function atualizarCreditoInventarioFicha() {
  const credito = obterCreditoAtualInventarioFicha();
  if (creditoInventarioFicha) creditoInventarioFicha.textContent = `R$ ${formatarCreditoInventarioFicha(credito)}`;
  if (creditoCatalogoItensFicha) creditoCatalogoItensFicha.textContent = `R$ ${formatarCreditoInventarioFicha(credito)}`;
}
function obterPesoAtualInventarioFicha() {
  return inventarioFicha.reduce((total,item) => {
    const peso = Number(item.peso);
    return total + (Number.isFinite(peso) ? peso : 0);
  },0);
}
function obterCustoFinalItemFicha(item) {
  const custoFinal = Number(item.custoFinal);
  if (Number.isFinite(custoFinal)) return custoFinal;
  const custoBase = Number(item.custoBase);
  if (Number.isFinite(custoBase)) return custoBase;
  const custo = Number(item.custo);
  return Number.isFinite(custo) ? custo : 0;
}
function obterCustoCreditoItemFicha(item) {
  const custoSalvo = Number(item.custoCredito);

  if (Number.isFinite(custoSalvo)) {
    return custoSalvo;
  }

  const itemOriginalCatalogo =
    catalogoItensFicha.find(
      itemCatalogo =>
        itemCatalogo.id === item.id
    );

  const nomeOriginal =
    itemOriginalCatalogo?.nome ||
    item.nome;

  const custoSistema =
    custosCreditoItensFicha[
      normalizarNomeItemFicha(nomeOriginal)
    ];

  return Number.isFinite(custoSistema)
    ? custoSistema
    : null;
}
function atualizarContadorCargaFicha() {
  if (!contadorCargaFicha) return;
  const pesoAtual = obterPesoAtualInventarioFicha();
  contadorCargaFicha.textContent = `${formatarNumeroInventarioFicha(pesoAtual)} / ${formatarNumeroInventarioFicha(capacidadeCargaMaximaFicha)}`;
  aplicarPenalidadeCargaDeslocamentoFicha();
}
function ajustarAlturaDescricaoItemFicha(campo) {
  campo.style.height = "auto";
  campo.style.height = `${Math.max(65,campo.scrollHeight)}px`;
}
async function carregarCatalogoItensFicha() {
  try {
    const resposta = await fetch("index-sistema.html");
    if (!resposta.ok) throw new Error("Não foi possível abrir index-sistema.html.");
    const html = await resposta.text();
    const documento = new DOMParser().parseFromString(html,"text/html");
    const tabelaCredito = documento.querySelector(".tabela-credito-itens");
    const custosCredito = {};
    tabelaCredito?.querySelectorAll("tbody tr").forEach(linha => {
      const celulas = linha.querySelectorAll("td");
      const nome = celulas[0]?.textContent.trim() || "";
      const custo = extrairCreditoItemFicha(celulas[1]?.textContent);
      if (!nome || custo === null) return;
      custosCredito[normalizarNomeItemFicha(nome)] = custo;
    });
    custosCreditoItensFicha = custosCredito;
    const itens = [];
    documento.querySelectorAll(".tabela-itens").forEach(tabela => {
      const areaTabela = tabela.closest(".area-tabela-itens");
      let tituloAnterior = areaTabela?.previousElementSibling || null;
      while (tituloAnterior && tituloAnterior.tagName !== "H3") tituloAnterior = tituloAnterior.previousElementSibling;
      const titulo = normalizarNomeItemFicha(tituloAnterior?.textContent);
      const categoria = titulo.includes("especiais") ? "especial" : "comum";
      tabela.querySelectorAll("tbody tr").forEach(linha => {
        const celulas = linha.querySelectorAll("td");
        if (celulas.length < 4) return;
        const nome = celulas[0]?.textContent.trim() || "";
        const descricao = extrairTextoComQuebrasItemFicha(celulas[1]);
        const peso = extrairNumeroItemFicha(celulas[2]?.textContent);
        const custoPc = extrairNumeroItemFicha(celulas[3]?.textContent);
        const compatibilidadeTexto = celulas[4]?.textContent.trim() || "";
        if (!nome || !Number.isFinite(peso) || !Number.isFinite(custoPc)) return;
        const compatibilidades = compatibilidadeTexto && compatibilidadeTexto !== "-" ? compatibilidadeTexto.split(",").map(valor => valor.trim()).filter(Boolean) : [];
        itens.push({
          id: criarIdItemFicha(nome,categoria),
          nome: nome,
          descricao: descricao,
          peso: peso,
          custo: custoPc,
          custoBase: custoPc,
          custoFinal: custoPc,
          custoCredito: custosCredito[normalizarNomeItemFicha(nome)] ?? null,
          compatibilidades: compatibilidades,
          categoria: categoria,
          personalizado: false
        });
      });
    });
    catalogoItensFicha = itens;
    return true;
  } catch (erro) {
    console.error("Erro ao carregar catálogo de Itens:",erro);
    catalogoItensFicha = [];
    custosCreditoItensFicha = {};
    return false;
  }
}
const promessaCatalogoItensFicha = carregarCatalogoItensFicha();
function salvarInventarioFichaAgora() {
  if (!podeEditarFichaAtual) return Promise.resolve();
  if (dadosFichaAtual) dadosFichaAtual.inventario = inventarioFicha.map(item => ({...item}));
  if (previewLocal || !auth.currentUser || !idFicha) return Promise.resolve();
  const inventarioParaSalvar = inventarioFicha.map(item => ({...item}));
  filaSalvamentoInventarioFicha = filaSalvamentoInventarioFicha.catch(() => {}).then(async () => {
    await db.collection("fichas").doc(idFicha).update({
      inventario: inventarioParaSalvar,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
  return filaSalvamentoInventarioFicha.catch(erro => {
    console.error("Erro ao salvar Inventário:",erro);
    throw erro;
  });
}
function agendarSalvamentoInventarioFicha() {
  clearTimeout(timerSalvamentoInventarioFicha);
  timerSalvamentoInventarioFicha = setTimeout(() => {
    timerSalvamentoInventarioFicha = null;
    salvarInventarioFichaAgora().catch(erro => {
      console.error("Falha ao salvar alterações do Inventário:",erro);
      alert(`Não foi possível salvar o Inventário. Erro: ${erro?.code || erro?.message || "desconhecido"}`);
    });
  },400);
}
function criarCardItemFicha(item) {
  const card = document.createElement("article");
  card.className = "card-item-ficha";
  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-card-item-ficha";
  const nome = document.createElement("input");
  nome.type = "text";
  nome.className = "nome-item-ficha";
  nome.value = item.nome || "Item";
  nome.maxLength = 100;
  nome.readOnly = !podeEditarFichaAtual;
  nome.title = podeEditarFichaAtual ? "Clique para alterar o nome do Item" : "Somente o dono da ficha ou o Mestre da campanha pode alterar este Item";
  const peso = document.createElement("span");
  peso.className = "dado-item-ficha peso-item-ficha";
  peso.textContent = `Peso: ${formatarNumeroInventarioFicha(item.peso)}`;
  const custo = document.createElement("span");
  custo.className = "dado-item-ficha custo-item-ficha";
  const custoCredito = obterCustoCreditoItemFicha(item);
  custo.textContent = `Custo: ${formatarNumeroInventarioFicha(obterCustoFinalItemFicha(item))} PC / R$ ${custoCredito === null ? "—" : formatarCreditoInventarioFicha(custoCredito)}`;
  const botaoExpandir = document.createElement("button");
  botaoExpandir.type = "button";
  botaoExpandir.className = "expandir-item-ficha";
  botaoExpandir.textContent = "▶";
  botaoExpandir.setAttribute("aria-label","Expandir Item");
  const botaoExcluir = document.createElement("button");
  botaoExcluir.type = "button";
  botaoExcluir.className = "excluir-item-ficha";
  botaoExcluir.textContent = "🗑";
  botaoExcluir.setAttribute("aria-label","Excluir Item");
  botaoExcluir.title = "Excluir Item";
  botaoExcluir.addEventListener("click",async () => {
    if (operacaoInventarioFichaEmAndamento) return;
    const confirmarExclusao = confirm(`Excluir "${item.nome || "Item"}" do Inventário?`);
    if (!confirmarExclusao) return;
    const indice = inventarioFicha.indexOf(item);
    if (indice < 0) return;
    const inventarioAnterior = inventarioFicha.map(itemAnterior => ({...itemAnterior}));
    operacaoInventarioFichaEmAndamento = true;
    inventarioFicha.splice(indice,1);
    renderizarInventarioFicha();
    try {
      await salvarInventarioFichaAgora();
    } catch (erro) {
      console.error("Erro ao excluir Item:",erro);
      inventarioFicha = inventarioAnterior;
      renderizarInventarioFicha();
      alert("Não foi possível excluir o Item.");
    } finally {
      operacaoInventarioFichaEmAndamento = false;
    }
  });
  const conteudo = document.createElement("div");
  conteudo.className = "conteudo-card-item-ficha";
  conteudo.hidden = true;
  const valoresEditaveis = document.createElement("div");
  valoresEditaveis.className = "valores-editaveis-item-ficha";
  const campoPeso = document.createElement("label");
  campoPeso.className = "campo-valor-item-ficha";
  const tituloPeso = document.createElement("span");
  tituloPeso.textContent = "PESO";
  const inputPeso = document.createElement("input");
  inputPeso.type = "number";
  inputPeso.step = "0.1";
  inputPeso.value = Number.isFinite(Number(item.peso)) ? Number(item.peso) : "";
  campoPeso.append(tituloPeso,inputPeso);
  const campoCustoPc = document.createElement("label");
  campoCustoPc.className = "campo-valor-item-ficha";
  const tituloCustoPc = document.createElement("span");
  tituloCustoPc.textContent = "CUSTO EM PC";
  const inputCustoPc = document.createElement("input");
  inputCustoPc.type = "number";
  inputCustoPc.min = "0";
  inputCustoPc.step = "1";
  inputCustoPc.value = obterCustoFinalItemFicha(item);
  campoCustoPc.append(tituloCustoPc,inputCustoPc);
  const campoCustoCredito = document.createElement("label");
  campoCustoCredito.className = "campo-valor-item-ficha";
  const tituloCustoCredito = document.createElement("span");
  tituloCustoCredito.textContent = "CUSTO EM R$";
  const inputCustoCredito = document.createElement("input");
  inputCustoCredito.type = "number";
  inputCustoCredito.min = "0";
  inputCustoCredito.step = "0.01";
  inputCustoCredito.value = custoCredito === null ? "" : custoCredito;
  campoCustoCredito.append(tituloCustoCredito,inputCustoCredito);
  valoresEditaveis.append(campoPeso,campoCustoPc,campoCustoCredito);
  const campoDescricao = document.createElement("label");
  campoDescricao.className = "campo-descricao-item-ficha";
  const tituloDescricao = document.createElement("span");
  tituloDescricao.textContent = "DESCRIÇÃO";
  const descricao = document.createElement("textarea");
  descricao.className = "descricao-item-ficha";
  descricao.rows = 3;
  descricao.placeholder = "Descrição do Item...";
  descricao.value = typeof item.descricao === "string" ? item.descricao : "";
  inputPeso.addEventListener("change",() => {
    const novoPeso = Number(inputPeso.value);
    if (!Number.isFinite(novoPeso)) {
      inputPeso.value = item.peso;
      return;
    }
    item.peso = novoPeso;
    peso.textContent = `Peso: ${formatarNumeroInventarioFicha(novoPeso)}`;
    atualizarContadorCargaFicha();
    agendarSalvamentoInventarioFicha();
  });
  inputCustoPc.addEventListener("change",() => {
    const novoCustoPc = Number(inputCustoPc.value);
    if (!Number.isFinite(novoCustoPc) || novoCustoPc < 0) {
      inputCustoPc.value = obterCustoFinalItemFicha(item);
      return;
    }
    item.custo = novoCustoPc;
    item.custoBase = novoCustoPc;
    item.custoFinal = novoCustoPc;
    const creditoAtualItem = obterCustoCreditoItemFicha(item);
    custo.textContent = `Custo: ${formatarNumeroInventarioFicha(novoCustoPc)} PC / R$ ${creditoAtualItem === null ? "—" : formatarCreditoInventarioFicha(creditoAtualItem)}`;
    agendarSalvamentoInventarioFicha();
  });
  inputCustoCredito.addEventListener("change",() => {
    if (inputCustoCredito.value.trim() === "") {
      item.custoCredito = null;
      custo.textContent = `Custo: ${formatarNumeroInventarioFicha(obterCustoFinalItemFicha(item))} PC / R$ —`;
      agendarSalvamentoInventarioFicha();
      return;
    }
    const novoCustoCredito = Number(inputCustoCredito.value);
    if (!Number.isFinite(novoCustoCredito) || novoCustoCredito < 0) {
      const creditoAnterior = obterCustoCreditoItemFicha(item);
      inputCustoCredito.value = creditoAnterior === null ? "" : creditoAnterior;
      return;
    }
    item.custoCredito = novoCustoCredito;
    custo.textContent = `Custo: ${formatarNumeroInventarioFicha(obterCustoFinalItemFicha(item))} PC / R$ ${formatarCreditoInventarioFicha(novoCustoCredito)}`;
    agendarSalvamentoInventarioFicha();
  });
  descricao.addEventListener("input",() => {
    item.descricao = descricao.value;
    ajustarAlturaDescricaoItemFicha(descricao);
    agendarSalvamentoInventarioFicha();
  });
  nome.addEventListener("input",() => {
    if (!podeEditarFichaAtual) return;

    item.nome = nome.value;

    agendarSalvamentoInventarioFicha();
  });
  nome.addEventListener("change",() => {
    if (!podeEditarFichaAtual) return;

    const novoNome = nome.value.trim();

    if (!novoNome) {
      nome.value = item.nome || "Item";
      return;
    }

    item.nome = novoNome;
    nome.value = novoNome;

    agendarSalvamentoInventarioFicha();
  });
  botaoExpandir.addEventListener("click",() => {
    const abrir = conteudo.hidden;
    conteudo.hidden = !abrir;
    card.classList.toggle("aberto",abrir);
    if (abrir) requestAnimationFrame(() => ajustarAlturaDescricaoItemFicha(descricao));
  });
  campoDescricao.append(tituloDescricao,descricao);
  conteudo.append(valoresEditaveis,campoDescricao);
  cabecalho.append(nome,peso,custo,botaoExpandir,botaoExcluir);
  card.append(cabecalho,conteudo);
  return card;
}
function renderizarInventarioFicha() {
  if (!listaInventarioFicha) return;
  listaInventarioFicha.replaceChildren();
  atualizarContadorCargaFicha();
  atualizarCreditoInventarioFicha();
  if (inventarioFicha.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "inventario-ficha-vazio";
    vazio.textContent = "Nenhum Item no Inventário.";
    listaInventarioFicha.appendChild(vazio);
    return;
  }
  const fragmento = document.createDocumentFragment();
  inventarioFicha.forEach(item => fragmento.appendChild(criarCardItemFicha(item)));
  listaInventarioFicha.appendChild(fragmento);
}
function itemCatalogoCorrespondePesquisaFicha(item,pesquisa) {
  const termo = normalizarNomeItemFicha(pesquisa);
  if (!termo) return true;
  const texto = normalizarNomeItemFicha(`${item.nome} ${item.descricao} ${item.categoria}`);
  return texto.includes(termo);
}
function criarCardCatalogoItemFicha(item) {
  const card = document.createElement("article");
  card.className = "card-catalogo-item-ficha";
  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-card-catalogo-item-ficha";
  const informacoes = document.createElement("div");
  informacoes.className = "informacoes-catalogo-item-ficha";
  const nome = document.createElement("strong");
  nome.className = "nome-catalogo-item-ficha";
  nome.textContent = item.nome;
  const dados = document.createElement("div");
  dados.className = "dados-catalogo-item-ficha";
  const peso = document.createElement("span");
  peso.textContent = `Peso: ${formatarNumeroInventarioFicha(item.peso)}`;
  const custo = document.createElement("span");
  const custoCredito = obterCustoCreditoItemFicha(item);
  custo.textContent = `Custo: ${formatarNumeroInventarioFicha(item.custoFinal)} PC / R$ ${custoCredito === null ? "—" : formatarCreditoInventarioFicha(custoCredito)}`;
  dados.append(peso,custo);
  informacoes.append(nome,dados);
  const botaoExpandir = document.createElement("button");
  botaoExpandir.type = "button";
  botaoExpandir.className = "expandir-catalogo-item-ficha";
  botaoExpandir.textContent = "▶";
  botaoExpandir.setAttribute("aria-label","Abrir Item");
  const botaoAdicionar = document.createElement("button");
  botaoAdicionar.type = "button";
  botaoAdicionar.className = "adicionar-catalogo-item-ficha";
  botaoAdicionar.textContent = "+";
  const creditoAtual = obterCreditoAtualInventarioFicha();
  const possuiPreco = custoCredito !== null;
  const possuiCredito = possuiPreco && creditoAtual >= custoCredito;
  if (!possuiPreco || !possuiCredito) {
    botaoAdicionar.classList.add("indisponivel");
    botaoAdicionar.setAttribute("aria-disabled","true");
  }
  const conteudo = document.createElement("div");
  conteudo.className = "conteudo-catalogo-item-ficha";
  conteudo.hidden = true;
  const tituloDescricao = document.createElement("span");
  tituloDescricao.textContent = "DESCRIÇÃO";
  const descricao = document.createElement("textarea");
  descricao.rows = 3;
  descricao.readOnly = true;
  descricao.value = item.descricao || "";
  conteudo.append(tituloDescricao,descricao);
  botaoExpandir.addEventListener("click",() => {
    const abrir = conteudo.hidden;
    conteudo.hidden = !abrir;
    card.classList.toggle("aberto",abrir);
    if (abrir) requestAnimationFrame(() => ajustarAlturaDescricaoItemFicha(descricao));
  });
  botaoAdicionar.addEventListener("click",async () => {
    if (!possuiPreco) {
      alert("Este Item não possui Custo em Crédito definido no Sistema.");
      return;
    }
    if (obterCreditoAtualInventarioFicha() < custoCredito) {
      alert("Você não possui Crédito suficiente para adquirir este Item.");
      return;
    }
    await adicionarItemAoInventarioFicha({
      ...item,
      custoCredito: custoCredito
    },custoCredito);
  });
  cabecalho.append(informacoes,botaoExpandir,botaoAdicionar);
  card.append(cabecalho,conteudo);
  return card;
}
function renderizarCatalogoItensFicha() {
  if (!listaCatalogoItensFicha) return;
  atualizarCreditoInventarioFicha();
  const pesquisa = pesquisaCatalogoItensFicha?.value || "";
  const itens = catalogoItensFicha.filter(item => itemCatalogoCorrespondePesquisaFicha(item,pesquisa));
  listaCatalogoItensFicha.replaceChildren();
  if (itens.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "catalogo-itens-vazio";
    vazio.textContent = pesquisa ? "Nenhum Item encontrado." : "Nenhum Item disponível.";
    listaCatalogoItensFicha.appendChild(vazio);
    return;
  }
  const fragmento = document.createDocumentFragment();
  itens.forEach(item => fragmento.appendChild(criarCardCatalogoItemFicha(item)));
  listaCatalogoItensFicha.appendChild(fragmento);
}
async function abrirCatalogoItensFicha() {
  await promessaCatalogoItensFicha;
  pesquisaCatalogoItensFicha.value = "";
  fundoCatalogoItensFicha.hidden = false;
  document.body.classList.add("catalogo-itens-aberto");
  renderizarCatalogoItensFicha();
  requestAnimationFrame(() => pesquisaCatalogoItensFicha.focus());
}
function fecharCatalogoItens() {
  fundoCatalogoItensFicha.hidden = true;
  document.body.classList.remove("catalogo-itens-aberto");
}
async function adicionarItemAoInventarioFicha(item,custoCredito) {
  if (operacaoInventarioFichaEmAndamento) return false;
  const creditoAnterior = obterCreditoAtualInventarioFicha();
  const custo = Number(custoCredito);
  if (!Number.isFinite(custo) || custo < 0) return false;
  if (creditoAnterior < custo) {
    alert("Você não possui Crédito suficiente para adquirir este Item.");
    return false;
  }
  operacaoInventarioFichaEmAndamento = true;
  const inventarioAnterior = inventarioFicha.map(itemAtual => ({...itemAtual}));
  const novoCredito = Math.round((creditoAnterior - custo) * 100) / 100;
  inventarioFicha.push({...item});
  definirCreditoAtualInventarioFicha(novoCredito);
  renderizarInventarioFicha();
  renderizarCatalogoItensFicha();
  if (previewLocal) {
    operacaoInventarioFichaEmAndamento = false;
    return true;
  }
  const inventarioParaSalvar = inventarioFicha.map(itemAtual => ({...itemAtual}));
  const salvamento = filaSalvamentoInventarioFicha.catch(() => {}).then(async () => {
    await db.collection("fichas").doc(idFicha).update({
      inventario: inventarioParaSalvar,
      credito: novoCredito,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
  filaSalvamentoInventarioFicha = salvamento;
  try {
    await salvamento;
    if (dadosFichaAtual) {
      dadosFichaAtual.inventario = inventarioFicha.map(itemAtual => ({...itemAtual}));
      dadosFichaAtual.credito = novoCredito;
    }
    operacaoInventarioFichaEmAndamento = false;
    renderizarCatalogoItensFicha();
    return true;
  } catch (erro) {
    console.error("Erro ao adicionar Item:",erro);
    inventarioFicha = inventarioAnterior;
    definirCreditoAtualInventarioFicha(creditoAnterior);
    renderizarInventarioFicha();
    renderizarCatalogoItensFicha();
    operacaoInventarioFichaEmAndamento = false;
    alert("Não foi possível adicionar o Item.");
    return false;
  }
}
function limparCriadorItemFicha() {
  nomeCriarItemFicha.value = "";
  pesoCriarItemFicha.value = "";
  custoPcCriarItemFicha.value = "";
  custoCreditoCriarItemFicha.value = "";
  descricaoCriarItemFicha.value = "";
}
async function criarItemPersonalizadoFicha() {
  const nome = nomeCriarItemFicha.value.trim();
  const pesoTexto = pesoCriarItemFicha.value.trim();
  const custoPcTexto = custoPcCriarItemFicha.value.trim();
  const custoCreditoTexto = custoCreditoCriarItemFicha.value.trim();
  const descricao = descricaoCriarItemFicha.value.trim();
  if (!nome || pesoTexto === "" || custoPcTexto === "" || custoCreditoTexto === "") {
    alert("Preencha o Nome, Peso, Custo em PC e Custo em R$ do Item.");
    return;
  }
  const peso = Number(pesoTexto);
  const custoPc = Number(custoPcTexto);
  const custoCredito = Number(custoCreditoTexto);
  if (!Number.isFinite(peso) || !Number.isFinite(custoPc) || custoPc < 0 || !Number.isFinite(custoCredito) || custoCredito < 0) {
    alert("Confira os valores de Peso e Custo do Item.");
    return;
  }
  if (obterCreditoAtualInventarioFicha() < custoCredito) {
    alert("Você não possui Crédito suficiente para criar este Item com esse custo.");
    return;
  }
  const item = {
    id: `${criarIdItemFicha(nome,"personalizado")}-${Date.now()}`,
    nome: nome,
    descricao: descricao,
    peso: peso,
    custo: custoPc,
    custoBase: custoPc,
    custoFinal: custoPc,
    custoCredito: custoCredito,
    compatibilidades: [],
    categoria: "personalizado",
    personalizado: true
  };
  const adicionado = await adicionarItemAoInventarioFicha(item,custoCredito);
  if (!adicionado) return;
  limparCriadorItemFicha();
  criadorItemFicha.hidden = true;
  botaoCriarItemFicha.classList.remove("ativo");
}
async function preencherInventarioFicha(ficha) {
  await promessaCatalogoItensFicha;
  inventarioFicha = Array.isArray(ficha.inventario) ? ficha.inventario.map(item => ({
    ...item,
    descricao: typeof item.descricao === "string" ? item.descricao : ""
  })) : [];
  const capacidade = Number(ficha.capacidadeCarga);
  capacidadeCargaMaximaFicha = Number.isFinite(capacidade) ? capacidade : 0;
  renderizarInventarioFicha();
}
botaoAdicionarItemFicha?.addEventListener("click",abrirCatalogoItensFicha);
botaoCriarItemFicha?.addEventListener("click",() => {
  const abrir = criadorItemFicha.hidden;
  criadorItemFicha.hidden = !abrir;
  botaoCriarItemFicha.classList.toggle("ativo",abrir);
  if (abrir) requestAnimationFrame(() => nomeCriarItemFicha.focus());
});
confirmarCriarItemFicha?.addEventListener("click",criarItemPersonalizadoFicha);
fecharCatalogoItensFicha?.addEventListener("click",fecharCatalogoItens);
pesquisaCatalogoItensFicha?.addEventListener("input",renderizarCatalogoItensFicha);
fundoCatalogoItensFicha?.addEventListener("click",evento => {
  if (evento.target === fundoCatalogoItensFicha) fecharCatalogoItens();
});
document.addEventListener("keydown",evento => {
  if (evento.key === "Escape" && fundoCatalogoItensFicha && !fundoCatalogoItensFicha.hidden) fecharCatalogoItens();
});

/* Pontos de Ficha */

const campoNcpFicha = document.getElementById("ncp-ficha");
const campoNeoFicha = document.getElementById("neo-ficha");
const campoCreditoFicha = document.getElementById("credito-ficha");
const contadorAtributosFicha = document.getElementById("contador-atributos-ficha");

const campoFisicoFicha = document.getElementById("fisico-ficha");
const campoCognicaoFicha = document.getElementById("cognicao-ficha");
const campoPresencaFicha = document.getElementById("presenca-ficha");
const campoDeslocamentoMetrosFicha = document.getElementById("deslocamento-metros-ficha");
const campoDeslocamentoQuadradosFicha = document.getElementById("deslocamento-quadrados-ficha");

const campoPvAtualFicha = document.getElementById("pv-atual-ficha");
const campoPvMaximoFicha = document.getElementById("pv-maximo-ficha");
const campoPdAtualFicha = document.getElementById("pd-atual-ficha");
const campoPdMaximoFicha = document.getElementById("pd-maximo-ficha");
const botaoResetarPvFicha = document.getElementById("resetar-pv-ficha");
const botaoResetarPdFicha = document.getElementById("resetar-pd-ficha");
const preenchimentoPvFicha = document.querySelector(".barra-pv .preenchimento-recurso");
const preenchimentoPdFicha = document.querySelector(".barra-pd .preenchimento-recurso");

const listaPericiasFicha = document.getElementById("lista-pericias-ficha");
const contadorPontosPericiasFicha = document.getElementById("contador-pontos-pericias-ficha");
const contadorNaturaisPericiasFicha = document.getElementById("contador-naturais-pericias-ficha");
const botaoAlterarPericiasNaturaisFicha = document.getElementById("alterar-pericias-naturais-ficha");
const editorPericiasNaturaisFicha = document.getElementById("editor-pericias-naturais-ficha");
const listaEditorPericiasNaturaisFicha = document.getElementById("lista-editor-pericias-naturais");
const contadorEditorPericiasNaturaisFicha = document.getElementById("contador-editor-pericias-naturais");
const regraEditorPericiasNaturaisFicha = document.getElementById("regra-editor-pericias-naturais");
const mensagemEditorPericiasNaturaisFicha = document.getElementById("mensagem-editor-pericias-naturais");
const botaoCancelarEditorPericiasNaturaisFicha = document.getElementById("cancelar-editor-pericias-naturais");
const botaoSalvarEditorPericiasNaturaisFicha = document.getElementById("salvar-editor-pericias-naturais");

const tipoRolagemFicha = document.getElementById("tipo-rolagem-ficha");
const areaRolagemPericiaFicha = document.getElementById("rolagem-pericia-ficha");
const areaRolagemOutroFicha = document.getElementById("rolagem-outro-ficha");
const pesquisaPericiaRolagem = document.getElementById("pesquisa-pericia-rolagem");
const quantidadeD20Ficha = document.getElementById("quantidade-d20-ficha");
const valorTestePericia = document.getElementById("valor-teste-pericia");

const botaoRolarFicha = document.getElementById("rolar-ficha");
const botaoSalvarRolagemFicha = document.getElementById("salvar-rolagem-ficha");

const dadosResultadoFicha = document.querySelector(".dados-resultado-ficha");
const resultadoSucessoFicha = document.querySelector(".resultado-sucesso-ficha");

const listaHistoricoRolagensFicha = document.getElementById("lista-historico-rolagens-ficha");
const listaRolagensSalvasFicha = document.getElementById("lista-rolagens-salvas-ficha");

let periciasPontosFicha = [];
let estadoPericiasFicha = {};
let modificadoresPericiasLayout = {};
let limitePontosPericiasFicha = 25;
const VALOR_BASE_PERICIA_FICHA = 4;
const PONTOS_PERICIA_INICIAIS_FICHA = 25;
const MAXIMO_PONTOS_RECUPERADOS_FICHA = 15;
const BONUS_NATURAL_TOTAL_FICHA = 5;
const BONUS_NATURAL_POR_PERICIA_FICHA = 3;
const MAXIMO_PERICIA_NORMAL_FICHA = 12;
const MAXIMO_PERICIA_NATURAL_FICHA = 14;
const MAXIMO_PERICIA_NATURAL_EVOLUIDA_FICHA = 16;
const BENEFICIOS_NIVEIS_FICHA = {
  ncp: {
    1: [
      {tipo:"pendente",chave:"habilidade-perfil",texto:"Habilidade de Perfil - Categoria 1.",categoriaMin:1,categoriaMax:1}
    ],

    2: [
      {tipo:"pendente",chave:"evolucao-ou-habilidade-perfil",texto:"Evolução de Habilidade de Perfil - Categoria 0 ou Habilidade de Perfil - Categoria 1 a 2.",categoriaMin:1,categoriaMax:2},
      {tipo:"pontos-pericia",valor:5},
      {tipo:"pd",valor:2}
    ],

    3: [
      {tipo:"pendente",chave:"evolucao-ou-habilidade-pessoal",texto:"Evolução de Habilidade Pessoal 1 ou Habilidade Pessoal 2."},
      {tipo:"pendente",chave:"habilidade-perfil",texto:"Habilidade de Perfil - Categoria 1 a 3.",categoriaMin:1,categoriaMax:3}
    ],

    4: [
      {tipo:"pendente",chave:"evolucao-habilidade-perfil",texto:"Evolução de Habilidade de Perfil - Categoria 0 a 3.",categoriaMin:0,categoriaMax:3},
      {tipo:"pontos-pericia",valor:5},
      {tipo:"pd",valor:2}
    ],

    5: [
      {tipo:"pendente",chave:"evolucao-habilidade-pessoal",texto:"Evolução de Habilidade Pessoal 1 ou 2."},
      {tipo:"pendente",chave:"habilidade-perfil-ou-pessoal",texto:"Habilidade de Perfil - Categoria 1 a 3 ou Habilidade Pessoal 3.",categoriaMin:1,categoriaMax:3},
      {tipo:"atributo",valor:1}
    ]
  },

  neo: {
    1: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1.",categoriaMin:1,categoriaMax:1}
    ],

    2: [
      {tipo:"pericia-natural",valor:1},
      {tipo:"pontos-pericia",valor:4},
      {tipo:"pd",valor:1}
    ],

    3: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1.",categoriaMin:1,categoriaMax:1},
      {tipo:"pendente",chave:"reducao-custo",texto:"Redução de Custo em -1 PD em uma Habilidade adquirida.",valor:1}
    ],

    4: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1 a 2.",categoriaMin:1,categoriaMax:2},
      {tipo:"pd",valor:1}
    ],

    5: [
      {tipo:"pericia-natural",valor:1},
      {tipo:"pontos-pericia",valor:4}
    ],

    6: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1 a 2.",categoriaMin:1,categoriaMax:2},
      {tipo:"pd",valor:1}
    ],

    7: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1 a 3.",categoriaMin:1,categoriaMax:3},
      {tipo:"pendente",chave:"reducao-custo",texto:"Redução de Custo em -1 PD em uma Habilidade adquirida.",valor:1}
    ],

    8: [
      {tipo:"pericia-natural",valor:1},
      {tipo:"pontos-pericia",valor:4},
      {tipo:"pd",valor:1}
    ],

    9: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1 a 3.",categoriaMin:1,categoriaMax:3}
    ],

    10: [
      {tipo:"pendente",chave:"habilidade-ocupacao",texto:"Habilidade de Ocupação - Categoria 1 a 3.",categoriaMin:1,categoriaMax:3},
      {tipo:"pendente",chave:"reducao-custo",texto:"Redução de Custo em -1 PD em uma Habilidade adquirida.",valor:1},
      {tipo:"pd",valor:1},
      {tipo:"atributo",valor:1}
    ]
  }
};

let periciasNaturaisFicha = [];
let periciasNaturaisRascunho = [];
let bonusNaturaisRascunho = {};
let estadoAtributosFicha = {
  fisico: 1,
  cognicao: 1,
  presenca: 2,
  deslocamentoMetros: 9,
  deslocamentoQuadrados: 6
};

let estadoPvFicha = {atual:0,maximo:0,baseMaximo:0,manual:false};
let estadoPdFicha = {atual:0,maximo:0,baseMaximo:0,manual:false};

let periciaSelecionadaRolagemId = null;
let ultimaRolagemFicha = null;

let filaSalvamentoPontos = Promise.resolve();

let cancelarEscutaHistoricoRolagens = null;
let cancelarEscutaRolagensSalvas = null;
let cancelarEscutaRecursosFicha = null;

let estadoProgressaoNiveisFicha = {
  bonusPontosPericia: 0,
  bonusPericiasNaturais: 0,
  bonusPd: 0,
  bonusAtributos: 0,
  niveisAplicados: [],
  beneficiosPendentes: []
};

function normalizarProgressaoNiveisFicha(ficha) {
  const dados =
    ficha?.progressaoNiveis &&
    typeof ficha.progressaoNiveis === "object"
      ? ficha.progressaoNiveis
      : {};

  return {
    bonusPontosPericia:
      Math.max(0,Number(dados.bonusPontosPericia) || 0),

    bonusPericiasNaturais:
      Math.max(0,Number(dados.bonusPericiasNaturais) || 0),

    bonusPd:
      Math.max(0,Number(dados.bonusPd) || 0),

    bonusAtributos:
      Math.max(0,Number(dados.bonusAtributos) || 0),

    niveisAplicados:
      Array.isArray(dados.niveisAplicados)
        ? [...dados.niveisAplicados]
        : [],

    beneficiosPendentes:
      Array.isArray(dados.beneficiosPendentes)
        ? dados.beneficiosPendentes.map(item => ({...item}))
        : []
  };
}
function obterLimitePontosPericiasProgressaoFicha() {
  return PONTOS_PERICIA_INICIAIS_FICHA +
    estadoProgressaoNiveisFicha.bonusPontosPericia;
}
function obterLimiteBonusNaturalFicha() {
  return BONUS_NATURAL_TOTAL_FICHA +
    estadoProgressaoNiveisFicha.bonusPericiasNaturais;
}
function obterPontosNaturaisEvolucaoFicha() {
  return Math.max(0,obterLimiteBonusNaturalFicha() - BONUS_NATURAL_TOTAL_FICHA);
}
function permitirNaturaisExtrasFicha() {
  return obterPontosNaturaisEvolucaoFicha() > 0 && obterOcupacoesNaturaisFicha().length >= 2;
}
function obterMaximoValorPericiaFicha(nome,bonus,selecionadas = periciasNaturaisFicha) {
  return Math.min(MAXIMO_PERICIA_NATURAL_EVOLUIDA_FICHA, MAXIMO_PERICIA_NORMAL_FICHA + Math.max(0,Number(bonus) || 0));
}
function obterLimiteAtributosFicha() {
  return 4 +
    estadoProgressaoNiveisFicha.bonusAtributos;
}
function clonarProgressaoNiveisFicha() {
  return {
    bonusPontosPericia:estadoProgressaoNiveisFicha.bonusPontosPericia,
    bonusPericiasNaturais:estadoProgressaoNiveisFicha.bonusPericiasNaturais,
    bonusPd:estadoProgressaoNiveisFicha.bonusPd,
    bonusAtributos:estadoProgressaoNiveisFicha.bonusAtributos,
    niveisAplicados:[...estadoProgressaoNiveisFicha.niveisAplicados],
    beneficiosPendentes:estadoProgressaoNiveisFicha.beneficiosPendentes.map(item => ({...item}))
  };
}

function aplicarBeneficioProgressaoFicha(progressao,tipoNivel,nivel,beneficio,indice) {
  if (beneficio.tipo !== "pendente") return;

  const id = `${tipoNivel}-${nivel}-${beneficio.chave}-${indice}`;
  if (progressao.beneficiosPendentes.some(item => item.id === id)) return;

  progressao.beneficiosPendentes.push({
    id,
    origem:tipoNivel,
    nivel,
    chave:beneficio.chave,
    texto:beneficio.texto,
    categoriaMin:beneficio.categoriaMin ?? null,
    categoriaMax:beneficio.categoriaMax ?? null,
    valor:beneficio.valor ?? null
  });
}

function calcularBonusAtivosProgressaoFicha(ncp,neo) {
  const bonus = {bonusPontosPericia:0,bonusPericiasNaturais:0,bonusPd:0,bonusAtributos:0};

  [["ncp",ncp],["neo",neo]].forEach(([tipo,limite]) => {
    for (let nivel = 1; nivel <= limite; nivel++) {
      (BENEFICIOS_NIVEIS_FICHA[tipo]?.[nivel] || []).forEach(beneficio => {
        if (beneficio.tipo === "pontos-pericia") bonus.bonusPontosPericia += beneficio.valor;
        else if (beneficio.tipo === "pericia-natural") bonus.bonusPericiasNaturais += beneficio.valor;
        else if (beneficio.tipo === "pd") bonus.bonusPd += beneficio.valor;
        else if (beneficio.tipo === "atributo") bonus.bonusAtributos += beneficio.valor;
      });
    }
  });

  return bonus;
}

function recalcularBonusAtivosProgressaoFicha(progressao,ncp,neo) {
  Object.assign(progressao,calcularBonusAtivosProgressaoFicha(ncp,neo));
  return progressao;
}

function prepararProgressaoNivelFicha(tipoNivel,nivelAtual,novoNivel) {
  const progressao = clonarProgressaoNiveisFicha();

  if (novoNivel > nivelAtual) {
    for (let nivel = nivelAtual + 1; nivel <= novoNivel; nivel++) {
      const idNivel = `${tipoNivel}-${nivel}`;
      if (progressao.niveisAplicados.includes(idNivel)) continue;

      (BENEFICIOS_NIVEIS_FICHA[tipoNivel]?.[nivel] || []).forEach((beneficio,indice) => {
        aplicarBeneficioProgressaoFicha(progressao,tipoNivel,nivel,beneficio,indice);
      });

      progressao.niveisAplicados.push(idNivel);
    }
  }

  const ncp = tipoNivel === "ncp" ? novoNivel : Number(dadosFichaAtual?.ncp) || 0;
  const neo = tipoNivel === "neo" ? novoNivel : Number(dadosFichaAtual?.neo) || 0;

  return recalcularBonusAtivosProgressaoFicha(progressao,ncp,neo);
}

function textoBeneficioProgressaoFicha(beneficio) {
  if (beneficio.tipo === "pontos-pericia") return `+${beneficio.valor} pontos no limite de Perícias`;
  if (beneficio.tipo === "pericia-natural") return `+${beneficio.valor} ponto no limite de Perícias Naturais`;
  if (beneficio.tipo === "pd") return `+${beneficio.valor} PD`;
  if (beneficio.tipo === "atributo") return `+${beneficio.valor} ponto no limite de Atributos`;
  return `PENDENTE: ${beneficio.texto}`;
}

function montarResumoAlteracaoNivelFicha(tipoNivel,nivelAtual,novoNivel,anterior,nova) {
  const nome = tipoNivel === "ncp" ? "NCP" : "NEO";

  if (novoNivel < nivelAtual) {
    const linhas = [`${nome} alterado: ${nivelAtual} → ${novoNivel}`,"","BENEFÍCIOS NUMÉRICOS RECALCULADOS"];

    if (anterior.bonusPontosPericia !== nova.bonusPontosPericia) linhas.push(`• Bônus de Perícias: +${anterior.bonusPontosPericia} → +${nova.bonusPontosPericia}`);
    if (anterior.bonusPericiasNaturais !== nova.bonusPericiasNaturais) linhas.push(`• Bônus de Perícias Naturais: +${anterior.bonusPericiasNaturais} → +${nova.bonusPericiasNaturais}`);
    if (anterior.bonusPd !== nova.bonusPd) linhas.push(`• Bônus de PD: +${anterior.bonusPd} → +${nova.bonusPd}`);
    if (anterior.bonusAtributos !== nova.bonusAtributos) linhas.push(`• Bônus de Atributos: +${anterior.bonusAtributos} → +${nova.bonusAtributos}`);

    if (linhas.length === 3) linhas.push("• Nenhum benefício numérico foi alterado.");
    linhas.push("","Habilidades, evoluções e outras escolhas já recebidas foram mantidas.");
    return linhas.join("\n");
  }

  const linhas = [`${nome} ${novoNivel} alcançado!`];

  for (let nivel = nivelAtual + 1; nivel <= novoNivel; nivel++) {
    const idNivel = `${tipoNivel}-${nivel}`;
    const jaRecebido = anterior.niveisAplicados.includes(idNivel);
    const beneficios = BENEFICIOS_NIVEIS_FICHA[tipoNivel]?.[nivel] || [];
    const exibidos = jaRecebido ? beneficios.filter(item => item.tipo !== "pendente") : beneficios;

    linhas.push("",`${nome} ${nivel}`);
    exibidos.forEach(item => linhas.push(`• ${textoBeneficioProgressaoFicha(item)}`));

    if (jaRecebido && beneficios.some(item => item.tipo === "pendente")) {
      if (tipoNivel === "ncp") {
        linhas.push("","Habilidades adquiridas permanecem na ficha. Evoluções de Habilidades Pessoais são ajustadas automaticamente ao NCP atual.");
      } else {
        linhas.push("","Habilidades e outras escolhas já recebidas foram mantidas.");
      }
    }
  }

  return linhas.join("\n");
}

/* Utilidades */

function normalizarTextoPontosFicha(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function criarIdPericiaPontosFicha(nome) {
  return normalizarTextoPontosFicha(nome)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizarAtributoPericiaFicha(nome) {
  const atributo = normalizarTextoPontosFicha(nome);

  if (atributo.includes("fisico")) return "fisico";
  if (atributo.includes("presenca")) return "presenca";

  return "cognicao";
}

function siglaAtributoPericiaFicha(atributo) {
  if (atributo === "fisico") return "(FIS)";
  if (atributo === "presenca") return "(PRE)";

  return "(COG)";
}

function proximoAtributoPericiaFicha(atributo) {
  if (atributo === "fisico") return "cognicao";
  if (atributo === "cognicao") return "presenca";

  return "fisico";
}

function classeSiglaAtributoFicha(atributo) {
  if (atributo === "fisico") return "atributo-fisico-sigla";
  if (atributo === "presenca") return "atributo-presenca-sigla";

  return "atributo-cognicao-sigla";
}


/* Perícias do Sistema */

async function carregarPericiasPontosFicha() {
  try {
    const resposta = await fetch("index-sistema.html");

    if (!resposta.ok) {
      throw new Error("Não foi possível abrir index-sistema.html.");
    }

    const html = await resposta.text();
    const documento = new DOMParser().parseFromString(html, "text/html");

    const itens = [
      ...documento.querySelectorAll("#lista-pericias > li")
    ];

    periciasPontosFicha = itens
      .map(item => {
        const nome = item.querySelector("b")?.textContent
          .trim()
          .replace(/:$/, "");

        const texto = item.textContent
          .replace(/\s+/g, " ")
          .trim();

        const atributo = texto.match(
          /Atributo:\s*(Físico|Cognição|Presença)/i
        )?.[1];

        if (!nome || !atributo) return null;

        return {
          id: criarIdPericiaPontosFicha(nome),
          nome: nome,
          atributoPadrao: normalizarAtributoPericiaFicha(atributo)
        };
      })
      .filter(Boolean);

    preencherDatalistPericiasRolagem();

    return true;

  } catch (erro) {
    console.error("Erro ao carregar Perícias da ficha:", erro);

    listaPericiasFicha.innerHTML =
      "<p>Não foi possível carregar as Perícias.</p>";

    return false;
  }
}

const promessaPericiasPontosFicha =
  carregarPericiasPontosFicha();


/* Valores das Perícias */

function obterValorPericiaFicha(id) {
  return estadoPericiasFicha[id]?.valor ?? 4;
}

function obterValorPericiaFichaPorNome(nome) {
  return obterValorPericiaFicha(
    criarIdPericiaPontosFicha(nome)
  );
}

function obterValorAtributoFicha(atributo) {
  return Number(
    estadoAtributosFicha[atributo]
  ) || 0;
}


/* PV e PD */

function calcularPvBaseFicha() {
  return Math.floor(
    15 +
    obterValorAtributoFicha("fisico") +
    obterValorPericiaFichaPorNome("Fortitude") / 3 +
    obterValorPericiaFichaPorNome("Atletismo") / 4
  );
}
function calcularPdBaseFicha() {
  return Math.floor(
    20 +
    obterValorAtributoFicha("presenca") +
    obterValorPericiaFichaPorNome("Vontade") / 2
  );
}
function obterBonusProgressaoRecursoFicha(tipo) {
  if (tipo === "pd") return Math.max(0,Number(estadoProgressaoNiveisFicha.bonusPd) || 0);
  if (tipo === "pv") return Math.max(0,Number(estadoProgressaoNiveisFicha.bonusPv) || 0);
  return 0;
}
function calcularBasePadraoRecursoFicha(tipo) {
  return tipo === "pv" ? calcularPvBaseFicha() : calcularPdBaseFicha();
}
function obterEstadoRecursoFicha(tipo) {
  return tipo === "pv" ? estadoPvFicha : estadoPdFicha;
}
function definirEstadoRecursoFicha(tipo,estado) {
  if (tipo === "pv") estadoPvFicha = estado;
  else estadoPdFicha = estado;

  if (dadosFichaAtual) dadosFichaAtual[tipo] = {...estado};
}
function criarEstadoRecursoFicha(tipo,recursoSalvo) {
  const bonus = obterBonusProgressaoRecursoFicha(tipo);
  const basePadrao = calcularBasePadraoRecursoFicha(tipo);
  const maximoPadrao = basePadrao + bonus;

  const maximoSalvo = Number(recursoSalvo?.maximo);
  const baseSalva = Number(recursoSalvo?.baseMaximo);

  const temBaseSalva = Number.isInteger(baseSalva) && baseSalva >= 0;

  const manualAntigo = recursoSalvo?.manual === true;

  const maximoAntigoValido = Number.isInteger(maximoSalvo) && maximoSalvo >= 0;

  const manual = temBaseSalva ? manualAntigo : (manualAntigo && maximoAntigoValido && maximoSalvo !== maximoPadrao);

  const baseMaximo = manual ? (temBaseSalva ? baseSalva : Math.max(0,maximoSalvo - bonus)): basePadrao;

  const maximo = baseMaximo + bonus;

  const atualSalvo = Number(recursoSalvo?.atual);

  const atual = Number.isInteger(atualSalvo) && atualSalvo >= 0 ? atualSalvo : maximo;

  return {
    atual,
    maximo,
    baseMaximo,
    manual
  };
}
function atualizarBarraRecursoFicha(estado,preenchimento) {
  const porcentagem = estado.maximo > 0 ? Math.max(0,Math.min(100,estado.atual / estado.maximo * 100)) : 0;
  preenchimento.style.width = `${porcentagem}%`;
}
function renderizarPvPdFicha() {
  campoPvAtualFicha.value = estadoPvFicha.atual;
  campoPvMaximoFicha.value = estadoPvFicha.maximo;
  campoPdAtualFicha.value = estadoPdFicha.atual;
  campoPdMaximoFicha.value = estadoPdFicha.maximo;

  botaoResetarPvFicha.hidden = !estadoPvFicha.manual || !podeEditarFichaAtual;
  botaoResetarPdFicha.hidden = !estadoPdFicha.manual || !podeEditarFichaAtual;

  atualizarBarraRecursoFicha(estadoPvFicha,preenchimentoPvFicha);
  atualizarBarraRecursoFicha(estadoPdFicha,preenchimentoPdFicha);
}
function recalcularBaseAutomaticaRecursoFicha(tipo,alteracoes = null) {
  const estado = obterEstadoRecursoFicha(tipo);
  if (estado.manual) return;

  const baseMaximo = calcularBasePadraoRecursoFicha(tipo);
  const maximo = baseMaximo + obterBonusProgressaoRecursoFicha(tipo);
  const diferenca = maximo - estado.maximo;

  const novoEstado = {
    atual:Math.max(0,estado.atual + diferenca),
    maximo,
    baseMaximo,
    manual:false
  };

  definirEstadoRecursoFicha(tipo,novoEstado);
  if (alteracoes) alteracoes[tipo] = {...novoEstado};
}
function recalcularRecursosAutomaticos(alteracoes = null) {
  recalcularBaseAutomaticaRecursoFicha("pv",alteracoes);
  recalcularBaseAutomaticaRecursoFicha("pd",alteracoes);
  renderizarPvPdFicha();
}
function sincronizarBonusProgressaoRecursoFicha(tipo,alteracoes = null) {
  const estado = obterEstadoRecursoFicha(tipo);
  const baseInformada = Number(estado.baseMaximo);
  const baseMaximo = Number.isInteger(baseInformada) && baseInformada >= 0
    ? baseInformada
    : calcularBasePadraoRecursoFicha(tipo);

  const maximo = baseMaximo + obterBonusProgressaoRecursoFicha(tipo);
  const diferenca = maximo - estado.maximo;

  if (diferenca === 0) return false;

  const novoEstado = {
    ...estado,
    atual:Math.max(0,estado.atual + diferenca),
    maximo,
    baseMaximo
  };

  definirEstadoRecursoFicha(tipo,novoEstado);
  if (alteracoes) alteracoes[tipo] = {...novoEstado};

  return true;
}

/* Contador de Atributos */

function atualizarContadorAtributosFicha() {
  const total = obterValorAtributoFicha("fisico") + obterValorAtributoFicha("cognicao") + obterValorAtributoFicha("presenca");
  const limite = obterLimiteAtributosFicha();

  contadorAtributosFicha.textContent = `${total}/${limite}`;
  contadorAtributosFicha.classList.toggle("estourado",total > limite);
}

/* Salvamento */

function salvarAtualizacaoPontosFicha(alteracoes) {
  if (!podeEditarFichaAtual) return Promise.resolve();
  if (previewLocal) {
    return Promise.resolve();
  }

  if (!auth.currentUser || !idFicha) {
    return Promise.resolve();
  }

  const uid = auth.currentUser.uid;

  filaSalvamentoPontos = filaSalvamentoPontos.catch(() => {}).then(async () => {
    if (auth.currentUser?.uid !== uid) return;
    await db.collection("fichas").doc(idFicha).update({
      ...alteracoes,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });
  }).catch(erro => {
    console.error("Erro ao salvar Pontos de Ficha:",erro,alteracoes);
    alert(`Não foi possível salvar os Pontos de Ficha. Erro: ${erro?.code || erro?.message || "desconhecido"}`);
  });
  return filaSalvamentoPontos;
}

function obterResumoPontosPericiasFicha() {
  let pontosGastos = 0;
  let pontosRecuperados = 0;
  let bonusNaturais = 0;

  Object.values(estadoPericiasFicha).forEach(dados => {
    const valor = Number(dados.valor) || 0;
    const bonusNatural = Number(dados.bonusNatural) || 0;
    const valorDistribuido = valor - bonusNatural;

    if (valorDistribuido > VALOR_BASE_PERICIA_FICHA) {
      pontosGastos += valorDistribuido - VALOR_BASE_PERICIA_FICHA;
    }

    if (valorDistribuido < VALOR_BASE_PERICIA_FICHA) {
      pontosRecuperados += VALOR_BASE_PERICIA_FICHA - valorDistribuido;
    }

    bonusNaturais += bonusNatural;
  });

  return {
    pontosGastos,
    pontosRecuperados,
    limitePontos: obterLimitePontosPericiasProgressaoFicha() + pontosRecuperados,
    bonusNaturais
  };
}
function renderizarContadoresPericiasFicha() {
  const resumo = obterResumoPontosPericiasFicha();
  const limiteNaturais = obterLimiteBonusNaturalFicha();

  limitePontosPericiasFicha = resumo.limitePontos;

  contadorPontosPericiasFicha.textContent = `${resumo.pontosGastos} / ${resumo.limitePontos}`;
  contadorNaturaisPericiasFicha.textContent = `NATURAIS: ${resumo.bonusNaturais} / ${limiteNaturais}`;

  contadorPontosPericiasFicha.classList.toggle("estourado",resumo.pontosGastos > resumo.limitePontos);
  contadorNaturaisPericiasFicha.classList.toggle("estourado",resumo.bonusNaturais > limiteNaturais);
}
function obterTodasHabilidadesFicha() {
  return [...estadoHabilidadesFicha.perfil,...estadoHabilidadesFicha.pessoais,...estadoHabilidadesFicha.ocupacao];
}
function beneficioProgressaoResolvidoFicha(beneficio) {
  return obterTodasHabilidadesFicha().some(habilidade => habilidade.progressaoOrigem?.beneficioId === beneficio.id || (habilidade.evolucoes || []).some(evolucao => evolucao.beneficioId === beneficio.id) || (habilidade.reducoesCusto || []).some(reducao => reducao.beneficioId === beneficio.id));
}
function obterHabilidadesAdquiridasIrregularesFicha() {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const neo = Number(dadosFichaAtual?.neo) || 0;

  return obterTodasHabilidadesFicha().filter(habilidade => {
    const origem = habilidade.progressaoOrigem;
    if (!origem) return false;

    const nivelAtual = origem.tipo === "ncp" ? ncp : neo;
    return nivelAtual < origem.nivel;
  });
}
function obterReducoesCustoIrregularesFicha() {
  const neo = Number(dadosFichaAtual?.neo) || 0;
  const resultado = [];

  obterTodasHabilidadesFicha().forEach(habilidade => {
    (habilidade.reducoesCusto || []).forEach(reducao => {
      if (reducao.tipo === "neo" && reducao.nivel > neo) {
        resultado.push({habilidade,reducao});
      }
    });
  });

  return resultado;
}
function obterPendenciasInformacoesFicha() {
  const pendencias = [];
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const neo = Number(dadosFichaAtual?.neo) || 0;

  const totalAtributos = obterValorAtributoFicha("fisico") + obterValorAtributoFicha("cognicao") + obterValorAtributoFicha("presenca");
  const limiteAtributos = obterLimiteAtributosFicha();
  const resumo = obterResumoPontosPericiasFicha();
  const limiteNaturais = obterLimiteBonusNaturalFicha();

  if (totalAtributos > limiteAtributos) {
    pendencias.push({titulo:"ATRIBUTOS",texto:`${totalAtributos} / ${limiteAtributos}. Reduza o total em ${totalAtributos - limiteAtributos} ponto(s).`});
  }

  if (resumo.pontosGastos > resumo.limitePontos) {
    pendencias.push({titulo:"PERÍCIAS",texto:`${resumo.pontosGastos} / ${resumo.limitePontos}. Reduza o excesso em ${resumo.pontosGastos - resumo.limitePontos} ponto(s).`});
  }

  if (resumo.bonusNaturais > limiteNaturais) {
    pendencias.push({titulo:"PERÍCIAS NATURAIS",texto:`${resumo.bonusNaturais} / ${limiteNaturais}. Redistribua ou remova ${resumo.bonusNaturais - limiteNaturais} ponto(s) bônus.`});
  }

  obterHabilidadesAdquiridasIrregularesFicha().forEach(habilidade => {
    const origem = habilidade.progressaoOrigem;
    const nivelAtual = origem.tipo === "ncp" ? ncp : neo;
    const nome = habilidade.nome?.trim() || "Habilidade sem nome";

    pendencias.push({
      titulo:"HABILIDADE ADQUIRIDA ACIMA DO NÍVEL",
      texto:`"${nome}" foi adquirida no ${origem.tipo.toUpperCase()} ${origem.nivel}, mas o ${origem.tipo.toUpperCase()} atual é ${nivelAtual}. Ela permanece na ficha até ser removida manualmente.`
    });
  });

  obterReducoesCustoIrregularesFicha().forEach(({habilidade,reducao}) => {
    const nome = habilidade.nome?.trim() || "Habilidade sem nome";

    pendencias.push({
      titulo:"REDUÇÃO DE CUSTO ACIMA DO NÍVEL",
      texto:`"${nome}" mantém uma redução de -${reducao.valor} PD recebida no NEO ${reducao.nivel}, mas o NEO atual é ${neo}.`,
      textoAcao:"REMOVER REDUÇÃO",
      acao:() => removerReducaoCustoHabilidadeFicha(
        habilidade.id,
        reducao.beneficioId
      )
    });
  });

  estadoProgressaoNiveisFicha.beneficiosPendentes.forEach(item => {
    const nivelAtual = item.origem === "ncp" ? ncp : neo;

    if (item.nivel > nivelAtual) return;
    if (beneficioProgressaoResolvidoFicha(item)) return;

    pendencias.push({
      titulo:`${item.origem.toUpperCase()} ${item.nivel} — ESCOLHA PENDENTE`,
      texto:item.texto
    });
  });

  return pendencias;
}
function renderizarInformacoesFicha() {
  const ncp = Number(dadosFichaAtual?.ncp) || 0;
  const neo = Number(dadosFichaAtual?.neo) || 0;
  const pendencias = obterPendenciasInformacoesFicha();

  const niveis = document.createElement("div");
  niveis.className = "resumo-niveis-informacoes-ficha";
  niveis.innerHTML = `<strong>NCP ${ncp}</strong><strong>NEO ${neo}</strong>`;

  const estado = document.createElement("div");
  estado.className = `estado-informacoes-ficha ${pendencias.length ? "com-pendencias" : "regular"}`;
  estado.textContent = pendencias.length ? `⚠ Esta ficha possui ${pendencias.length} pendência(s).` : "✓ FICHA REGULAR — não há ajustes pendentes.";

  const fragmento = document.createDocumentFragment();
  pendencias.forEach(item => {
    const card = document.createElement("div");
    const titulo = document.createElement("strong");
    const texto = document.createElement("p");

    card.className = "pendencia-informacoes-ficha";
    titulo.textContent = item.titulo;
    texto.textContent = item.texto;

    card.append(titulo,texto);

    if (typeof item.acao === "function" && item.textoAcao && podeEditarFichaAtual) {
      const botao = document.createElement("button");

      botao.type = "button";
      botao.className = "acao-pendencia-informacoes-ficha";
      botao.textContent = item.textoAcao;

      botao.addEventListener("click",async () => {
        botao.disabled = true;

        try {
          await item.acao();
        } finally {
          if (document.body.contains(botao)) {
            botao.disabled = false;
          }
        }
      });

      card.appendChild(botao);
    }

    fragmento.appendChild(card);
  });

  conteudoInformacoesFicha.replaceChildren(niveis,estado,fragmento);
}
function abrirInformacoesFicha() {
  renderizarInformacoesFicha();
  modalInformacoesFicha.hidden = false;
}
function fecharInformacoesFicha() {
  modalInformacoesFicha.hidden = true;
}
botaoAbrirInformacoesFicha.addEventListener("click",abrirInformacoesFicha);
botaoFecharInformacoesFicha.addEventListener("click",fecharInformacoesFicha);
modalInformacoesFicha.addEventListener("click",evento => {
  if (evento.target === modalInformacoesFicha) fecharInformacoesFicha();
});
document.addEventListener("keydown",evento => {
  if (evento.key === "Escape" && !modalInformacoesFicha.hidden) fecharInformacoesFicha();
});
function nomesIguaisPericiaFicha(a,b) {
  return normalizarTextoPontosFicha(a) === normalizarTextoPontosFicha(b);
}
function ehPericiaNaturalFicha(pericia) {
  return periciasNaturaisFicha.some(nome => nomesIguaisPericiaFicha(nome,pericia.nome)) || (Number(estadoPericiasFicha[pericia.id]?.bonusNatural) || 0) > 0;
}
function obterOcupacoesNaturaisFicha() {
  const ids = Array.isArray(dadosFichaAtual?.ocupacoes)
    ? dadosFichaAtual.ocupacoes
    : [];

  return ids
    .map(id => ocupacoesFichaDisponiveis.find(ocupacao => ocupacao.id === id))
    .filter(Boolean);
}

function obterPericiasNaturaisDisponiveisFicha() {
  const resultado = [];

  obterOcupacoesNaturaisFicha().forEach(ocupacao => {
    ocupacao.pericias.forEach(pericia => {
      if (!resultado.some(nome => nomesIguaisPericiaFicha(nome,pericia))) {
        resultado.push(pericia);
      }
    });
  });

  return resultado;
}
function obterOcupacoesAreaObrigatoriaFicha() {
  return obterOcupacoesNaturaisFicha().filter(ocupacao => ocupacao.areasObrigatorias.length > 0);
}
function bonusRascunhoPericiaFicha(nome) {
  return Number(bonusNaturaisRascunho[criarIdPericiaPontosFicha(nome)]) || 0;
}
function obterTotalBonusNaturaisSalvoFicha() {
  return Object.values(estadoPericiasFicha).reduce((soma,dados) => soma + (Number(dados.bonusNatural) || 0),0);
}
function validarEdicaoPericiasNaturaisFicha() {
  const disponiveis = obterPericiasNaturaisDisponiveisFicha();
  const quantidadeIniciais = Math.min(3,disponiveis.length);
  if (!disponiveis.length) return {valida:false,mensagem:"As Ocupações atuais não possuem Perícias disponíveis."};
  if (periciasNaturaisRascunho.length !== quantidadeIniciais) return {valida:false,mensagem:`Escolha exatamente ${quantidadeIniciais} Perícias Naturais iniciais.`};

  for (const ocupacao of obterOcupacoesAreaObrigatoriaFicha()) {
    const possuiArea = periciasNaturaisRascunho.some(nome => ocupacao.areasObrigatorias.some(area => nomesIguaisPericiaFicha(area,nome)));
    if (!possuiArea) return {valida:false,mensagem:`Escolha pelo menos uma Perícia de Área de ${ocupacao.nome}.`};
  }

  const extrasDisponiveis = obterPontosNaturaisEvolucaoFicha();
  const permitirExtras = permitirNaturaisExtrasFicha();
  let totalBonus = 0;
  let pontosIniciais = 0;

  for (const nome of disponiveis) {
    const inicial = periciasNaturaisRascunho.some(atual => nomesIguaisPericiaFicha(atual,nome));
    const bonus = bonusRascunhoPericiaFicha(nome);
    const maximoBonus = inicial ? BONUS_NATURAL_POR_PERICIA_FICHA + extrasDisponiveis : (permitirExtras ? extrasDisponiveis : 0);

    if (!Number.isInteger(bonus) || bonus < 0 || bonus > maximoBonus) {
      return {valida:false,mensagem:`${nome} pode receber no máximo +${maximoBonus} pontos naturais nesta evolução.`};
    }

    totalBonus += bonus;
    if (inicial) pontosIniciais += Math.min(bonus,BONUS_NATURAL_POR_PERICIA_FICHA);

    const dados = estadoPericiasFicha[criarIdPericiaPontosFicha(nome)];
    if (!dados) continue;

    const valorNormal = Number(dados.valor) - (Number(dados.bonusNatural) || 0);
    if (valorNormal > MAXIMO_PERICIA_NORMAL_FICHA) return {valida:false,mensagem:`${nome} possui mais de 12 pontos normais.`};

    const maximoTotal = obterMaximoValorPericiaFicha(nome,bonus,periciasNaturaisRascunho);
    if (valorNormal + bonus > maximoTotal) return {valida:false,mensagem:`${nome} não pode ultrapassar ${maximoTotal} pontos com esta distribuição.`};
  }

  if (pontosIniciais < BONUS_NATURAL_TOTAL_FICHA) return {valida:false,mensagem:"Os 5 pontos iniciais devem continuar distribuídos entre as 3 Perícias escolhidas, com até +3 em cada uma."};
  if (totalBonus - pontosIniciais > extrasDisponiveis) return {valida:false,mensagem:`Você possui somente ${extrasDisponiveis} ponto(s) extra de Perícias Naturais pela evolução.`};

  const limiteNaturais = obterLimiteBonusNaturalFicha();
  const totalSalvo = obterTotalBonusNaturaisSalvoFicha();

  if (totalSalvo > limiteNaturais) {
    if (totalBonus >= totalSalvo) return {valida:false,mensagem:`A ficha está acima do limite de ${limiteNaturais} pontos. Reduza pelo menos 1 ponto bônus para salvar.`};
  } else if (totalBonus !== limiteNaturais) {
    return {valida:false,mensagem:`Distribua exatamente os ${limiteNaturais} pontos bônus das Perícias Naturais.`};
  }

  return {valida:true,mensagem:""};
}
function atualizarEstadoEditorPericiasNaturaisFicha() {
  const total = obterPericiasNaturaisDisponiveisFicha().reduce((soma,nome) => soma + bonusRascunhoPericiaFicha(nome),0);

  contadorEditorPericiasNaturaisFicha.textContent = `${periciasNaturaisRascunho.length} / 3 • ${total} / ${obterLimiteBonusNaturalFicha()} pontos`

  const validacao = validarEdicaoPericiasNaturaisFicha();

  mensagemEditorPericiasNaturaisFicha.textContent = validacao.valida ? "" : validacao.mensagem;

  botaoSalvarEditorPericiasNaturaisFicha.disabled = !validacao.valida;
}

function renderizarEditorPericiasNaturaisFicha() {
  const disponiveis = obterPericiasNaturaisDisponiveisFicha();

  if (disponiveis.length <= 3) {
    periciasNaturaisRascunho = [...disponiveis];
  }

  const especiais = obterOcupacoesAreaObrigatoriaFicha();

  const instrucoes = especiais.length ? `Escolha 3 Perícias iniciais, incluindo pelo menos uma Área de ${especiais.map(o => o.nome).join(" e ")}.` : "Escolha 3 Perícias Naturais iniciais.";

  regraEditorPericiasNaturaisFicha.textContent = `${instrucoes} Distribua 5 pontos iniciais (até +3 por Perícia) e ${obterPontosNaturaisEvolucaoFicha()} ponto(s) de evolução.` + (permitirNaturaisExtrasFicha() ? " Com duas Ocupações, os pontos de evolução também podem ir para outras Perícias da lista, sem marcar a caixa." : "");
  
  const fragmento = document.createDocumentFragment();

  disponiveis.forEach(nomePericia => {
    const selecionada = periciasNaturaisRascunho.some(nome =>
      nomesIguaisPericiaFicha(nome,nomePericia)
    );

    const card = document.createElement("div");
    card.className = "opcao-editor-pericia-natural";
    card.classList.toggle("selecionada",selecionada);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = selecionada;
    checkbox.disabled = disponiveis.length <= 3;

    const nome = document.createElement("strong");
    nome.textContent = nomePericia;

    const areaBonus = document.createElement("div");
    areaBonus.className = "bonus-editor-pericia-natural";

    const sinal = document.createElement("span");
    sinal.textContent = "+";

    const bonus = document.createElement("input");
    bonus.type = "number";
    bonus.min = "0";
    const maximoBonus = selecionada ? BONUS_NATURAL_POR_PERICIA_FICHA + obterPontosNaturaisEvolucaoFicha() : (permitirNaturaisExtrasFicha() ? obterPontosNaturaisEvolucaoFicha() : 0);
    bonus.max = String(maximoBonus);
    bonus.step = "1";
    bonus.value = bonusRascunhoPericiaFicha(nomePericia);
    bonus.disabled = !selecionada && !permitirNaturaisExtrasFicha();
    bonus.title = !selecionada && permitirNaturaisExtrasFicha() ? "Bônus recebido por evolução do NEO" : "Pontos bônus da Perícia Natural";

    checkbox.addEventListener("change",evento => {
      if (evento.target !== checkbox) return;
      evento.stopPropagation();

      if (checkbox.checked) {
        if (periciasNaturaisRascunho.length >= 3) {
          checkbox.checked = false;
          mensagemEditorPericiasNaturaisFicha.textContent =
            "Você pode escolher somente 3 Perícias Naturais.";
          return;
        }

        periciasNaturaisRascunho.push(nomePericia);
        bonusNaturaisRascunho[criarIdPericiaPontosFicha(nomePericia)] ||= 0;
      } else {
        periciasNaturaisRascunho = periciasNaturaisRascunho.filter(
          nome => !nomesIguaisPericiaFicha(nome,nomePericia)
        );

        bonusNaturaisRascunho[criarIdPericiaPontosFicha(nomePericia)] = 0;
      }

      renderizarEditorPericiasNaturaisFicha();
    });

    bonus.addEventListener("input",evento => {
      evento.stopPropagation();

      const valor = Number(bonus.value);

      if (!Number.isInteger(valor) || valor < 0 || valor > maximoBonus) {
        bonus.value = bonusRascunhoPericiaFicha(nomePericia);
        return;
      }

      const totalOutras = disponiveis.filter(nome => !nomesIguaisPericiaFicha(nome,nomePericia)).reduce((soma,nome) => soma + bonusRascunhoPericiaFicha(nome),0);

      const limite = obterLimiteBonusNaturalFicha();

      const totalAntes = disponiveis.reduce((soma,nome) => soma + bonusRascunhoPericiaFicha(nome),0);

      const totalNovo = totalOutras + valor;

      const alteracaoInvalida =
        totalAntes > limite
          ? totalNovo >= totalAntes
          : totalNovo > limite;

      if (alteracaoInvalida) {
        bonus.value = bonusRascunhoPericiaFicha(nomePericia);

        mensagemEditorPericiasNaturaisFicha.textContent =
          totalAntes > limite
            ? `A ficha está acima do limite de ${limite}. Você só pode fazer alterações que reduzam esse excesso.`
            : `As Perícias Naturais possuem somente ${limite} pontos bônus.`;

        return;
      }

      bonusNaturaisRascunho[criarIdPericiaPontosFicha(nomePericia)] = valor;
      atualizarEstadoEditorPericiasNaturaisFicha();
    });

    areaBonus.append(sinal,bonus);
    card.append(checkbox,nome,areaBonus);
    fragmento.appendChild(card);
  });

  listaEditorPericiasNaturaisFicha.replaceChildren(fragmento);
  atualizarEstadoEditorPericiasNaturaisFicha();
}

function abrirEditorPericiasNaturaisFicha() {
  if (!podeEditarFichaAtual) return;

  const disponiveis = obterPericiasNaturaisDisponiveisFicha();

  periciasNaturaisRascunho = disponiveis.filter(pericia => periciasNaturaisFicha.some(atual => nomesIguaisPericiaFicha(atual,pericia)));

  bonusNaturaisRascunho = {};

  disponiveis.forEach(nome => {
    const id = criarIdPericiaPontosFicha(nome);
    bonusNaturaisRascunho[id] = Number(estadoPericiasFicha[id]?.bonusNatural) || 0;
  });

  editorPericiasNaturaisFicha.hidden = false;
  renderizarEditorPericiasNaturaisFicha();
}

function cancelarEditorPericiasNaturaisFicha() {
  editorPericiasNaturaisFicha.hidden = true;
  mensagemEditorPericiasNaturaisFicha.textContent = "";
}

async function salvarEditorPericiasNaturaisFicha() {
  const validacao = validarEdicaoPericiasNaturaisFicha();

  if (!validacao.valida) {
    mensagemEditorPericiasNaturaisFicha.textContent = validacao.mensagem;
    return;
  }

  const alteracoes = {
    periciasNaturais:[...periciasNaturaisRascunho]
  };

  periciasPontosFicha.forEach(pericia => {
    const dados = estadoPericiasFicha[pericia.id];
    if (!dados) return;

    const valorDistribuido =
      Number(dados.valor) -
      (Number(dados.bonusNatural) || 0);

    const novoBonus = bonusRascunhoPericiaFicha(pericia.nome);

    const novoValor = valorDistribuido + novoBonus;

    dados.bonusNatural = novoBonus;
    dados.valor = novoValor;

    alteracoes[`pericias.${pericia.id}.valorDistribuido`] = valorDistribuido;
    alteracoes[`pericias.${pericia.id}.bonusNatural`] = novoBonus;
    alteracoes[`pericias.${pericia.id}.valorAtual`] = novoValor;

    if (dadosFichaAtual) {
      dadosFichaAtual.pericias ||= {};
      dadosFichaAtual.pericias[pericia.id] ||= {};
      dadosFichaAtual.pericias[pericia.id].valorDistribuido = valorDistribuido;
      dadosFichaAtual.pericias[pericia.id].bonusNatural = novoBonus;
      dadosFichaAtual.pericias[pericia.id].valorAtual = novoValor;
    }
  });

  periciasNaturaisFicha = [...periciasNaturaisRascunho];

  if (dadosFichaAtual) {
    dadosFichaAtual.periciasNaturais = [...periciasNaturaisFicha];
  }

  recalcularRecursosAutomaticos(alteracoes);
  await salvarAtualizacaoPontosFicha(alteracoes);

  editorPericiasNaturaisFicha.hidden = true;
  renderizarPericiasPontosFicha();
}

botaoAlterarPericiasNaturaisFicha.addEventListener("click",abrirEditorPericiasNaturaisFicha);
botaoCancelarEditorPericiasNaturaisFicha.addEventListener("click",cancelarEditorPericiasNaturaisFicha);
botaoSalvarEditorPericiasNaturaisFicha.addEventListener("click",salvarEditorPericiasNaturaisFicha);

/* Renderizar Perícias */

function renderizarPericiasPontosFicha() {
  if (!periciasPontosFicha.length) return;

  const fragmento =
    document.createDocumentFragment();

  periciasPontosFicha.forEach(pericia => {
    const dados =
      estadoPericiasFicha[pericia.id];

    if (!dados) return;

    const natural = ehPericiaNaturalFicha(pericia);

    const linha =
      document.createElement("div");

    linha.className =
      "linha-pericia-ficha";

    if (natural) {
      linha.classList.add(
        "pericia-natural-ficha"
      );
    }

    const nomeEAtributo =
      document.createElement("div");

    nomeEAtributo.className =
      "nome-e-atributo-pericia";

    const nome =
      document.createElement("strong");

    nome.textContent =
      pericia.nome;

    const sigla =
      document.createElement("button");

    sigla.type = "button";

    sigla.className =
      `sigla-atributo-pericia ${classeSiglaAtributoFicha(dados.atributoBase)}`;

    sigla.textContent =
      siglaAtributoPericiaFicha(
        dados.atributoBase
      );

    sigla.title =
      "Clique para alterar o Atributo base";

    sigla.addEventListener(
      "click",
      () => {
        const novoAtributo =
          proximoAtributoPericiaFicha(
            dados.atributoBase
          );

        dados.atributoBase =
          novoAtributo;

        if (
          dadosFichaAtual
            ?.pericias
            ?.[pericia.id]
        ) {
          dadosFichaAtual
            .pericias[pericia.id]
            .atributoBase =
              novoAtributo;
        }

        salvarAtualizacaoPontosFicha({
          [`pericias.${pericia.id}.atributoBase`]:
            novoAtributo
        });

        if (
          periciaSelecionadaRolagemId ===
          pericia.id
        ) {
          atualizarParametrosRolagemPericia(
            pericia.id
          );
        }

        renderizarPericiasPontosFicha();
      }
    );

    nomeEAtributo.append(
      nome,
      sigla
    );

    const grupoValores =
      document.createElement("div");

    grupoValores.className =
      "valores-pericia-ficha";

    if (natural) {
      const bonus =
        document.createElement(
          "span"
        );

      bonus.className =
        "bonus-natural-ficha";

      bonus.textContent =
        `+${dados.bonusNatural}`;

      grupoValores.appendChild(
        bonus
      );

    } else {
      const espacoBonus =
        document.createElement(
          "span"
        );

      espacoBonus.className =
        "espaco-bonus-natural-ficha";

      grupoValores.appendChild(
        espacoBonus
      );
    }

    const inputNormal =
      document.createElement("input");

    inputNormal.type = "number";
    inputNormal.min = String(1 + (Number(dados.bonusNatural) || 0));
    inputNormal.max = String(Math.min(MAXIMO_PERICIA_NORMAL_FICHA + (Number(dados.bonusNatural) || 0), obterMaximoValorPericiaFicha(pericia.nome,Number(dados.bonusNatural) || 0)));
    inputNormal.step = "1";
    inputNormal.value = dados.valor;

    const bom =
      document.createElement("span");

    bom.className =
      "valor-bom-ficha";

    bom.textContent =
      Math.floor(dados.valor / 2);

    const extremo = document.createElement("span");

    extremo.className = "valor-extremo-ficha";

    extremo.textContent = Math.floor(dados.valor / 5);

    const modificador = document.createElement("textarea");

    modificador.className =
      "modificador-pericia-ficha";

    modificador.rows = 1;
    modificador.wrap = "off";

    modificador.placeholder =
      "Ex.: +1d20";

    modificador.value =
      modificadoresPericiasLayout[
        pericia.id
      ] || "";

    modificador.addEventListener(
      "input",
      () => {
        modificadoresPericiasLayout[
          pericia.id
        ] =
          modificador.value;
      }
    );

    inputNormal.addEventListener("change",() => {
      const novoValor = Number(inputNormal.value);
      const bonusNatural = Number(dados.bonusNatural) || 0;
      const valorMinimo = 1 + bonusNatural;

      if (!Number.isInteger(novoValor) || novoValor < valorMinimo || novoValor > 99) {
        inputNormal.value = dados.valor;
        return;
      }

      const valorNormal = novoValor - bonusNatural;
      const maximoTotal = obterMaximoValorPericiaFicha(pericia.nome,bonusNatural);

      if ((valorNormal > MAXIMO_PERICIA_NORMAL_FICHA || novoValor > maximoTotal) && novoValor >= dados.valor) {
        inputNormal.value = dados.valor;
        return;
      }

      const valorAnterior = dados.valor;
      const resumoAnterior = obterResumoPontosPericiasFicha();

      dados.valor = novoValor;
      const resumoNovo = obterResumoPontosPericiasFicha();

      if (resumoNovo.pontosRecuperados > MAXIMO_PONTOS_RECUPERADOS_FICHA) {
        dados.valor = valorAnterior;
        inputNormal.value = valorAnterior;
        return;
      }

      const excessoAnterior = resumoAnterior.pontosGastos - resumoAnterior.limitePontos;
      const excessoNovo = resumoNovo.pontosGastos - resumoNovo.limitePontos;

      if (!podeAlterarDentroDoLimiteFicha(excessoAnterior,excessoNovo)) {
        dados.valor = valorAnterior;
        inputNormal.value = valorAnterior;
        return;
      }

      if (dadosFichaAtual) {
        dadosFichaAtual.pericias ||= {};
        dadosFichaAtual.pericias[pericia.id] ||= {};
        dadosFichaAtual.pericias[pericia.id].valorAtual = novoValor;
      }

      const alteracoes = {[`pericias.${pericia.id}.valorAtual`]:novoValor};

      recalcularRecursosAutomaticos(alteracoes);
      salvarAtualizacaoPontosFicha(alteracoes);

      if (periciaSelecionadaRolagemId === pericia.id) valorTestePericia.value = novoValor;

      renderizarPericiasPontosFicha();
    });

    grupoValores.append(inputNormal, bom, extremo, modificador);

    linha.append(nomeEAtributo,grupoValores);

    fragmento.appendChild(linha);
  });

  listaPericiasFicha.replaceChildren(fragmento);

  renderizarContadoresPericiasFicha();
}

/* Preencher Pontos de Ficha */

async function preencherPontosFicha(ficha) {
  verificarElementosPontosFicha();
  await promessaPericiasPontosFicha;

  estadoProgressaoNiveisFicha = normalizarProgressaoNiveisFicha(ficha);

  recalcularBonusAtivosProgressaoFicha(estadoProgressaoNiveisFicha, Number(ficha.ncp) || 0, Number(ficha.neo) || 0);

  campoNcpFicha.value = String(Number.isInteger(ficha.ncp) ? ficha.ncp : 0);

  campoNeoFicha.value = String(Number.isInteger(ficha.neo) ? ficha.neo : 0);

  campoCreditoFicha.value =
    Number.isFinite(Number(ficha.credito))
      ? Number(ficha.credito)
      : 0;

  const atributos =
    ficha.atributos || {};

  estadoAtributosFicha = {
    fisico:
      Number.isInteger(atributos.fisico)
        ? atributos.fisico
        : 1,

    cognicao:
      Number.isInteger(atributos.cognicao)
        ? atributos.cognicao
        : 1,

    presenca:
      Number.isInteger(atributos.presenca)
        ? atributos.presenca
        : 2,

    deslocamentoMetros:
      Number.isFinite(
        Number(
          atributos.deslocamentoMetros
        )
      )
        ? Number(
            atributos.deslocamentoMetros
          )
        : 9,

    deslocamentoQuadrados:
      Number.isFinite(
        Number(
          atributos.deslocamentoQuadrados
        )
      )
        ? Number(
            atributos.deslocamentoQuadrados
          )
        : 6
  };

  campoFisicoFicha.value =
    estadoAtributosFicha.fisico;

  campoCognicaoFicha.value =
    estadoAtributosFicha.cognicao;

  campoPresencaFicha.value =
    estadoAtributosFicha.presenca;

  aplicarPenalidadeCargaDeslocamentoFicha();
  atualizarContadorAtributosFicha();

  const periciasSalvas =
    ficha.pericias || {};

  periciasNaturaisFicha =
    Array.isArray(ficha.periciasNaturais)
      ? [...ficha.periciasNaturais]
      : periciasPontosFicha
          .filter(pericia => Number(periciasSalvas[pericia.id]?.bonusNatural) > 0)
          .map(pericia => pericia.nome);

  limitePontosPericiasFicha = PONTOS_PERICIA_INICIAIS_FICHA;

  estadoPericiasFicha = {};

  periciasPontosFicha.forEach(
    pericia => {
      const salva =
        periciasSalvas[pericia.id] || {};

      const valorDistribuido =
        Number(
          salva.valorDistribuido
        );

      const bonusNatural =
        Number(
          salva.bonusNatural
        ) || 0;

      const valorCriacao =
        Number.isFinite(
          valorDistribuido
        )
          ? valorDistribuido +
            bonusNatural
          : 4;

      const atributoBase =
        [
          "fisico",
          "cognicao",
          "presenca"
        ].includes(
          salva.atributoBase
        )
          ? salva.atributoBase
          : pericia.atributoPadrao;

      estadoPericiasFicha[
        pericia.id
      ] = {
        valor:
          Number.isInteger(
            salva.valorAtual
          )
            ? salva.valorAtual
            : valorCriacao,

        bonusNatural:
          bonusNatural,

        atributoBase:
          atributoBase
      };
    }
  );

  renderizarPericiasPontosFicha();
  preencherDatalistPericiasRolagem();

  const pvPrecisaSerPersistido =
    !ficha.pv ||
    typeof ficha.pv !== "object" ||
    !Number.isInteger(ficha.pv.atual) ||
    !Number.isInteger(ficha.pv.maximo) ||
    typeof ficha.pv.manual !== "boolean";

  const pdPrecisaSerPersistido =
    !ficha.pd ||
    typeof ficha.pd !== "object" ||
    !Number.isInteger(ficha.pd.atual) ||
    !Number.isInteger(ficha.pd.maximo) ||
    typeof ficha.pd.manual !== "boolean";

  estadoPvFicha = criarEstadoRecursoFicha("pv",ficha.pv);
  estadoPdFicha = criarEstadoRecursoFicha("pd",ficha.pd);

  if (dadosFichaAtual) {
    dadosFichaAtual.pv = {...estadoPvFicha};
    dadosFichaAtual.pd = {...estadoPdFicha};
  }

  if (
    podeEditarFichaAtual &&
    (pvPrecisaSerPersistido || pdPrecisaSerPersistido)
  ) {
    const alteracoesRecursos = {};

    if (pvPrecisaSerPersistido) {
      alteracoesRecursos.pv = {...estadoPvFicha};
    }

    if (pdPrecisaSerPersistido) {
      alteracoesRecursos.pd = {...estadoPdFicha};
    }

    salvarAtualizacaoPontosFicha(alteracoesRecursos);
  }

  renderizarPvPdFicha();
  inicializarAreaRolagensFicha();
}

/* Alterações de NCP, NEO e Crédito */

async function alterarNivelFicha(tipoNivel,novoNivel) {
  if (!podeAlterarNiveisFicha) {
    restaurarCamposNiveisFicha();
    return;
  }

  const nivelAtual = Number(dadosFichaAtual?.[tipoNivel]) || 0;
  const maximo = tipoNivel === "ncp" ? 5 : 10;

  if (!Number.isInteger(novoNivel) || novoNivel < 0 || novoNivel > maximo) {
    restaurarCamposNiveisFicha();
    return;
  }

  if (novoNivel === nivelAtual) return;

  if (tipoNivel === "ncp" && evolucaoPessoalEmEdicao) {
    alert("Conclua ou cancele a evolução da Habilidade Pessoal antes de alterar o NCP.");
    restaurarCamposNiveisFicha();
    return;
  }

  const nomeNivel = tipoNivel === "ncp" ? "NCP" : "NEO";
  const subindo = novoNivel > nivelAtual;
  const mensagem = subindo
    ? `Subir ${nomeNivel} de ${nivelAtual} para ${novoNivel}? Os benefícios dos novos Níveis serão aplicados.`
    : `Diminuir ${nomeNivel} de ${nivelAtual} para ${novoNivel}? Os limites numéricos serão reduzidos, mas Habilidades e escolhas já recebidas serão mantidas.`;

  if (!confirm(mensagem)) {
    restaurarCamposNiveisFicha();
    return;
  }

  const progressaoAnterior = clonarProgressaoNiveisFicha();
  const pvAnterior = {...estadoPvFicha};
  const pdAnterior = {...estadoPdFicha};

  const ncpAnterior =
    Number.isInteger(dadosFichaAtual?.ncp)
      ? dadosFichaAtual.ncp
      : 0;

  const neoAnterior =
    Number.isInteger(dadosFichaAtual?.neo)
      ? dadosFichaAtual.neo
      : 0;

  const habilidadesAnteriores =
    tipoNivel === "ncp"
      ? copiarEstadoHabilidadesFicha()
      : null;

  const novaProgressao =
    prepararProgressaoNivelFicha(
      tipoNivel,
      nivelAtual,
      novoNivel
    );

  const ncpAtualizado =
    tipoNivel === "ncp"
      ? novoNivel
      : ncpAnterior;

  const neoAtualizado =
    tipoNivel === "neo"
      ? novoNivel
      : neoAnterior;

  estadoProgressaoNiveisFicha =
    novaProgressao;

  dadosFichaAtual.ncp =
    ncpAtualizado;

  dadosFichaAtual.neo =
    neoAtualizado;

  dadosFichaAtual.progressaoNiveis =
    novaProgressao;

  const evolucoesPessoaisAlteradas =
    tipoNivel === "ncp"
      ? sincronizarEvolucoesPessoaisComNcp(
          novoNivel
        )
      : 0;

  const alteracoes = {
    ncp:ncpAtualizado,
    neo:neoAtualizado,
    progressaoNiveis:novaProgressao
  };

  sincronizarBonusProgressaoRecursoFicha("pv",alteracoes);
  sincronizarBonusProgressaoRecursoFicha("pd",alteracoes);

  if (evolucoesPessoaisAlteradas > 0) {
    const habilidadesAtualizadas = copiarEstadoHabilidadesFicha();
    alteracoes.habilidades = habilidadesAtualizadas;
    dadosFichaAtual.habilidades = habilidadesAtualizadas;
  }

  try {
    if (!previewLocal) {
      await db.collection("fichas").doc(idFicha).update({
        ...alteracoes,
        atualizadoEm:firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    restaurarCamposNiveisFicha();
    renderizarContadoresPericiasFicha();
    atualizarContadorAtributosFicha();
    renderizarPvPdFicha();

    if (evolucoesPessoaisAlteradas > 0) {
      renderizarHabilidadesFicha();
    }

    alert(montarResumoAlteracaoNivelFicha(tipoNivel,nivelAtual,novoNivel,progressaoAnterior,novaProgressao));

  } catch (erro) {
    console.error("Erro ao alterar Nível:",erro);

    estadoProgressaoNiveisFicha = progressaoAnterior;
    estadoPvFicha = pvAnterior;
    estadoPdFicha = pdAnterior;
    dadosFichaAtual.ncp = ncpAnterior;
    dadosFichaAtual.neo = neoAnterior;

    dadosFichaAtual.progressaoNiveis = progressaoAnterior;
    dadosFichaAtual.pv = {...pvAnterior};
    dadosFichaAtual.pd = {...pdAnterior};

    restaurarCamposNiveisFicha();
    renderizarPvPdFicha();
    alert("Não foi possível alterar o Nível.");

    if (habilidadesAnteriores) {
      estadoHabilidadesFicha = normalizarEstadoHabilidadesFicha(habilidadesAnteriores);
      dadosFichaAtual.habilidades = habilidadesAnteriores;
      renderizarHabilidadesFicha();
    }
  }
}

campoNcpFicha.addEventListener("change",() => alterarNivelFicha("ncp",Number(campoNcpFicha.value)));
campoNeoFicha.addEventListener("change",() => alterarNivelFicha("neo",Number(campoNeoFicha.value)));

campoCreditoFicha.addEventListener("change",() => {
  const credito = Number(campoCreditoFicha.value);

  if (!Number.isFinite(credito)) {
    campoCreditoFicha.value = Number(dadosFichaAtual?.credito) || 0;
    return;
  }

  if (dadosFichaAtual) {
    dadosFichaAtual.credito = credito;
  }

  atualizarCreditoInventarioFicha();
  if (fundoCatalogoItensFicha && !fundoCatalogoItensFicha.hidden) renderizarCatalogoItensFicha();

  salvarAtualizacaoPontosFicha({
    credito: credito
  });
});
function podeAlterarDentroDoLimiteFicha(excessoAnterior,excessoNovo) {
  if (podeAlterarNiveisFicha) return true;
  return excessoAnterior > 0 ? excessoNovo < excessoAnterior : excessoNovo <= 0;
}

/* Alterações dos Atributos */

function configurarCampoAtributoFicha(campo,chave) {
  campo.addEventListener("change",() => {
    const valor = Number(campo.value);
    const valorAnterior = estadoAtributosFicha[chave];

    if (!Number.isInteger(valor) || valor < 0 || valor > 9) {
      campo.value = valorAnterior;
      return;
    }

    const limite = obterLimiteAtributosFicha();
    const totalAnterior = obterValorAtributoFicha("fisico") + obterValorAtributoFicha("cognicao") + obterValorAtributoFicha("presenca");
    const totalNovo = totalAnterior - valorAnterior + valor;

    if (!podeAlterarDentroDoLimiteFicha(totalAnterior - limite,totalNovo - limite)) {
      campo.value = valorAnterior;
      return;
    }

    estadoAtributosFicha[chave] = valor;
    if (dadosFichaAtual?.atributos) dadosFichaAtual.atributos[chave] = valor;

    atualizarContadorAtributosFicha();

    const alteracoes = {[`atributos.${chave}`]:valor};
    recalcularRecursosAutomaticos(alteracoes);
    salvarAtualizacaoPontosFicha(alteracoes);

    if (periciaSelecionadaRolagemId) atualizarParametrosRolagemPericia(periciaSelecionadaRolagemId);
  });
}

configurarCampoAtributoFicha(
  campoFisicoFicha,
  "fisico"
);

configurarCampoAtributoFicha(
  campoCognicaoFicha,
  "cognicao"
);

configurarCampoAtributoFicha(
  campoPresencaFicha,
  "presenca"
);


/* Deslocamento */

function arredondarDeslocamentoFicha(valor) {
  return Math.floor((valor + 0.0000001) * 10) / 10;
}
function obterPenalidadeCargaDeslocamentoFicha() {
  const pesoAtual = obterPesoAtualInventarioFicha();
  const capacidade = Number(capacidadeCargaMaximaFicha);
  if (!Number.isFinite(capacidade) || capacidade <= 0) return 0;
  if (pesoAtual > capacidade * 2) return 1;
  if (pesoAtual > capacidade) return 0.5;
  return 0;
}
function aplicarPenalidadeCargaDeslocamentoFicha() {
  if (!campoDeslocamentoMetrosFicha || !campoDeslocamentoQuadradosFicha) return;
  const penalidade = obterPenalidadeCargaDeslocamentoFicha();
  const multiplicador = Math.max(0,1 - penalidade);
  const metros = arredondarDeslocamentoFicha(estadoAtributosFicha.deslocamentoMetros * multiplicador);
  const quadrados = arredondarDeslocamentoFicha(estadoAtributosFicha.deslocamentoQuadrados * multiplicador);
  campoDeslocamentoMetrosFicha.value = metros;
  campoDeslocamentoQuadradosFicha.value = quadrados;
}
function atualizarDeslocamentoFicha(metros,quadrados) {
  estadoAtributosFicha.deslocamentoMetros = metros;
  estadoAtributosFicha.deslocamentoQuadrados = quadrados;
  if (dadosFichaAtual) {
    dadosFichaAtual.atributos ||= {};
    dadosFichaAtual.atributos.deslocamentoMetros = metros;
    dadosFichaAtual.atributos.deslocamentoQuadrados = quadrados;
  }
  aplicarPenalidadeCargaDeslocamentoFicha();
  salvarAtualizacaoPontosFicha({
    "atributos.deslocamentoMetros": metros,
    "atributos.deslocamentoQuadrados": quadrados
  });
}
campoDeslocamentoMetrosFicha.addEventListener("change",() => {
  const metros = Number(campoDeslocamentoMetrosFicha.value);
  if (!Number.isFinite(metros) || metros < 0) {
    aplicarPenalidadeCargaDeslocamentoFicha();
    return;
  }
  const metrosFinal = arredondarDeslocamentoFicha(metros);
  const quadradosFinal = arredondarDeslocamentoFicha(metrosFinal / 1.5);
  atualizarDeslocamentoFicha(metrosFinal,quadradosFinal);
});
campoDeslocamentoQuadradosFicha.addEventListener("change",() => {
  const quadrados = Number(campoDeslocamentoQuadradosFicha.value);
  if (!Number.isFinite(quadrados) || quadrados < 0) {
    aplicarPenalidadeCargaDeslocamentoFicha();
    return;
  }
  const quadradosFinal = arredondarDeslocamentoFicha(quadrados);
  const metrosFinal = arredondarDeslocamentoFicha(quadradosFinal * 1.5);
  atualizarDeslocamentoFicha(metrosFinal,quadradosFinal);
});

/* PV e PD manuais */

function salvarAtualRecursoFicha(tipo) {
  const estado = obterEstadoRecursoFicha(tipo);
  const campo = tipo === "pv" ? campoPvAtualFicha : campoPdAtualFicha;
  const atual = Number(campo.value);

  if (!Number.isInteger(atual) || atual < 0) {
    renderizarPvPdFicha();
    return;
  }

  const novoEstado = {...estado,atual};
  definirEstadoRecursoFicha(tipo,novoEstado);
  renderizarPvPdFicha();
  salvarAtualizacaoPontosFicha({[tipo]:novoEstado});
}
function salvarMaximoRecursoFicha(tipo) {
  const estado = obterEstadoRecursoFicha(tipo);
  const campo = tipo === "pv" ? campoPvMaximoFicha : campoPdMaximoFicha;
  const maximo = Number(campo.value);
  const bonus = obterBonusProgressaoRecursoFicha(tipo);

  if (!Number.isInteger(maximo) || maximo < 0) {
    renderizarPvPdFicha();
    return;
  }

  if (maximo < bonus) {
    alert(`O máximo não pode ficar abaixo do bônus ativo de +${bonus}.`);
    renderizarPvPdFicha();
    return;
  }

  const novoEstado = {
    ...estado,
    maximo,
    baseMaximo:maximo - bonus,
    manual:true
  };

  definirEstadoRecursoFicha(tipo,novoEstado);
  renderizarPvPdFicha();
  salvarAtualizacaoPontosFicha({[tipo]:novoEstado});
}
function resetarMaximoRecursoFicha(tipo) {
  if (!podeEditarFichaAtual) return;

  const estado = obterEstadoRecursoFicha(tipo);
  const baseMaximo = calcularBasePadraoRecursoFicha(tipo);
  const maximo = baseMaximo + obterBonusProgressaoRecursoFicha(tipo);

  const novoEstado = {
    ...estado,
    maximo,
    baseMaximo,
    manual:false
  };

  definirEstadoRecursoFicha(tipo,novoEstado);
  renderizarPvPdFicha();
  salvarAtualizacaoPontosFicha({[tipo]:novoEstado});
}

campoPvAtualFicha.addEventListener("change",() => salvarAtualRecursoFicha("pv"));
campoPvMaximoFicha.addEventListener("change",() => salvarMaximoRecursoFicha("pv"));
campoPdAtualFicha.addEventListener("change",() => salvarAtualRecursoFicha("pd"));
campoPdMaximoFicha.addEventListener("change",() => salvarMaximoRecursoFicha("pd"));

botaoResetarPvFicha.addEventListener("click",() => resetarMaximoRecursoFicha("pv"));
botaoResetarPdFicha.addEventListener("click",() => resetarMaximoRecursoFicha("pd"));

/* Rolagens */

function preencherDatalistPericiasRolagem() {
  if (!pesquisaPericiaRolagem) return;

  let datalist =
    document.getElementById(
      "datalist-pericias-rolagem-ficha"
    );

  if (!datalist) {
    datalist =
      document.createElement(
        "datalist"
      );

    datalist.id =
      "datalist-pericias-rolagem-ficha";

    document.body.appendChild(
      datalist
    );
  }

  datalist.replaceChildren();

  periciasPontosFicha.forEach(
    pericia => {
      const opcao =
        document.createElement(
          "option"
        );

      opcao.value =
        pericia.nome;

      datalist.appendChild(
        opcao
      );
    }
  );

  pesquisaPericiaRolagem
    .setAttribute(
      "list",
      datalist.id
    );
}

function buscarPericiaRolagemPorTexto(
  texto
) {
  const busca =
    normalizarTextoPontosFicha(
      texto
    );

  return (
    periciasPontosFicha.find(
      pericia =>
        normalizarTextoPontosFicha(
          pericia.nome
        ) === busca
    ) || null
  );
}

function atualizarParametrosRolagemPericia(
  id
) {
  const pericia =
    periciasPontosFicha.find(
      item => item.id === id
    );

  const dados =
    estadoPericiasFicha[id];

  if (!pericia || !dados) return;

  periciaSelecionadaRolagemId =
    id;

  pesquisaPericiaRolagem.value =
    pericia.nome;

  quantidadeD20Ficha.value =
    obterValorAtributoFicha(
      dados.atributoBase
    );

  valorTestePericia.value =
    dados.valor;
}

pesquisaPericiaRolagem.addEventListener(
  "input",
  () => {
    const pericia =
      buscarPericiaRolagemPorTexto(
        pesquisaPericiaRolagem.value
      );

    if (!pericia) {
      periciaSelecionadaRolagemId =
        null;

      return;
    }

    atualizarParametrosRolagemPericia(
      pericia.id
    );
  }
);

/* Dados personalizados */

function criarLinhaDadoOutroFicha(
  configuracao = {
    quantidade: 1,
    lados: 20
  },
  removivel = true
) {
  const linha =
    document.createElement("div");

  linha.className =
    "linha-dado-personalizado";

  const quantidade =
    document.createElement("input");

  quantidade.type = "number";
  quantidade.min = "1";
  quantidade.max = "99";
  quantidade.step = "1";

  quantidade.value =
    configuracao.quantidade;

  const dado =
    document.createElement("select");

  [
    4,
    6,
    8,
    10,
    12,
    20,
    100
  ].forEach(lados => {
    const opcao =
      document.createElement(
        "option"
      );

    opcao.value =
      String(lados);

    opcao.textContent =
      `d${lados}`;

    opcao.selected =
      lados ===
      Number(
        configuracao.lados
      );

    dado.appendChild(
      opcao
    );
  });

  linha.append(
    quantidade,
    dado
  );

  if (removivel) {
    const botaoRemover =
      document.createElement(
        "button"
      );

    botaoRemover.type =
      "button";

    botaoRemover.className =
      "remover-dado-rolagem";

    botaoRemover.textContent =
      "×";

    botaoRemover.addEventListener(
      "click",
      () => {
        linha.remove();
      }
    );

    linha.appendChild(
      botaoRemover
    );
  }

  return linha;
}

function renderizarConfiguracaoOutroFicha(
  configuracoes = [
    {
      quantidade: 1,
      lados: 20
    }
  ]
) {
  areaRolagemOutroFicha
    .replaceChildren();

  configuracoes.forEach(
    (configuracao, indice) => {
      areaRolagemOutroFicha
        .appendChild(
          criarLinhaDadoOutroFicha(
            configuracao,
            indice !== 0
          )
        );
    }
  );

  const botaoAdicionar =
    document.createElement(
      "button"
    );

  botaoAdicionar.type =
    "button";

  botaoAdicionar.className =
    "adicionar-dado-rolagem";

  botaoAdicionar.textContent =
    "+";

  botaoAdicionar.title =
    "Adicionar outro dado";

  botaoAdicionar.addEventListener(
    "click",
    () => {
      const novaLinha =
        criarLinhaDadoOutroFicha(
          {
            quantidade: 1,
            lados: 20
          },
          true
        );

      areaRolagemOutroFicha
        .insertBefore(
          novaLinha,
          botaoAdicionar
        );
    }
  );

  areaRolagemOutroFicha
    .appendChild(
      botaoAdicionar
    );
}

function obterConfiguracaoOutroFicha() {
  const linhas = [
    ...areaRolagemOutroFicha
      .querySelectorAll(
        ".linha-dado-personalizado"
      )
  ];

  const configuracoes = [];

  for (const linha of linhas) {
    const quantidade =
      Number(
        linha.querySelector(
          "input"
        )?.value
      );

    const lados =
      Number(
        linha.querySelector(
          "select"
        )?.value
      );

    if (
      !Number.isInteger(
        quantidade
      ) ||
      quantidade < 1 ||
      quantidade > 99 ||
      ![
        4,
        6,
        8,
        10,
        12,
        20,
        100
      ].includes(lados)
    ) {
      return null;
    }

    configuracoes.push({
      quantidade: quantidade,
      lados: lados
    });
  }

  return configuracoes;
}


/* Troca do tipo de teste */

function limparResultadoRolagemFicha() {
  dadosResultadoFicha
    .replaceChildren();

  resultadoSucessoFicha
    .textContent = "";

  resultadoSucessoFicha
    .className =
      "resultado-sucesso-ficha";

  resultadoSucessoFicha.hidden =
    true;

  botaoSalvarRolagemFicha.hidden =
    true;

  ultimaRolagemFicha = null;
}

function alternarTipoRolagemFicha() {
  const pericia =
    tipoRolagemFicha.value ===
    "pericia";

  areaRolagemPericiaFicha.hidden =
    !pericia;

  areaRolagemOutroFicha.hidden =
    pericia;

  limparResultadoRolagemFicha();
}

function inicializarAreaRolagensFicha() {
  renderizarConfiguracaoOutroFicha();

  listaHistoricoRolagensFicha
    .replaceChildren();

  listaRolagensSalvasFicha
    .replaceChildren();

  limparResultadoRolagemFicha();
  alternarTipoRolagemFicha();
}

tipoRolagemFicha.addEventListener(
  "change",
  alternarTipoRolagemFicha
);


/* Resultado dos dados */

function rolarDadoFicha(lados) {
  return (
    Math.floor(
      Math.random() * lados
    ) + 1
  );
}

function categoriaIndividualPericiaFicha(
  resultado,
  valor
) {
  if (resultado === 20) {
    return "desastre";
  }

  if (
    resultado <=
    Math.floor(valor / 5)
  ) {
    return "extremo";
  }

  if (
    resultado <=
    Math.floor(valor / 2)
  ) {
    return "bom";
  }

  if (resultado <= valor) {
    return "normal";
  }

  return "fracasso";
}

function categoriaFinalPericiaFicha(
  resultados,
  valor
) {
  if (
    resultados.length >= 2 &&
    resultados.every(
      resultado =>
        resultado === 20
    )
  ) {
    return "desastre-maximo";
  }

  const limiteExtremo =
    Math.floor(valor / 5);

  if (
    resultados.length >= 2 &&
    limiteExtremo > 0 &&
    resultados.every(
      resultado =>
        resultado <=
        limiteExtremo
    )
  ) {
    return "extremo-maximo";
  }

  return categoriaIndividualPericiaFicha(
    Math.min(...resultados),
    valor
  );
}

function nomeCategoriaRolagemFicha(
  categoria
) {
  const nomes = {
    "desastre-maximo":
      "Desastre Máximo",

    desastre:
      "Desastre",

    fracasso:
      "Fracasso",

    normal:
      "Normal",

    bom:
      "Bom",

    extremo:
      "Extremo",

    "extremo-maximo":
      "Extremo Máximo"
  };

  return (
    nomes[categoria] ||
    categoria
  );
}

function criarResultadoDadoFicha(
  valor,
  categoria = ""
) {
  const dado =
    document.createElement("span");

  dado.className =
    "dado-resultado";

  dado.textContent =
    valor;

  if (categoria) {
    dado.classList.add(
      `resultado-${categoria}`
    );
  }

  return dado;
}

function renderizarResultadoPericiaFicha(
  resultados,
  valor,
  categoriaFinal
) {
  dadosResultadoFicha
    .replaceChildren();

  resultados.forEach(
    resultado => {
      dadosResultadoFicha
        .appendChild(
          criarResultadoDadoFicha(
            resultado,
            categoriaIndividualPericiaFicha(
              resultado,
              valor
            )
          )
        );
    }
  );

  const menor =
    Math.min(...resultados);

  resultadoSucessoFicha.hidden =
    false;

  resultadoSucessoFicha.className =
    `resultado-sucesso-ficha resultado-${categoriaFinal}`;

  resultadoSucessoFicha.textContent =
    `${menor} - ${nomeCategoriaRolagemFicha(categoriaFinal)}`;
}

function renderizarResultadoOutroFicha(
  resultados,
  soma
) {
  dadosResultadoFicha
    .replaceChildren();

  resultados.forEach(
    resultado => {
      const grupo =
        document.createElement(
          "div"
        );

      grupo.className =
        "resultado-dado-outro-ficha";

      const dado =
        criarResultadoDadoFicha(
          resultado.valor
        );

      const tipo =
        document.createElement(
          "span"
        );

      tipo.className =
        "tipo-dado-resultado";

      tipo.textContent =
        `d${resultado.lados}`;

      grupo.append(
        dado,
        tipo
      );

      dadosResultadoFicha
        .appendChild(
          grupo
        );
    }
  );

  resultadoSucessoFicha.hidden =
    false;

  resultadoSucessoFicha.className =
    "resultado-sucesso-ficha resultado-soma";

  resultadoSucessoFicha.textContent =
    `Soma: ${soma}`;
}

/* Histórico */

async function limitarHistoricoRolagensFicha() {
  if (
    previewLocal ||
    !auth.currentUser ||
    !idFicha
  ) return;

  try {
    const referenciaHistorico =
      db
        .collection("fichas")
        .doc(idFicha)
        .collection("historicoRolagens");

    const resultado =
      await referenciaHistorico
        .orderBy(
          "criadoEm",
          "desc"
        )
        .get();

    const excedentes =
      resultado.docs.slice(15);

    if (
      excedentes.length === 0
    ) return;

    /*
      O Firestore limita batches a 500 operações.
      Usamos 450 para ficar com margem.
    */

    for (
      let inicio = 0;
      inicio < excedentes.length;
      inicio += 450
    ) {
      const lote =
        db.batch();

      const grupo =
        excedentes.slice(
          inicio,
          inicio + 450
        );

      grupo.forEach(
        documento => {
          lote.delete(
            documento.ref
          );
        }
      );

      await lote.commit();
    }

  } catch (erro) {
    console.error(
      "Erro ao limitar histórico de rolagens:",
      erro
    );
  }
}

async function registrarRolagemHistoricoFicha(dados) {
  if (
    previewLocal ||
    !auth.currentUser ||
    !idFicha
  ) return;

  const uid = auth.currentUser.uid;
  const criadoEm = firebase.firestore.FieldValue.serverTimestamp();

  try {
    /* Rolagem privada do Mestre */

    if (
      idCampanhaFicha &&
      papelCampanhaFichaAtual === "mestre"
    ) {
      await db.collection("campanhas")
        .doc(idCampanhaFicha)
        .collection("historicoMestre")
        .add({
          ...dados,
          fichaId:idFicha,
          criadoPorUid:uid,
          criadoEm:criadoEm
        });

      return;
    }

    /* Rolagem de jogador feita dentro da Campanha */

    if (idCampanhaFicha) {
      const referenciaHistoricoFicha = db.collection("fichas")
        .doc(idFicha)
        .collection("historicoRolagens")
        .doc();

      const referenciaHistoricoCampanha = db.collection("campanhas")
        .doc(idCampanhaFicha)
        .collection("historicoJogadores")
        .doc();

      const lote = db.batch();

      lote.set(referenciaHistoricoFicha,{
        ...dados,
        criadoPorUid:uid,
        criadoEm:criadoEm
      });

      lote.set(referenciaHistoricoCampanha,{
        ...dados,
        fichaId:idFicha,
        criadoPorUid:uid,
        criadoEm:criadoEm
      });

      await lote.commit();
      await limitarHistoricoRolagensFicha();

      return;
    }

    /* Rolagem normal fora de uma Campanha */

    await db.collection("fichas")
      .doc(idFicha)
      .collection("historicoRolagens")
      .add({
        ...dados,
        criadoPorUid:uid,
        criadoEm:criadoEm
      });

    await limitarHistoricoRolagensFicha();

  } catch (erro) {
    console.error("Erro ao registrar rolagem:",erro);
  }
}


/* Teste de Perícia */

async function executarRolagemPericiaFicha() {
  const pericia =
    periciasPontosFicha.find(
      item =>
        item.id ===
        periciaSelecionadaRolagemId
    );

  const quantidade =
    Number(
      quantidadeD20Ficha.value
    );

  const valor =
    Number(
      valorTestePericia.value
    );

  if (!pericia) {
    alert(
      "Selecione uma Perícia válida."
    );

    return;
  }

  if (
    !Number.isInteger(
      quantidade
    ) ||
    quantidade < 1 ||
    quantidade > 99
  ) {
    alert(
      "A quantidade de dados deve ser um número inteiro entre 1 e 99."
    );

    return;
  }

  if (
    !Number.isInteger(valor) ||
    valor < 0 ||
    valor > 99
  ) {
    alert(
      "O valor da Perícia deve ser um número inteiro entre 0 e 99."
    );

    return;
  }

  const resultados =
    Array.from(
      {
        length: quantidade
      },
      () => rolarDadoFicha(20)
    );

  const categoriaFinal =
    categoriaFinalPericiaFicha(
      resultados,
      valor
    );

  renderizarResultadoPericiaFicha(
    resultados,
    valor,
    categoriaFinal
  );

  ultimaRolagemFicha = {
    tipo: "pericia",
    periciaId: pericia.id,
    periciaNome: pericia.nome,
    quantidadeDados: quantidade,
    valor: valor
  };

  botaoSalvarRolagemFicha.hidden =
    false;

  await registrarRolagemHistoricoFicha({
    tipo: "pericia",
    nomeTeste: pericia.nome,
    periciaId: pericia.id,
    quantidadeDados: quantidade,
    valor: valor,
    resultados: resultados,
    resultadoValor:
      Math.min(...resultados),
    resultadoCategoria:
      categoriaFinal
  });
}


/* Outro teste */

async function executarRolagemOutroFicha() {
  const configuracoes =
    obterConfiguracaoOutroFicha();

  if (
    !configuracoes ||
    configuracoes.length === 0
  ) {
    alert(
      "Configure pelo menos um dado válido."
    );

    return;
  }

  const resultados = [];

  configuracoes.forEach(
    configuracao => {
      for (
        let i = 0;
        i < configuracao.quantidade;
        i++
      ) {
        resultados.push({
          lados:
            configuracao.lados,

          valor:
            rolarDadoFicha(
              configuracao.lados
            )
        });
      }
    }
  );

  const soma =
    resultados.reduce(
      (
        total,
        resultado
      ) =>
        total +
        resultado.valor,
      0
    );

  renderizarResultadoOutroFicha(
    resultados,
    soma
  );

  ultimaRolagemFicha = {
    tipo: "outro",

    dados:
      configuracoes.map(
        configuracao => ({
          ...configuracao
        })
      )
  };

  botaoSalvarRolagemFicha.hidden =
    false;

  await registrarRolagemHistoricoFicha({
    tipo: "outro",
    nomeTeste: "Outro teste",
    dados: configuracoes,
    resultados: resultados,
    soma: soma
  });
}


botaoRolarFicha.addEventListener("click", () => {
  if (!podeEditarFichaAtual) return;
  if (tipoRolagemFicha.value === "pericia") {
    executarRolagemPericiaFicha();
  } else {
    executarRolagemOutroFicha();
  }
});

/* Rolagens salvas */

function textoConfiguracaoRolagemSalva(
  rolagem
) {
  if (
    rolagem.tipo === "pericia"
  ) {
    return `${rolagem.quantidadeDados}d20 • Valor ${rolagem.valor}`;
  }

  return (
    rolagem.dados || []
  )
    .map(
      dado =>
        `${dado.quantidade}d${dado.lados}`
    )
    .join(" + ");
}

botaoSalvarRolagemFicha.addEventListener(
  "click",
  async () => {
    if (!ultimaRolagemFicha) return;

    const nome =
      prompt(
        "Nome desta rolagem salva:",
        ultimaRolagemFicha
          .periciaNome ||
        "Novo teste"
      )?.trim();

    if (!nome) return;

    if (previewLocal) return;

    if (
      !auth.currentUser ||
      !idFicha
    ) return;

    try {
      await db
        .collection("fichas")
        .doc(idFicha)
        .collection(
          "rolagensSalvas"
        )
        .add({
          ...ultimaRolagemFicha,

          nome: nome,

          criadoPorUid:
            auth.currentUser.uid,

          criadoEm:
            firebase.firestore
              .FieldValue
              .serverTimestamp()
        });

    } catch (erro) {
      console.error(
        "Erro ao salvar rolagem:",
        erro
      );

      alert(
        "Não foi possível salvar essa rolagem."
      );
    }
  }
);

function renderizarHistoricoRolagensFicha(
  documentos
) {
  const fragmento =
    document.createDocumentFragment();

  documentos.forEach(
    documento => {
      const rolagem =
        documento.data();

      const item =
        document.createElement(
          "article"
        );

      item.className =
        "item-historico-rolagem";

      const nome =
        document.createElement(
          "strong"
        );

      nome.textContent =
        rolagem.nomeTeste ||
        "Rolagem";

      const detalhes =
        document.createElement(
          "span"
        );

      if (
        rolagem.tipo ===
        "pericia"
      ) {
        detalhes.textContent =
          `${rolagem.quantidadeDados}d20 • Valor ${rolagem.valor}`;

      } else {
        detalhes.textContent =
          (
            rolagem.dados || []
          )
            .map(
              dado =>
                `${dado.quantidade}d${dado.lados}`
            )
            .join(" + ");
      }

      const numeros =
        document.createElement(
          "div"
        );

      if (
        rolagem.tipo ===
        "pericia"
      ) {
        (
          rolagem.resultados ||
          []
        ).forEach(
          valorDado => {
            const span =
              document.createElement(
                "span"
              );

            span.className =
              `numero-historico resultado-${categoriaIndividualPericiaFicha(valorDado,rolagem.valor)}`;

            span.textContent =
              valorDado;

            numeros.appendChild(
              span
            );
          }
        );

      } else {
        (
          rolagem.resultados ||
          []
        ).forEach(
          resultado => {
            const span =
              document.createElement(
                "span"
              );

            span.className =
              "numero-historico";

            span.textContent =
              resultado.valor;

            numeros.appendChild(
              span
            );
          }
        );
      }

      const final =
        document.createElement(
          "strong"
        );

      if (
        rolagem.tipo ===
        "pericia"
      ) {
        final.className =
          `resultado-${rolagem.resultadoCategoria}`;

        final.textContent =
          nomeCategoriaRolagemFicha(
            rolagem.resultadoCategoria
          );

      } else {
        final.textContent =
          `Soma: ${rolagem.soma ?? 0}`;
      }

      item.append(
        nome,
        detalhes,
        numeros,
        final
      );

      fragmento.appendChild(
        item
      );
    }
  );

  listaHistoricoRolagensFicha
    .replaceChildren(
      fragmento
    );
}

function carregarRolagemSalvaNaTela(
  rolagem
) {
  tipoRolagemFicha.value =
    rolagem.tipo;

  alternarTipoRolagemFicha();

  if (
    rolagem.tipo === "pericia"
  ) {
    const pericia =
      periciasPontosFicha.find(
        item =>
          item.id ===
          rolagem.periciaId
      );

    if (pericia) {
      periciaSelecionadaRolagemId =
        pericia.id;

      pesquisaPericiaRolagem.value =
        pericia.nome;
    }

    quantidadeD20Ficha.value =
      rolagem.quantidadeDados;

    valorTestePericia.value =
      rolagem.valor;

    return;
  }

  renderizarConfiguracaoOutroFicha(
    Array.isArray(
      rolagem.dados
    ) &&
    rolagem.dados.length
      ? rolagem.dados
      : [
          {
            quantidade: 1,
            lados: 20
          }
        ]
  );
}

function renderizarRolagensSalvasFicha(
  documentos
) {
  const fragmento =
    document.createDocumentFragment();

  documentos.forEach(
    documento => {
      const rolagem =
        documento.data();

      const container =
        document.createElement(
          "div"
        );

      container.className =
        "container-rolagem-salva";

      const botao =
        document.createElement(
          "button"
        );

      botao.type = "button";

      botao.className =
        "rolagem-salva-exemplo";

      const nome =
        document.createElement(
          "strong"
        );

      nome.textContent =
        rolagem.nome ||
        "Rolagem salva";

      const detalhes =
        document.createElement(
          "span"
        );

      detalhes.textContent =
        textoConfiguracaoRolagemSalva(
          rolagem
        );

      botao.append(
        nome,
        detalhes
      );

      botao.addEventListener(
        "click",
        () => {
          carregarRolagemSalvaNaTela(
            rolagem
          );
        }
      );

      const botaoExcluir =
        document.createElement(
          "button"
        );

      botaoExcluir.type =
        "button";

      botaoExcluir.className =
        "botao-excluir-rolagem-salva";

      botaoExcluir.textContent =
        "×";

      botaoExcluir.title =
        "Excluir rolagem salva";

      botaoExcluir.setAttribute(
        "aria-label",
        "Excluir rolagem salva"
      );

      botaoExcluir.addEventListener(
        "click",
        async evento => {
          evento.preventDefault();
          evento.stopPropagation();

          const nomeRolagem =
            rolagem.nome ||
            "Rolagem salva";

          const confirmar =
            window.confirm(
              `Excluir "${nomeRolagem}"?`
            );

          if (!confirmar) return;

          if (
            previewLocal ||
            !auth.currentUser ||
            !idFicha
          ) return;

          botaoExcluir.disabled =
            true;

          try {
            await db
              .collection("fichas")
              .doc(idFicha)
              .collection(
                "rolagensSalvas"
              )
              .doc(documento.id)
              .delete();

          } catch (erro) {
            console.error(
              "Erro ao excluir rolagem salva:",
              erro
            );

            botaoExcluir.disabled =
              false;

            alert(
              "Não foi possível excluir essa rolagem."
            );
          }
        }
      );

      container.append(
        botao,
        botaoExcluir
      );

      fragmento.appendChild(
        container
      );
    }
  );

  listaRolagensSalvasFicha
    .replaceChildren(
      fragmento
    );
}

/* PV e PD em tempo real */

function recursoFichaMudou(atual,novo) {
  return (
    atual.atual !== novo.atual ||
    atual.maximo !== novo.maximo ||
    atual.baseMaximo !== novo.baseMaximo ||
    atual.manual !== novo.manual
  );
}
function obterRecursoTempoRealFicha(recurso,tipo) {
  if (!recurso || typeof recurso !== "object") return null;

  const atual = Number(recurso.atual);
  const maximo = Number(recurso.maximo);

  if (!Number.isInteger(atual) || atual < 0 || !Number.isInteger(maximo) || maximo < 0) return null;

  const baseSalva = Number(recurso.baseMaximo);
  const bonus = obterBonusProgressaoRecursoFicha(tipo);

  const baseMaximo =
    Number.isInteger(baseSalva) && baseSalva >= 0
      ? baseSalva
      : Math.max(0,maximo - bonus);

  return {
    atual,
    maximo,
    baseMaximo,
    manual:recurso.manual === true
  };
}
function aplicarRecursosTempoRealFicha(ficha) {
  const novoPv = obterRecursoTempoRealFicha(ficha.pv,"pv")
  const novoPd = obterRecursoTempoRealFicha(ficha.pd,"pd")

  let precisaRenderizar = false;

  if (
    novoPv &&
    recursoFichaMudou(
      estadoPvFicha,
      novoPv
    )
  ) {
    estadoPvFicha = {
      ...novoPv
    };

    if (dadosFichaAtual) {
      dadosFichaAtual.pv = {
        ...novoPv
      };
    }

    precisaRenderizar =
      true;
  }

  if (
    novoPd &&
    recursoFichaMudou(
      estadoPdFicha,
      novoPd
    )
  ) {
    estadoPdFicha = {
      ...novoPd
    };

    if (dadosFichaAtual) {
      dadosFichaAtual.pd = {
        ...novoPd
      };
    }

    precisaRenderizar =
      true;
  }

  if (precisaRenderizar) {
    renderizarPvPdFicha();
  }
}
function iniciarEscutaRecursosFicha() {
  if (
    previewLocal ||
    !auth.currentUser ||
    !idFicha
  ) {
    return;
  }

  if (
    cancelarEscutaRecursosFicha
  ) {
    cancelarEscutaRecursosFicha();
  }

  cancelarEscutaRecursosFicha =
    db
      .collection("fichas")
      .doc(idFicha)
      .onSnapshot(
        documento => {
          if (!documento.exists) {
            return;
          }

          aplicarRecursosTempoRealFicha(
            documento.data()
          );
        },
        erro => {
          console.error(
            "Erro ao acompanhar PV e PD em tempo real:",
            erro
          );
        }
      );
}

/* Escutas em tempo real */

function iniciarEscutasRolagensFicha() {
  if (
    previewLocal ||
    !auth.currentUser ||
    !idFicha
  ) return;

  limitarHistoricoRolagensFicha();

  if (
    cancelarEscutaHistoricoRolagens
  ) {
    cancelarEscutaHistoricoRolagens();
  }

  if (
    cancelarEscutaRolagensSalvas
  ) {
    cancelarEscutaRolagensSalvas();
  }

  cancelarEscutaHistoricoRolagens =
    db
      .collection("fichas")
      .doc(idFicha)
      .collection(
        "historicoRolagens"
      )
      .orderBy(
        "criadoEm",
        "desc"
      )
      .limit(15)
      .onSnapshot(
        resultado => {
          renderizarHistoricoRolagensFicha(
            resultado.docs
          );
        },
        erro => {
          console.error(
            "Erro ao acompanhar histórico de rolagens:",
            erro
          );
        }
      );

  cancelarEscutaRolagensSalvas =
    db
      .collection("fichas")
      .doc(idFicha)
      .collection(
        "rolagensSalvas"
      )
      .orderBy(
        "criadoEm",
        "desc"
      )
      .onSnapshot(
        resultado => {
          renderizarRolagensSalvasFicha(
            resultado.docs
          );
        },
        erro => {
          console.error(
            "Erro ao acompanhar rolagens salvas:",
            erro
          );
        }
      );
}

if (previewLocal) {
  promessaPericiasPontosFicha
    .then(async () => {
      const fichaPreview =
        dadosFichaAtual || {
          perfil: "adaptativo",

          ocupacoes: [
            "estudante"
          ],

          atributos: {
            fisico: 1,
            cognicao: 1,
            presenca: 2,
            deslocamentoMetros: 9,
            deslocamentoQuadrados: 6
          },

          pericias: {},
          credito: 250,
          ncp: 0,
          neo: 1
        };

      await preencherPontosFicha(
        fichaPreview
      );

      await preencherHabilidadesFicha(
        fichaPreview
      );
    });
}

window.addEventListener("beforeunload",() => {
  cancelarEscutasPersonagensCampanhaFicha();
  painelGruposCampanhaFicha?.destruir();
});
window.addEventListener("beforeunload",cancelarEscutasHistoricoCampanhaFicha);


/* Organização unificada da ficha */

function montarLayoutUnificadoFicha() {
  const tela = document.getElementById("tela-ficha");
  const area = tela?.querySelector(".area-principal-ficha-campanha");
  const grade = tela?.querySelector("#aba-painel-principal .grade-painel-principal");
  const atributos = grade?.querySelector(".painel-atributos-ficha");
  const rolagens = grade?.querySelector(".painel-rolagens-ficha");
  const habilidades = tela?.querySelector("#aba-habilidades");
  const inventario = tela?.querySelector("#aba-inventario");

  if (!area || !grade || !atributos || !rolagens || !habilidades || !inventario) return;

  // Reúne PV e PD à direita dos Atributos
  const recursos = document.createElement("div");
  recursos.className = "recursos-resumo-unificado";
  atributos.querySelectorAll(":scope > .area-pontos-recurso").forEach(elemento => recursos.appendChild(elemento));
  atributos.appendChild(recursos);

  // Posiciona Habilidades e Inventário abaixo das Perícias
  const inferior = document.createElement("div");
  inferior.className = "faixa-inferior-unificada";

  const criarColuna = (classe,titulo,conteudo) => {
    const coluna = document.createElement("section");
    coluna.className = classe;
    const cabecalho = document.createElement("h2");
    cabecalho.textContent = titulo;
    coluna.append(cabecalho,conteudo);
    return coluna;
  };

  inferior.append(
    criarColuna("coluna-habilidades-unificada","HABILIDADES",habilidades),
    criarColuna("coluna-inventario-unificada","INVENTÁRIO",inventario)
  );
  grade.appendChild(inferior);

  // Coluna independente para Rolagens e Históricos
  const lateral = document.createElement("aside");
  lateral.className = "coluna-rolagens-unificada";
  lateral.appendChild(rolagens);

  const historicoCampanha = tela.querySelector("#historico-campanha-ficha");
  if (historicoCampanha) lateral.appendChild(historicoCampanha);

  area.appendChild(lateral);
  document.body.classList.add("layout-unificado-ficha");
}

montarLayoutUnificadoFicha();


function organizarCabecalhoInventarioUnificadoFicha() {
  const coluna = document.querySelector(".coluna-inventario-unificada");
  const titulo = coluna?.querySelector(":scope > h2");
  const grade = coluna?.querySelector(".grade-inventario-ficha");
  const adicionar = coluna?.querySelector("#adicionar-item-ficha");
  const criar = coluna?.querySelector("#criar-item-ficha");
  const formulario = coluna?.querySelector("#criador-item-ficha");
  const acoes = coluna?.querySelector(".acoes-inventario-ficha");

  if (!titulo || !grade || !adicionar || !criar || !formulario || !acoes) return;

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-inventario-unificado";

  const botoes = document.createElement("div");
  botoes.className = "botoes-inventario-unificado";

  titulo.before(cabecalho);
  cabecalho.append(titulo,botoes);
  botoes.append(adicionar,criar);

  grade.prepend(formulario);
  if (!acoes.children.length) acoes.remove();
}

organizarCabecalhoInventarioUnificadoFicha();

async function aguardarSalvamentosPendentesFicha() {
  const inventarioPendente = timerSalvamentoInventarioFicha !== null;
  clearTimeout(timerSalvamentoInventarioFicha);
  timerSalvamentoInventarioFicha = null;

  if (inventarioPendente) await salvarInventarioFichaAgora();
  await filaSalvamentoInventarioFicha;

  const habilidadesPendentes = timerSalvamentoHabilidades !== null;
  clearTimeout(timerSalvamentoHabilidades);
  timerSalvamentoHabilidades = null;

  if (habilidadesPendentes) await salvarHabilidadesFichaImediatamente();
  await filaSalvamentoHabilidades;
  await filaSalvamentoPontos;
}

/* Inicialização da ficha real */

if (!previewLocal) {
  auth.onAuthStateChanged(usuario => {
    carregarFichaAutenticada(usuario);
  });
}