# Sistema de Gestão de Insumos Hospitalares (SGIH)
### _Infraestrutura de Controle de Estoque Automatizado e Rastreabilidade Baseada em API RESTful_

---

## 📋 Visão Geral do Sistema

Este sistema consiste em uma solução de front-end dinâmico com arquitetura baseada em microsserviços simulados, projetada sob medida para substituir fluxos manuais baseados em rascunhos de papel e planilhas eletrônicas locais. A aplicação gerencia em tempo real o ciclo de vida completo de insumos de consumo (descartáveis) e materiais permanentes (equipamentos e simuladores), atendendo diretamente às demandas de usabilidade e auditoria da rotina de enfermagem.

O ecossistema implementa uma arquitetura **Single Page Application (SPA) nativa** e comunicação assíncrona orientada a eventos, fornecendo consolidação contínua de dados, monitoramento automatizado de níveis críticos de estoque (sinalização visual de itens zerados) e relatórios segregados de movimentações e descartes por responsável.

---

## 🛠️ Arquitetura e Engenharia de Tecnologias

A stack tecnológica do projeto foi selecionada com foco em máxima performance de renderização, legibilidade de código, conformidade com os padrões modernos do ECMAScript (ES6+) e total independência de frameworks complexos de terceiros (como Angular, React ou Vue) ou bundlers adicionais. Isso garante um carregamento estrutural extremamente leve e alto controle sobre a manipulação do DOM.

### 1. Camada de Apresentação e Layout (HTML5 Semântico & CSS3 Estruturado)
* **HTML5 Estrutural Semântico:** Utilização estrita de tags semânticas para segmentação das seções de controle da SPA (`<section>`, `<main>`), estruturação clara de tabelas complexas para a renderização do inventário e criação de formulários reativos dotados de atributos nativos de validação de dados (como `required`, `min="0"` e `min="1"`).
* **CSS3 Customizado:** Arquitetura visual limpa e declarativa projetada do zero através de um arquivo `style.css` dedicado. O layout adota o modelo de reset de caixa corporativo (`box-sizing: border-box`) para prevenção de quebras estruturais, centralização de fluxo responsivo e gerenciamento manual de abas através da alternância dinâmica de classes utilitárias (ex: `.oculto` e `.ativa`).
* **Componentização Visual Dinâmica:** Estilização condicional baseada nos estados lógicos da aplicação. Linhas da tabela recebem injeção dinâmica de classes css em tempo de execução (como a classe `.item-zerado` que altera o plano de fundo da linha para indicar criticidade) para fornecer feedback visual instantâneo ao operador.

### 2. Motor de Lógica, Reatividade e Estado (JavaScript ES6+)
* **Gerenciamento de Estado Local (In-Memory State):** Centralização dos dados remotos em estruturas de vetores na memória global (`dadosProdutos` e `dadosMovimentacoes`). Esse padrão permite a manipulação imediata e o cruzamento de informações de tabelas sem a necessidade de requisições de leitura repetitivas ao servidor web.
* **Manipulação de Alta Ordem do DOM:** Sincronização e atualização cirúrgica da interface capturando eventos nativos (`DOMContentLoaded`, `input`, `change`, `submit`). A manipulação estrutural baseia-se em métodos iterativos de alta ordem para arrays (`map`, `filter`, `reduce`, `sort`), gerando strings de marcação HTML perfeitamente limpas e dinâmicas que substituem o uso de componentes estáticos.
* **Filtros Preditivos em Tempo Real:** Mecanismo de escuta contínua no evento de entrada de texto (`input`) na barra de busca. Ele efetua a varredura por expressões regulares/inclusão de texto de forma preditiva juntamente com seletores select (`change`), re-renderizando a listagem no exato momento da digitação do usuário.

---

## 🌐 Integração com a Infraestrutura de Dados (MockAPI.io)

O **MockAPI.io** desempenha um papel crítico no ecossistema do projeto, atuando como o servidor de persistência de dados baseado na nuvem e provedor de rotas HTTP para uma API RESTful completa. Ele simula com precisão o comportamento de um banco de dados de produção, garantindo que o estado físico do almoxarifado seja mantido íntegro e sincronizado inter-dispositivos.

### Mapeamento de Entidades e Endpoints

A arquitetura de dados na nuvem está estruturada em dois recursos principais de coleções JSON, interconectados através da propriedade de chave estrangeira lógica `produtoId`:

1.  **Recurso `produtos` (`/produtos`):** Modela e armazena o saldo atual, nome, categoria e especificações de cada material no depósito físico.
2.  **Recurso `movimentacoes` (`/movimentacoes`):** Atua como um Ledger/Livro-Razão imutável que registra o histórico cronológico de todas as transações de baixas efetuadas.


[ Client Front-End Application ]
                /            |             \
   (GET)       /      (POST) /             \ (PUT / DELETE)
              /              |              \
 /produtos           /movimentacoes       /produtos/:id
 /movimentacoes


