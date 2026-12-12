# EcoOps 🌱⚡

**Motor de Agendamento Inteligente de Cargas de Trabalho Consciente de Carbono e Custos**

O **EcoOps** é uma plataforma de *Green Computing* desenvolvida em **FastAPI** e **Pydantic V2**, com foco na gestão e operação energética que prevê a geração diária de usinas renováveis e antecipa eventos de *curtailment* (cortes de geração). A partir dessas previsões, o sistema conecta usinas e clientes em tempo real, facilita a compra emergencial de energia para reposição de déficit, agenda operações industriais nas melhores janelas de disponibilidade limpa e gera indicadores consolidados de impacto **ESG**.

---

## 🚀 Principais Funcionalidades

- **Previsão de geração diária e curtailment:** estima o volume de energia renovável ao longo do dia e identifica antecipadamente janelas de corte ou restrição de escoamento.
- **Previsão de custo financeiro:** faz o cálculo do impacto financeiro mínimo esperado dos eventos de corte para apoiar decisões rápidas de operação.
- **Sugestão de usinas para reposição de déficit:** recomenda usinas disponíveis e seus respectivos custos para compra emergencial de energia quando há déficit causado por *curtailment*.
- **Agendamento inteligente de tarefas:** programa as cargas de trabalho e operações dos clientes para os horários de menor tarifa e menor intensidade de carbono.
- **Monitoramento operacional (Workspace & Dashboard):** fornece visão em tempo real da geração, risco de corte, disponibilidade de usinas e execução das tarefas.
- **Relatórios ESG:** consolida métricas de economia financeira, aproveitamento de energia limpa e redução de emissões de carbono.

---

## 🎯 Objetivo do Projeto

No Sistema Interligado Nacional (SIN), o corte forçado de energia renovável (*curtailment*) atingiu **20,6% de toda a geração eólica e solar em 2025**, gerando mais de **R\$ 6,5 bilhões em perdas financeiras** devido a gargalos de transmissão e falta de sincronia com a demanda.

O EcoOps atua como uma solução de **Resposta da Demanda Computacional (*Demand-Side Management*)**:
* **Horários Limpos (11h–14h):** Aproveita o excesso de geração solar (*Solar Surplus*), com intensidade de apenas **25 a 35 gCO2eq/kWh** e tarifa base (**R\$ 0,55/kWh**).
* **Horários de Pico (18h–21h):** Evita o despacho de termelétricas fósseis a gás (*Peakers*), que chegam a **185 a 220 gCO2eq/kWh** e tarifa inflacionada em 3x (**R\$ 1,65/kWh**).

---

## 🛠️ Pré-requisitos

* **Python 3.11+** (recomendado Python 3.12+)
* Gerenciador de pacotes **pip**

---

## 💻 Como Rodar Localmente

### 1. Clonar o repositório e acessar a pasta

```bash
git clone https://github.com/Idlebytes-dev/EcoSync.git
cd EcoSync
```

### 2. Criar e ativar o ambiente virtual

```bash
# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate

# Windows (PowerShell)
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Instalar as dependências

```bash
pip install -r requirements.txt
```

### 4. Iniciar o servidor

```bash
uvicorn backend.main:app --reload --port 8000
```

O serviço estará disponível em:
* 🌐 **API Base:** `http://localhost:8000`
* 📑 **Documentação Interativa (Swagger UI):** `http://localhost:8000/docs`

Veja o protótipo no Figma:
* **Figma:** https://www.figma.com/design/WWiMkjtMVacWhUQm3kiyvW/EcoOps?node-id=0-1&t=oLtextxNakIdgYiC-1