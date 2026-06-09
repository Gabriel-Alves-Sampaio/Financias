'use strict';


const API_URL = 'https://6a2881a64e1e783349a59694.mockapi.io/api/v1';


let dadosProdutos      = [];
let dadosMovimentacoes = [];
let filtroAtivo        = 'todos';
let filtroCategoriaAtivo = 'todos';

/* =========================================================
   CONTRATO DE TESTE — SPRINT 2
   validarRetirada(estoqueAtual, qtdRetirada) → boolean
   - false se qtdRetirada <= 0
   - false se qtdRetirada >  estoqueAtual
   - true  caso contrário
========================================================= 
function validarRetirada(estoqueAtual, qtdRetirada) {
    if (qtdRetirada <= 0)             return false;
    if (qtdRetirada > estoqueAtual)   return false;
    return true;
}
*/

const sincronizarBancoRemoto = async () => {
    try {
        const [resProdutos, resMov] = await Promise.all([
            fetch(`${API_URL}/produtos`),
            fetch(`${API_URL}/movimentacoes`)
        ]);
        dadosProdutos      = await resProdutos.json();
        dadosMovimentacoes = await resMov.json();

        // Garante arrays mesmo se a API devolver algo inesperado
        if (!Array.isArray(dadosProdutos))      dadosProdutos      = [];
        if (!Array.isArray(dadosMovimentacoes)) dadosMovimentacoes = [];

        exibirProdutos();
        preencherSelectsInsumos();
        exibirMovimentacoes();
    } catch (erro) {
        console.error('Erro de sincronização:', erro);
        alert('Não foi possível carregar os dados do servidor. Verifique sua conexão.');
    }
};

/* =========================================================
   DASHBOARD
========================================================= */
const atualizarDashboard = () => {
    const total    = dadosProdutos.reduce((acc, p) => acc + Number(p.quantidade_estoque || 0), 0);
    const criticos = dadosProdutos.filter(p => Number(p.quantidade_estoque || 0) === 0).length;

    const elTotal    = document.getElementById('total-itens');
    const elCriticos = document.getElementById('alertas-criticos');
    if (elTotal)    elTotal.textContent    = total;
    if (elCriticos) elCriticos.textContent = criticos;
};

/* =========================================================
   RENDERIZAÇÃO DA TABELA DE ESTOQUE
   — injeta botão btn-excluir em cada linha (Sprint 2)
========================================================= */
const exibirProdutos = () => {
    const tbody = document.getElementById('lista-materiais');
    if (!tbody) return;

    const busca    = (document.getElementById('input-busca')?.value || '').toLowerCase();
    const filtrados = dadosProdutos.filter(p => {
        const nomeOk      = p.produto ? p.produto.toLowerCase().includes(busca) : false;
        const categoriaOk = filtroCategoriaAtivo === 'todos' || p.categoria === filtroCategoriaAtivo;
        return nomeOk && categoriaOk;
    });

    tbody.innerHTML = filtrados.map(p => {
        const estoque    = Number(p.quantidade_estoque || 0);
        const classeLinha = estoque === 0 ? 'item-zerado' : '';
        const validade    = p.data_entrada
            ? new Date(p.data_entrada).toLocaleDateString('pt-BR')
            : 'Uso Continuado';
        const badgeClass  = p.categoria === 'Permanente' ? 'bg-info' : 'bg-secondary';

        return `
            <tr class="${classeLinha}" data-id="${p.id}">
                <td>${p.produto || 'Sem Nome'}</td>
                <td><span class="badge-tipo ${badgeClass}">${p.categoria || 'Consumo'}</span></td>
                <td>${p.unidade_medida || 'Unidade'}</td>
                <td>${validade}</td>
                <td><strong>${estoque}</strong></td>
                <td>
                    <button class="btn-excluir" data-id="${p.id}" title="Excluir item">✕ Excluir</button>
                </td>
            </tr>`;
    }).join('');

    // Eventos dos botões btn-excluir injetados dinamicamente (Sprint 2)
    tbody.querySelectorAll('.btn-excluir').forEach(btn => {
        btn.addEventListener('click', () => executarExclusaoProduto(btn.dataset.id));
    });

    atualizarDashboard();
};


const preencherSelectsInsumos = () => {
    const selectSaida  = document.getElementById('select-produto-saida');
    const selectAjuste = document.getElementById('select-ajuste-produto');

    const opcoes = dadosProdutos.map(p =>
        `<option value="${p.id}">${p.produto} (Saldo: ${p.quantidade_estoque || 0})</option>`
    ).join('');

    if (selectSaida) {
        selectSaida.innerHTML =
            '<option value="" disabled selected>Selecione um material</option>' + opcoes;
    }
    if (selectAjuste) {
        selectAjuste.innerHTML =
            '<option value="" disabled selected>Selecione o item para modificar...</option>' + opcoes;
    }
};