### Protocolo de Operações Utilizadas (Métodos HTTP)

A sincronização contínua de dados utiliza requisições HTTP assíncronas baseadas na Fetch API nativa do JavaScript sob sintaxe `async/await`. Todas as requisições críticas de rede são encapsuladas por estruturas de controle de exceções (`try...catch`) para prevenção de falhas catastróficas e tratamento de erros de conectividade:

* **`GET /produtos` & `GET /movimentacoes`:** * *Propósito:* Carregamento assíncrono e sincronização inicial paralela dos dados (otimizada via `Promise.all`).
    * *Funcionamento:* Executado imediatamente no evento `DOMContentLoaded`. Alimenta as tabelas dinâmicas, os seletores de formulários (`<select>`) e os cartões do dashboard.
* **`POST /produtos`:**
    * *Propósito:* Criação e inserção de novos insumos hospitalares na infraestrutura na nuvem.
    * *Funcionamento:* Intercepta o evento de submissão do formulário de cadastro, monta um payload estruturado contendo os metadados textuais e numéricos coletados e realiza a gravação do registro no servidor, adicionando-o na sequência ao vetor de estado local.
* **`POST /movimentacoes`:**
    * *Propósito:* Registro persistente e imutável de transações de auditoria física (baixas por uso ou descarte).
    * *Funcionamento:* Salva permanentemente os logs contendo quem retirou (solicitante), onde o material será utilizado (destino), a quantidade exata deduzida e o motivo da saída, associando uma estampa temporal em formato ISO gerada dinamicamente.
* **`PUT /produtos/:id`:**
    * *Propósito:* Atualização e modificação de estado de recursos parciais do inventário.
    * *Funcionamento:* Utilizado de forma dupla no sistema: na dedução matemática automatizada após uma baixa aprovada e também no módulo exclusivo de **Ajuste Manual de Estoque (Inventário)**, permitindo correções rápidas de quantidades por ID para alinhar o saldo do sistema à realidade do almoxarifado.
* **`DELETE /produtos/:id`:**
    * *Propósito:* Remoção física de um insumo específico da base de dados remota.
    * *Funcionamento:* Ativado via eventos capturados pelos botões dinâmicos `.btn-excluir`, disparando uma confirmação de segurança em tela antes de expurgar o registro do servidor e do estado da aplicação.

---

## 🛡️ Validação Matemática e Regras de Negócio

O sistema é governado por regras rígidas de integridade de dados e lógica operacional implementadas diretamente no motor JavaScript:

1.  **Contrato Contratual de Validação de Saídas (Motor de Retirada):**
    O sistema implementa uma função lógica de validação (`validarRetirada`) responsável por auditar matematicamente as requisições de baixa antes de disparar gatilhos para a API na nuvem:
    $$ \text{Operação Válida} = (Q_{\text{retirada}} > 0) \land (Q_{\text{retirada}} \le Q_{\text{disponível}}) $$
    Caso a quantidade solicitada viole esse contrato (valores negativos, nulos ou superiores ao saldo físico em cache), a operação é bloqueada imediatamente no front-end por um alerta impeditivo, abortando a requisição HTTP e blindando a base de dados contra inconsistências de estoque negativo.
2.  **Tratamento Condicional de Rastreabilidade:**
    Insumos hospitalares classificados sob a categoria de `Consumo` necessitam obrigatoriamente da atribuição de datas de validade para controle de lote. O software valida dinamicamente essa propriedade na renderização: caso o campo correspondente à data esteja ausente no banco de dados (característica comum de materiais da categoria `Permanente`), o motor JS intercepta o fluxo e insere automaticamente a classificação permanente de **"Uso Continuado"** na interface.
3.  **Consolidação Reativa de Indicadores (Mecanismo MapReduce):**
    A atualização dos cards informativos superiores não depende de novas chamadas de rede. O sistema recalcula os indicadores reativamente varrendo o array de estado através do método de acumulação matemática `.reduce()`. A contagem de itens sob criticidade ou zerados é obtida aplicando filtros condicionais diretos sobre a propriedade `quantidade_estoque`.

---

## 📊 Estrutura de Modelagem das Entidades (JSON)

### 1. Modelo de Dados: Entidade Produto (`/produtos`)
Representação do payload estruturado para persistência e leitura das propriedades de estoque físico:
```json
{
  "id": "4",
  "produto": "Agulhas 25x7",
  "unidade_medida": "Unidade",
  "quantidade_estoque": 250,
  "categoria": "Consumo",
  "data_entrada": "2027-01-15"
}

{
  "id": "101",
  "produtoId": "4",
  "produtoNome": "Agulhas 25x7",
  "quantidade": 30,
  "responsavel": "Camilla Sambati",
  "destino": "Laboratório de Práticas Básicas",
  "motivo": "Aula Prática de Enfermagem",
  "data_movimentacao": "2026-06-09T18:30:00.000Z"
}


