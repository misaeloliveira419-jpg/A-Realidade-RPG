
/* Cartões compactos da campanha: fichas e criaturas */

window.criarPainelGruposCampanha = function({campanhaId,area,lista,mestre=false,excluirTipo="",excluirId="",aguardarSalvamento}) {
  if (!campanhaId || !area || !lista) return {atualizarJogadores(){},destruir(){}};

  let ativo = true, versaoNpcs = 0, jogadores = [], ordemNpcs = [];
  const npcs = new Map(), criaturas = new Map(), escutas = [], escutasNpcs = [];
  const limparNpcs = () => escutasNpcs.splice(0).forEach(cancelar => cancelar());

  function criarBarra(rotulo,recurso,classe) {
    const atual = Number(recurso?.atual), maximo = Number(recurso?.maximo);
    const valido = Number.isFinite(atual) && Number.isFinite(maximo) && atual >= 0 && maximo >= 0;
    const area = document.createElement("div");
    area.className = "recurso-card-personagem-ficha";
    const cabecalho = document.createElement("div");
    cabecalho.className = "cabecalho-recurso-card-personagem-ficha";
    const nome = document.createElement("strong");
    nome.textContent = rotulo;
    const valor = document.createElement("span");
    valor.textContent = valido ? `${atual} / ${maximo}` : "— / —";
    const barra = document.createElement("div");
    barra.className = `barra-card-personagem-ficha ${classe}`;
    const preenchimento = document.createElement("div");
    preenchimento.style.width = `${valido && maximo > 0 ? Math.max(0,Math.min(100,atual / maximo * 100)) : 0}%`;
    cabecalho.append(nome,valor);
    barra.appendChild(preenchimento);
    area.append(cabecalho,barra);
    return area;
  }

  function criarCard(ficha,tipo) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card-personagem-campanha-ficha card-personagem-compacto";
    const foto = document.createElement("div");
    foto.className = "foto-card-personagem-campanha-ficha";

    if (ficha.foto) {
      const imagem = document.createElement("img");
      imagem.src = ficha.foto;
      imagem.alt = `Foto de ${ficha.nome || "personagem"}`;
      foto.appendChild(imagem);
    } else {
      const texto = document.createElement("span");
      texto.textContent = "SEM FOTO";
      foto.appendChild(texto);
    }

    const informacoes = document.createElement("div");
    informacoes.className = "informacoes-card-personagem-campanha-ficha";
    const nome = document.createElement("strong");
    nome.className = "nome-card-personagem-campanha-ficha";
    nome.textContent = ficha.nome || "SEM NOME";
    const recursos = document.createElement("div");
    recursos.className = "recursos-card-personagem-campanha-ficha";
    recursos.appendChild(criarBarra("PV",ficha.pv,"pv-card-personagem-ficha"));
    if (tipo !== "criatura") recursos.appendChild(criarBarra("PD",ficha.pd,"pd-card-personagem-ficha"));
    informacoes.append(nome,recursos);
    card.append(foto,informacoes);

    card.addEventListener("click",async () => {
      card.disabled = true;
      try {
        await Promise.resolve(aguardarSalvamento?.());
      } catch (erro) {
        console.error("Erro ao salvar antes de trocar de ficha:",erro);
        card.disabled = false;
        alert("Não foi possível salvar as alterações. Corrija o erro antes de trocar de personagem.");
        return;
      }
      const parametros = new URLSearchParams({campanha:campanhaId});
      if (tipo === "criatura") parametros.set("criatura",ficha.id);
      else parametros.set("ficha",ficha.id);
      window.location.href = `${tipo === "criatura" ? "index-criatura.html" : "index-ficha.html"}?${parametros}`;
    });

    return card;
  }

  function criarGrupo(titulo,tipo,itens) {
    const grupo = document.createElement("div");
    grupo.className = "grupo-compacto-campanha";
    const rotulo = document.createElement("h3");
    rotulo.textContent = titulo;
    const faixa = document.createElement("div");
    faixa.className = "faixa-compacta-campanha";

    itens.filter(ficha => ficha.id && !(tipo === excluirTipo && ficha.id === excluirId))
      .forEach(ficha => faixa.appendChild(criarCard(ficha,tipo)));

    if (!faixa.children.length) {
      const vazio = document.createElement("span");
      vazio.className = "grupo-compacto-vazio";
      vazio.textContent = "Nenhuma outra ficha";
      faixa.appendChild(vazio);
    }

    grupo.append(rotulo,faixa);
    return grupo;
  }

  function renderizar() {
    if (!ativo) return;
    const grupos = [criarGrupo("JOGADORES","jogador",jogadores)];

    if (mestre) {
      grupos.push(criarGrupo("NPCs","npc",ordemNpcs.map(id => npcs.get(id)).filter(Boolean)));
      grupos.push(criarGrupo("CRIATURAS","criatura",[...criaturas.values()]));
    }

    lista.replaceChildren(...grupos);
    lista.classList.add("lista-compacta-campanha");
    area.hidden = !mestre && !jogadores.some(ficha => ficha.id !== excluirId || excluirTipo !== "jogador");
  }

  if (mestre) {
    const campanha = db.collection("campanhas").doc(campanhaId);

    escutas.push(campanha.collection("criaturas").onSnapshot(resultado => {
      criaturas.clear();
      resultado.docs.forEach(doc => criaturas.set(doc.id,{id:doc.id,...doc.data()}));
      renderizar();
    },erro => console.error("Erro ao acompanhar Criaturas:",erro)));

    escutas.push(campanha.collection("fichasNpcs").orderBy("adicionadoEm","asc").onSnapshot(resultado => {
      const versao = ++versaoNpcs;
      limparNpcs();
      npcs.clear();
      ordemNpcs = resultado.docs.map(doc => doc.data().fichaId || doc.id);
      renderizar();

      resultado.docs.forEach(async vinculo => {
        const fichaId = vinculo.data().fichaId || vinculo.id;
        try {
          await db.collection("acessosFichas").doc(fichaId).collection("usuarios").doc(auth.currentUser.uid).set({campanhaId});
          if (!ativo || versao !== versaoNpcs) return;

          const cancelar = db.collection("fichas").doc(fichaId).onSnapshot(doc => {
            if (!ativo || versao !== versaoNpcs) return;
            if (doc.exists) npcs.set(fichaId,{id:doc.id,...doc.data()});
            else npcs.delete(fichaId);
            renderizar();
          },erro => console.error(`Erro ao acompanhar NPC ${fichaId}:`,erro));

          escutasNpcs.push(cancelar);
        } catch (erro) {
          console.error(`Erro ao liberar acesso ao NPC ${fichaId}:`,erro);
        }
      });
    },erro => console.error("Erro ao acompanhar vínculos dos NPCs:",erro)));
  }

  renderizar();

  return {
    atualizarJogadores(fichas) {
      jogadores = Array.isArray(fichas) ? fichas : [];
      renderizar();
    },
    destruir() {
      ativo = false;
      ++versaoNpcs;
      escutas.splice(0).forEach(cancelar => cancelar());
      limparNpcs();
    }
  };
};