const exibirMovimentacoes = () => {
    const tbody = document.getElementById('tabela-movimentacoes');
    if (!tbody) return;

    let lista = [...dadosMovimentacoes];

    if (filtroAtivo === 'perdas') {
        lista = lista.filter(m => m.motivo === 'Descarte/Avaria');
    }

    lista.sort((a, b) => new Date(b.data_movimentacao) - new Date(a.data_movimentacao));

    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888">Nenhuma movimentação registrada.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map(mov => {
        const prod = dadosProdutos.find(p => String(p.id) === String(mov.produtoId));
        const nome = prod ? prod.produto : (mov.produtoNome || 'Desconhecido');
        const data = mov.data_movimentacao
            ? new Date(mov.data_movimentacao).toLocaleString('pt-BR')
            : '---';
        return `
            <tr>
                <td>${nome}</td>
                <td>${mov.quantidade || 0}</td>
                <td>${mov.responsavel || 'Não Informado'}</td>
                <td>${mov.destino || '—'}</td>
                <td>${mov.motivo || 'Outros'}</td>
                <td>${data}</td>
            </tr>`;
    }).join('');
};

/* =========================================================
   CADASTRAR NOVO PRODUTO  →  POST /produtos
========================================================= */
const executarCadastroProduto = async (e) => {
    e.preventDefault();

    const novoItem = {
        produto:           document.getElementById('input-nome').value.trim(),
        unidade_medida:    document.getElementById('novo-produto-unidade').value.trim(),
        categoria:         document.getElementById('novo-produto-categoria').value,
        quantidade_estoque: Number(document.getElementById('input-quantidade').value),
        data_entrada:      document.getElementById('novo-produto-data-entrada').value
    };

    try {
        const res = await fetch(`${API_URL}/produtos`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(novoItem)
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const salvo = await res.json();
        dadosProdutos.push(salvo);
        exibirProdutos();
        preencherSelectsInsumos();
        document.getElementById('form-cadastro-produto').reset();
        alert(`✅ "${salvo.produto}" adicionado ao estoque!`);
    } catch (erro) {
        console.error('Erro ao cadastrar produto:', erro);
        alert('Erro ao salvar o produto. Tente novamente.');
    }
};

/* =========================================================
   REGISTRAR SAÍDA / BAIXA  →  POST /movimentacoes + PUT /produtos/:id
   — lê do campo id="input-retirada" (Sprint 2)
   — usa validarRetirada() (Sprint 2)
   — botão de submit tem class="btn-baixar" (Sprint 2)
========================================================= */
const executarBaixaEstoque = async (e) => {
    e.preventDefault();

    const produtoId  = document.getElementById('select-produto-saida').value;
    const quantidade = Number(document.getElementById('input-retirada').value);
    const responsavel = document.getElementById('responsavel').value.trim();
    const destino     = document.getElementById('destino').value.trim();
    const motivo      = document.getElementById('motivo').value;

    const produto = dadosProdutos.find(p => String(p.id) === String(produtoId));
    if (!produto) {
        alert('Selecione um material válido.');
        return;
    }

    const estoqueAtual = Number(produto.quantidade_estoque || 0);

    if (!validarRetirada(estoqueAtual, quantidade)) {
        alert(`⚠️ Operação negada!\nEstoque atual: ${estoqueAtual}\nQuantidade solicitada: ${quantidade}`);
        return;
    }

    const novoEstoque = estoqueAtual - quantidade;

    try {
        // 1. Grava a movimentação
        const resMov = await fetch(`${API_URL}/movimentacoes`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({
                produtoId,
                produtoNome:       produto.produto,
                quantidade,
                responsavel,
                destino,
                motivo,
                data_movimentacao: new Date().toISOString()
            })
        });
        if (!resMov.ok) throw new Error(`HTTP ${resMov.status}`);
        const logSalvo = await resMov.json();

        // 2. Atualiza o estoque do produto
        const resPut = await fetch(`${API_URL}/produtos/${produtoId}`, {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ quantidade_estoque: novoEstoque })
        });
        if (!resPut.ok) throw new Error(`HTTP ${resPut.status}`);

        // Atualiza estado local
        dadosMovimentacoes.push(logSalvo);
        produto.quantidade_estoque = novoEstoque;

        exibirProdutos();
        preencherSelectsInsumos();
        exibirMovimentacoes();
        document.getElementById('form-movimentacao').reset();
        alert(`✅ Saída registrada! Novo saldo de "${produto.produto}": ${novoEstoque}`);
    } catch (erro) {
        console.error('Erro ao registrar baixa:', erro);
        alert('Erro ao registrar a saída. Tente novamente.');
    }
};

