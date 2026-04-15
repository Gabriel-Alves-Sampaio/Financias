const input = document.getElementById('nova-tarefa');
const btnAdd = document.getElementById('btn-adicionar');
const lista = document.getElementById('lista-tarefas');
const pTotal = document.getElementById('contador-pendentes');
const cTotal = document.getElementById('contador-concluidas');

let pendentes = 0;
let concluidas = 0;

function atualizar() {
    pTotal.textContent = pendentes;
    cTotal.textContent = concluidas;
}

btnAdd.addEventListener('click', () => {
    const valor = input.value.trim();
    if (valor === "") return alert("Digite algo!");

    const li = document.createElement('li');
    li.innerHTML = `
        <span>${valor}</span>
        <div>
            <button class="btn-concluir">✔</button>
            <button class="btn-remover">🗑</button>
        </div>
    `;

    li.querySelector('.btn-concluir').onclick = function() {
        if (!li.style.textDecoration) {
            li.style.textDecoration = "line-through";
            li.style.opacity = "0.5";
            pendentes--;
            concluidas++;
            atualizar();
            this.remove();
        }
    };

    li.querySelector('.btn-remover').onclick = () => {
        if (li.style.textDecoration) concluidas--; 
        else pendentes--;
        li.remove();
        atualizar();
    };

    lista.appendChild(li);
    pendentes++;
    atualizar();
    input.value = "";
    input.focus();
});