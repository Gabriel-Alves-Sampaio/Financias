// Seleção dos elementos do DOM
const inputTarefa = document.getElementById('nova-tarefa');
const btnAdicionar = document.getElementById('btn-adicionar');
const listaTarefas = document.getElementById('lista-tarefas');
const contPendentes = document.getElementById('contador-pendentes');
const contConcluidas = document.getElementById('contador-concluidas');

let totalPendentes = 0;
let totalConcluidas = 0;

// Função para atualizar os números na tela
function atualizarInterface() {
    contPendentes.textContent = totalPendentes;
    contConcluidas.textContent = totalConcluidas;
}

// Função para adicionar tarefa
function adicionarTarefa() {
    const texto = inputTarefa.value.trim();

    if (texto === "") {
        alert("Digite uma tarefa!");
        return;
    }

    const li = document.createElement('li');
    
    li.innerHTML = `
        <span class="texto-tarefa">${texto}</span>
        <div class="acoes">
            <button class="btn-concluir">Concluir</button>
            <button class="btn-remover">Remover</button>
        </div>
    `;

    // Evento de Concluir
    li.querySelector('.btn-concluir').addEventListener('click', function() {
        if (!li.classList.contains('item-concluido')) {
            li.classList.add('item-concluido');
            li.style.opacity = "0.6";
            li.querySelector('.texto-tarefa').style.textDecoration = "line-through";
            
            totalPendentes--;
            totalConcluidas++;
            atualizarInterface();
            this.remove(); // Remove o botão concluir após o uso
        }
    });

    // Evento de Remover
    li.querySelector('.btn-remover').addEventListener('click', function() {
        if (li.classList.contains('item-concluido')) {
            totalConcluidas--;
        } else {
            totalPendentes--;
        }
        li.remove();
        atualizarInterface();
    });

    listaTarefas.appendChild(li);
    totalPendentes++;
    atualizarInterface();

    // Limpa o campo
    inputTarefa.value = "";
    inputTarefa.focus();
}

// Listeners
btnAdicionar.addEventListener('click', adicionarTarefa);

// Permite adicionar ao apertar Enter
inputTarefa.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        adicionarTarefa();
    }
});