/* =========================================================
   EXCLUIR PRODUTO  →  DELETE /produtos/:id
   — botão com class="btn-excluir" (Sprint 2)
========================================================= */
const executarExclusaoProduto = async (produtoId) => {
    const prod = dadosProdutos.find(p => String(p.id) === String(produtoId));
    if (!prod) return;

    if (!confirm(`Confirmar exclusão de "${prod.produto}"?\nEsta ação não pode ser desfeita.`)) return;

    try {
        const res = await fetch(`${API_URL}/produtos/${produtoId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        dadosProdutos = dadosProdutos.filter(p => String(p.id) !== String(produtoId));
        exibirProdutos();
        preencherSelectsInsumos();
        alert(`🗑️ "${prod.produto}" removido do estoque.`);
    } catch (erro) {
        console.error('Erro ao excluir produto:', erro);
        alert('Erro ao excluir o item. Tente novamente.');
    }
};

/* =========================================================
   AJUSTE MANUAL DE ESTOQUE  →  PUT /produtos/:id
========================================================= */
const executarAjusteEstoqueManual = async (e) => {
    e.preventDefault();

    const produtoId     = document.getElementById('select-ajuste-produto').value;
    const novaQuantidade = Number(document.getElementById('input-ajuste-quantidade').value);

    if (!produtoId || isNaN(novaQuantidade) || novaQuantidade < 0) {
        alert('Preencha todos os campos corretamente.');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/produtos/${produtoId}`, {
            method:  'PUT',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ quantidade_estoque: novaQuantidade })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const atualizado = await res.json();
        const local = dadosProdutos.find(p => String(p.id) === String(produtoId));
        if (local) local.quantidade_estoque = atualizado.quantidade_estoque;

        exibirProdutos();
        preencherSelectsInsumos();
        document.getElementById('form-ajuste-estoque').reset();
        alert(`✅ Estoque atualizado para ${novaQuantidade} unidade(s)!`);
    } catch (erro) {
        console.error('Erro ao ajustar estoque:', erro);
        alert('Erro ao salvar ajuste. Tente novamente.');
    }
};

/* =========================================================
   NAVEGAÇÃO DE ABAS
========================================================= */
const alternarTelas = (idSecao, idBotao) => {
    // Oculta tudo
    ['secao-estoque', 'secao-saida', 'secao-historico'].forEach(id => {
        document.getElementById(id)?.classList.add('oculto');
    });
    ['btn-estoque', 'btn-saida', 'btn-historico'].forEach(id => {
        document.getElementById(id)?.classList.remove('ativa');
    });
    // Mostra o alvo
    document.getElementById(idSecao)?.classList.remove('oculto');
    document.getElementById(idBotao)?.classList.add('ativa');
};

document.getElementById('btn-estoque')?.addEventListener('click', () => {
    alternarTelas('secao-estoque', 'btn-estoque');
});

document.getElementById('btn-saida')?.addEventListener('click', () => {
    alternarTelas('secao-saida', 'btn-saida');
    preencherSelectsInsumos();
});

document.getElementById('btn-historico')?.addEventListener('click', () => {
    alternarTelas('secao-historico', 'btn-historico');
    exibirMovimentacoes();
});

/* =========================================================
   FILTROS DE BUSCA E CATEGORIA
========================================================= */
document.getElementById('input-busca')?.addEventListener('input', exibirProdutos);

document.getElementById('filtro-categoria')?.addEventListener('change', (e) => {
    filtroCategoriaAtivo = e.target.value;
    exibirProdutos();
});

/* =========================================================
   FILTROS DO HISTÓRICO
========================================================= */
document.getElementById('btn-todos')?.addEventListener('click', () => {
    filtroAtivo = 'todos';
    document.getElementById('btn-todos').classList.add('active');
    document.getElementById('btn-perdas').classList.remove('active');
    exibirMovimentacoes();
});

document.getElementById('btn-perdas')?.addEventListener('click', () => {
    filtroAtivo = 'perdas';
    document.getElementById('btn-perdas').classList.add('active');
    document.getElementById('btn-todos').classList.remove('active');
    exibirMovimentacoes();
});

/* =========================================================
   VÍNCULOS DOS FORMULÁRIOS
========================================================= */
document.getElementById('form-cadastro-produto')?.addEventListener('submit', executarCadastroProduto);
document.getElementById('form-movimentacao')?.addEventListener('submit', executarBaixaEstoque);
document.getElementById('form-ajuste-estoque')?.addEventListener('submit', executarAjusteEstoqueManual);

/* =========================================================
   INICIALIZAÇÃO — carrega dados do MockAPI quando o DOM
   estiver pronto
========================================================= */
window.addEventListener('DOMContentLoaded', sincronizarBancoRemoto);