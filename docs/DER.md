# Documento de Especificação de Requisitos de Software (DER)
## EcoOps: Motor de Agendamento Inteligente de Cargas de Trabalho Consciente de Carbono e Custos

---

**Identificador do Documento:** DER-EO-2026-V1.0  
**Projeto:** EcoOps — Motor de Agendamento Inteligente de Cargas de Trabalho Consciente de Carbono e Custos  
**Autor e Arquiteto de Sistemas:** Henry Maia Fagundes  
**Cargo:** Engenheiro de Software Líder e Arquiteto de Sistemas  
**Data da Versão Baseline:** 28 de agosto de 2026  
**Status:** Aprovado / Especificação Baseline de Produção  
**Conformidade Normativa:** IEEE Std 830-1998 e ISO/IEC/IEEE 29148:2018  

---

### Histórico de Revisões do Documento

| Versão | Data | Autor | Descrição das Modificações |
| :--- | :--- | :--- | :--- |
| **1.0** | 28 de agosto de 2026 | Henry Maia Fagundes | Versão baseline inicial estabelecendo a arquitetura in-memory de alta performance em FastAPI/Pydantic V2, fundamentação de transição energética no SIN (curtailment de 20,6% e R$ 6,5 bi em perdas), calibração ONS/MCTI/ANEEL/CCEE, formulação matemática de otimização por janela deslizante com aritmética circular de 24 horas (módulo 24), contratos REST, matriz de rastreabilidade e suíte de testes unitários. |

---

## Sumário

1. [Introdução](#1-introdução)
   - 1.1 [Finalidade](#11-finalidade)
   - 1.2 [Convenções do Documento](#12-convenções-do-documento)
   - 1.3 [Público-Alvo e Sugestões de Leitura](#13-público-alvo-e-sugestões-de-leitura)
   - 1.4 [Escopo do Produto](#14-escopo-do-produto)
   - 1.5 [Definições, Acrônimos e Abreviações](#15-definições-acrônimos-e-abreviações)
   - 1.6 [Referências Normativas e Técnicas](#16-referências-normativas-e-técnicas)
   - 1.7 [Visão Geral do Documento](#17-visão-geral-do-documento)
2. [Descrição Geral](#2-descrição-geral)
   - 2.1 [Perspectiva do Produto e Arquitetura do Sistema](#21-perspectiva-do-produto-e-arquitetura-do-sistema)
   - 2.2 [Funções do Produto (Resumo Executivo)](#22-funções-do-produto-resumo-executivo)
   - 2.3 [Classes e Características dos Usuários](#23-classes-e-características-dos-usuários)
   - 2.4 [Ambiente Operacional](#24-ambiente-operacional)
   - 2.5 [Restrições de Projeto e Implementação](#25-restrições-de-projeto-e-implementação)
   - 2.6 [Premissas e Dependências](#26-premissas-e-dependências)
   - 2.7 [Escopo Futuro e Requisitos Diferidos](#27-escopo-futuro-e-requisitos-diferidos)
   - 2.8 [Metodologia de Calibração e Fontes da Telemetria de Baseline](#28-metodologia-de-calibração-e-fontes-da-telemetria-de-baseline)
3. [Requisitos Específicos](#3-requisitos-específicos)
   - 3.1 [Requisitos de Interfaces Externas](#31-requisitos-de-interfaces-externas)
     - 3.1.1 [Interfaces de Usuário e Documentação Interativa](#311-interfaces-de-usuário-e-documentação-interativa)
     - 3.1.2 [Interfaces de Software e Contratos de Dados](#312-interfaces-de-software-e-contratos-de-dados)
     - 3.1.3 [Interfaces de Comunicação e Segurança de Origem](#313-interfaces-de-comunicação-e-segurança-de-origem)
   - 3.2 [Requisitos Funcionais (RF)](#32-requisitos-funcionais-rf)
     - 3.2.1 [Ingestão e Validação da Telemetria da Rede (RF-TEL)](#321-ingestão-e-validação-da-telemetria-da-rede-rf-tel)
     - 3.2.2 [Motor de Otimização e Aritmética Circular (RF-OPT)](#322-motor-de-otimização-e-aritmética-circular-rf-opt)
     - 3.2.3 [Cálculo de Economia e Recomendações Dinâmicas (RF-SAV)](#323-cálculo-de-economia-e-recomendações-dinâmicas-rf-sav)
     - 3.2.4 [Exposição de Endpoints REST (RF-API)](#324-exposição-de-endpoints-rest-rf-api)
   - 3.3 [Requisitos Não-Funcionais (RNF)](#33-requisitos-não-funcionais-rnf)
     - 3.3.1 [Desempenho e Latência (RNF-PERF)](#331-desempenho-e-latência-rnf-perf)
     - 3.3.2 [Qualidade Arquitetural e Tipagem Estrita (RNF-ARCH)](#332-qualidade-arquitetural-e-tipagem-estrita-rnf-arch)
     - 3.3.3 [Precisão Numérica e Integridade Matemática (RNF-PREC)](#333-precisão-numérica-e-integridade-matemática-rnf-prec)
     - 3.3.4 [Confiabilidade e Autonomia Operacional (RNF-RELI)](#334-confiabilidade-e-autonomia-operacional-rnf-reli)
4. [Modelagem de Domínio e Regras de Negócio Matemáticas](#4-modelagem-de-domínio-e-regras-de-negócio-matemáticas)
   - 4.1 [Casos de Uso do Sistema](#41-casos-de-uso-do-sistema)
     - 4.1.1 [Diagrama de Casos de Uso](#411-diagrama-de-casos-de-uso)
     - 4.1.2 [CDU01: Calcular Agendamento Ótimo de Carga](#412-cdu01-calcular-agendamento-ótimo-de-carga)
     - 4.1.3 [CDU02: Consultar Telemetria Horária da Rede Elétrica](#413-cdu02-consultar-telemetria-horária-da-rede-elétrica)
     - 4.1.4 [CDU03: Verificar Integridade e Saúde da API](#414-cdu03-verificar-integridade-e-saúde-da-api)
   - 4.2 [Regras de Negócio Matemáticas (RN)](#42-regras-de-negócio-matemáticas-rn)
     - 4.2.1 [RN-MAT-01: Aritmética Circular com Módulo 24 para Transição de Meia-Noite](#421-rn-mat-01-aritmética-circular-com-módulo-24-para-transição-de-meia-noite)
     - 4.2.2 [RN-MAT-02: Espaço de Busca da Janela Deslizante](#422-rn-mat-02-espaço-de-busca-da-janela-deslizante)
     - 4.2.3 [RN-MAT-03: Função Objetivo Multicritério e Hierarquia de Desempate](#423-rn-mat-03-função-objetivo-multicritério-e-hierarquia-de-desempate)
     - 4.2.4 [RN-MAT-04: Cálculo de Economia e Proteção contra Divisão por Zero](#424-rn-mat-04-cálculo-de-economia-e-proteção-contra-divisão-por-zero)
     - 4.2.5 [RN-VAL-01: Validação Estrita de Janela de Tolerância](#425-rn-val-01-validação-estrita-de-janela-de-tolerância)
5. [Matriz de Rastreabilidade e Metodologias de Verificação](#5-matriz-de-rastreabilidade-e-metodologias-de-verificação)
   - 5.1 [Matriz de Rastreabilidade de Requisitos (RTM)](#51-matriz-de-rastreabilidade-de-requisitos-rtm)
   - 5.2 [Metodologias de Verificação e Testes Automatizados](#52-metodologias-de-verificação-e-testes-automatizados)
6. [Aprovação e Assinatura do Documento](#6-aprovação-e-assinatura-do-documento)

---

## 1. Introdução

### 1.1 Finalidade
Este Documento de Especificação de Requisitos de Software (DER) provê a definição formal, inequívoca e verificável dos requisitos funcionais, não-funcionais, regras matemáticas e arquitetura do sistema **EcoOps: Motor de Agendamento Inteligente de Cargas de Trabalho Consciente de Carbono e Custos**.

O EcoOps foi concebido para endereçar um dos desafios estruturais mais críticos da transição energética e da sustentabilidade no Brasil: o fenômeno do **curtailment** (corte compulsório e vertimento de geração renovável) no Sistema Interligado Nacional (SIN). Em 2025, o SIN registrou o desperdício acumulado de **20,6% de toda a energia eólica e solar gerada**, resultando em perdas financeiras consolidadas superiores a **R$ 6,5 bilhões**, decorrentes de gargalos de transmissão nas linhas de escoamento do Subsistema Nordeste para os centros de carga do Sudeste/Centro-Oeste e da falta de sincronia temporal entre os picos de geração renovável e a curva de demanda elétrica.

Neste cenário de assimetria física e econômica, o EcoOps atua como um mecanismo avançado de **Resposta da Demanda Computacional (*Demand-Side Management* / *Load Shifting*)**. A plataforma permite que desenvolvedores, orquestradores de pipelines (como Apache Airflow, Kubernetes CronJobs) e aplicações analíticas desloquem temporalmente cargas computacionais intensivas (como treinamento de Modelos de Linguagem, renderização 3D, ETLs e processamento em lote) para os horários de maior excedente de energia limpa (*Solar Surplus* e *Wind Peak*) e menor custo tarifário, reduzindo drasticamente tanto as emissões de gases de efeito estufa quanto os custos operacionais de eletricidade.

Este documento segue rigorosamente os padrões normativos **IEEE Std 830-1998** e **ISO/IEC/IEEE 29148:2018**.

### 1.2 Convenções do Documento
- **Identificadores Normativos:**
  - `RF-XXX-YY`: Requisito Funcional.
  - `RNF-XXX-YY`: Requisito Não-Funcional categorizado por atributos de qualidade (`PERF`, `ARCH`, `PREC`, `RELI`).
  - `RN-MAT-YY` / `RN-VAL-YY`: Regras de Negócio Matemáticas e de Validação.
  - `CDU-YY`: Caso de Uso formal.
- **Grau de Exigência (RFC 2119 / IEEE 830):**
  - **DEVE / OBRIGATÓRIO:** Requisito mandatório.
  - **RECOMENDA-SE:** Diretriz de alta prioridade.
  - **PODE:** Capacidade opcional ou extensível.
- **Notação Matemática e Unidades:**
  - Emissões em gramas de dióxido de carbono equivalente ($\text{gCO}_2\text{eq}$).
  - Intensidade de carbono em $\text{gCO}_2\text{eq/kWh}$.
  - Potência elétrica em quilowatts ($\text{kW}$) e energia consumida em quilowatts-hora ($\text{kWh}$).
  - Valores monetários em Real Brasileiro ($\text{R\$}$ ou $\text{BRL}$).
  - Tempo e duração em horas inteiras ($h \in [0, 23]$).

### 1.3 Público-Alvo e Sugestões de Leitura
- **Arquitetos de Software e Desenvolvedores:** Consultar a [Seção 2.1](#21-perspectiva-do-produto-e-arquitetura-do-sistema), [Seção 3.2](#32-requisitos-funcionais-rf) e [Seção 4](#4-modelagem-de-domínio-e-regras-de-negócio-matemáticas) para detalhes sobre modelos Pydantic V2, FastAPI e otimização por janela deslizante.
- **Engenheiros de Dados e DevOps/MLOps:** Consultar a [Seção 3.1](#31-requisitos-de-interfaces-externas) e [Seção 4.1](#41-casos-de-uso-do-sistema) para integração de pipelines de dados e cargas de treino de IA.
- **Engenheiros de Qualidade e Testes:** Consultar a [Seção 5](#5-matriz-de-rastreabilidade-e-metodologias-de-verificação) para a matriz de rastreabilidade (RTM) e cenários de testes unitários.

### 1.4 Escopo do Produto
O EcoOps é um serviço de backend leve, autônomo e de alta performance que:
1. Carrega e valida em memória uma série temporal horária de 24 pontos de telemetria da rede elétrica contendo intensidade de carbono ($\text{gCO}_2\text{eq/kWh}$), fonte de geração predominante e tarifa ($\text{R\$/kWh}$).
2. Recebe requisições de agendamento de tarefas contínuas especificadas por nome, duração ($D$), prazo limite a partir de agora ($W$), potência estimada ($P$) e hora atual ($H_{\text{cur}}$).
3. Executa um algoritmo determinístico de janela deslizante com aritmética circular em módulo 24 para encontrar a janela ótima de execução.
4. Gera um relatório comparativo detalhado entre a execução imediata e o agendamento ótimo, fornecendo detalhamento slot a slot para visualização gráfica em dashboards e resumo em linguagem natural.

**Fora do Escopo:**
- Persistência em bancos de dados relacionais ou NoSQL externos no MVP (opera $100\%$ in-memory).
- Autenticação e autorização multi-tenant no MVP (foco em integração direta máquina-a-máquina local).
- Interrupção ou particionamento de tarefas em pedaços descontínuos (a tarefa roda de forma contínua pelo tempo $D$).

### 1.5 Definições, Acrônimos e Abreviações

| Acrônimo / Termo | Definição |
| :--- | :--- |
| **ANEEL** | Agência Nacional de Energia Elétrica — Órgão regulador do setor elétrico brasileiro. |
| **API** | *Application Programming Interface* — Interface de Programação de Aplicações. |
| **BDO** | Boletim Diário da Operação emitido pelo ONS com balanços de geração e vertimento. |
| **BRL / R$** | *Brazilian Real* — Moeda oficial do Brasil. |
| **CCEE** | Câmara de Comercialização de Energia Elétrica — Entidade gestora do mercado de eletricidade. |
| **CORS** | *Cross-Origin Resource Sharing* — Mecanismo de segurança de navegadores para controle de requisições entre origens distintas. |
| **Curtailment** | Corte ou redução forçada de geração de energia renovável por restrições de escoamento na rede de transmissão. |
| **Demand-Side Management** | Gerenciamento e resposta pelo lado da demanda energética. |
| **DER / SRS** | Documento de Especificação de Requisitos de Software (*Software Requirements Specification*). |
| **EPE** | Empresa de Pesquisa Energética — Vinculada ao Ministério de Minas e Energia (MME). |
| **gCO2eq / gCO2** | Gramas de Dióxido de Carbono Equivalente (métrica padrão de gases de efeito estufa). |
| **Green Computing** | Práticas de computação sustentável focadas na redução da pegada de carbono da infraestrutura de TI. |
| **Intervalo Semiaberto $[a, b)$** | Intervalo em que o início $a$ é inclusivo e o término $b$ é exclusivo. |
| **kW / kWh** | Quilowatt (unidade de potência) / Quilowatt-hora (unidade de energia acumulada). |
| **Load Shifting** | Técnica de deslocamento temporal de cargas elétricas para períodos de menor impacto ou custo. |
| **MCTI** | Ministério da Ciência, Tecnologia e Inovação do Brasil. |
| **MVP** | *Minimum Viable Product* — Produto Mínimo Viável. |
| **ONS** | Operador Nacional do Sistema Elétrico — Responsável pela coordenação e controle do SIN. |
| **PEP 585** | Proposta de Melhoria do Python que padroniza anotações de tipo genéricas nativas (`list[...]`, `dict[...]`). |
| **PLD** | Preço de Liquidação das Diferenças — Preço horário do mercado de curto prazo da CCEE. |
| **Pydantic V2** | Biblioteca de parsing e validação de dados de alta performance em Python baseada em Rust core. |
| **RTM** | *Requirements Traceability Matrix* — Matriz de Rastreabilidade de Requisitos. |
| **SIN** | Sistema Interligado Nacional — Malha integrada de geração e transmissão de energia do Brasil. |
| **Sliding Window** | Algoritmo de janela deslizante que avalia intervalos contínuos sobre uma série temporal. |
| **Solar Surplus** | Período de excedente de geração de energia solar fotovoltaica com baixa intensidade de carbono. |
| **Thermal Peaker** | Usina termelétrica acionada em horários de pico, com alta intensidade de carbono e tarifas elevadas. |

### 1.6 Referências Normativas e Técnicas
1. **IEEE Std 830-1998:** *IEEE Recommended Practice for Software Requirements Specifications*, IEEE Computer Society.
2. **ISO/IEC/IEEE 29148:2018:** *Systems and software engineering — Requirements engineering*, ISO/IEC/IEEE.
3. **ONS (Operador Nacional do Sistema Elétrico):** *Portal de Dados Abertos — Conjunto de Dados de Geração por Usina (`geracao-usina-2`) e Boletim Diário da Operação (BDO)* — Curvas de Despacho Hidro-Térmico-Eólico-Solar e Vertimento no Subsistema Nordeste.
4. **MCTI / EPE (Ministério da Ciência, Tecnologia e Inovação / Empresa de Pesquisa Energética):** *Fatores Médios de Emissão de CO2 da Geração de Energia Elétrica no Sistema Interligado Nacional (SIN)* — Metodologia de Cálculo de Intensidade Média e Marginal de Carbono ($\text{gCO}_2\text{eq/kWh}$).
5. **ANEEL / CCEE (Agência Nacional de Energia Elétrica / Câmara de Comercialização de Energia Elétrica):** *Resolução Normativa ANEEL nº 1.000/2021 (Estrutura Tarifária Horossazonal Verde/Azul) e Regras de Comercialização do Preço de Liquidação das Diferenças (PLD Horário)*.
6. **Volt Robotics / Canal Solar / Agência iNFRA (2025):** *Estudo Técnico-Econômico: "Impactos Econômicos do Curtailment nas Renováveis no SIN"* — Análise de Perdas Financeiras (R$ 6,5 bi) e Desperdício de Geração Eólica/Solar (20,6%).
7. **Especificação OpenAPI 3.1.0:** *OpenAPI Initiative*, 2021.
8. **Green Software Foundation:** *Carbon Aware SDK & Specification Guidelines*, 2023.
9. **Python Software Foundation:** *PEP 585 — Type Hinting Generics in Standard Collections*, 2020.

### 1.7 Visão Geral do Documento
As seções seguintes detalham o sistema: a **Seção 2** fornece o contexto, a arquitetura geral e a metodologia de calibração; a **Seção 3** detalha os requisitos funcionais e não-funcionais; a **Seção 4** formaliza a modelagem de casos de uso e a matemática das regras de negócio; a **Seção 5** consolida a matriz de rastreabilidade (RTM) e planos de teste; e a **Seção 6** documenta a aprovação formal.

---

## 2. Descrição Geral

### 2.1 Perspectiva do Produto e Arquitetura do Sistema

O EcoOps opera como um microserviço HTTP REST stateless desacoplado, sem estado persistido em disco durante as requisições e sem dependências de infraestrutura pesada (bancos de dados ou brokers externos).

```mermaid
graph TD
    subgraph Clientes Externos
        FE["Frontend Web / Dashboard de Sustentabilidade"]
        CRON["Orquestrador de Jobs (Airflow / Kubernetes / Cron)"]
    end

    subgraph EcoOps Backend Service
        subgraph Camada de Ingestão e Validação
            BOOT["Startup Loader: TypeAdapter(list[GridTelemetryItem])"]
            DATA[("backend/data/grid_telemetry.json<br/>(24 Horas em Memória)")]
        end

        subgraph Camada de Controladores FastAPI
            API_HEALTH["GET /<br/>(Health Check)"]
            API_TEL["GET /api/grid-telemetry<br/>(Telemetria Base)"]
            API_SCHED["POST /api/schedule<br/>(Otimizador de Cargas)"]
            CORS["CORSMiddleware (allow_origins='*')"]
        end

        subgraph Camada de Domínio e Contratos Pydantic V2
            REQ["ScheduleRequest<br/>(Validação: deadline >= duration)"]
            RESP["ScheduleResponse<br/>(Métricas, Detalhes e Economia)"]
        end

        subgraph Camada de Otimização - Solver
            SOLVER["optimize_schedule()<br/>(Aritmética Circular: (hour + i) % 24)"]
            EVAL["_evaluate_window()<br/>(Métricas de Carbono, Custo e Slots)"]
            TIE["Hierarquia de Desempate<br/>(1º Carbono -> 2º Custo -> 3º Início)"]
        end
    end

    DATA -->|Validação no Boot| BOOT
    BOOT --> DATA
    FE -->|HTTP/REST| CORS
    CRON -->|HTTP/REST| CORS
    CORS --> API_HEALTH
    CORS --> API_TEL
    CORS --> API_SCHED
    API_TEL --> DATA
    API_SCHED --> REQ
    REQ --> SOLVER
    DATA --> SOLVER
    SOLVER --> EVAL
    EVAL --> TIE
    TIE --> RESP
    RESP --> API_SCHED
```

### 2.2 Funções do Produto (Resumo Executivo)
1. **Ingestão e Validação In-Memory de Telemetria:** Lê a série de 24 horas contendo dados ambientais e tarifários, validando no boot via `TypeAdapter`.
2. **Otimização Contínua de Cargas:** Varre todas as janelas possíveis $k \in [0, W - D]$ a partir de $H_{\text{cur}}$, aplicando rotação circular de 24 horas.
3. **Avaliação Multicritério:** Identifica a janela que minimiza primeiramente as emissões de $\text{gCO}_2\text{eq}$, com desempate por custo financeiro ($\text{R\$}$) e início mais próximo.
4. **Relatório Analítico Comparativo:** Retorna a linha de base imediata, a janela ótima, o resumo de economia (absoluta e percentual) e o detalhamento slot a slot para montagem de gráficos.
5. **Recomendações em Linguagem Natural:** Gera mensagens contextualizadas em português instruindo o operador sobre o ganho ecológico e financeiro.

### 2.3 Classes e Características dos Usuários

| Classe de Usuário | Perfil Técnico | Uso do Sistema |
| :--- | :--- | :--- |
| **Desenvolvedor / Engenheiro de Dados** | Avançado em APIs e automação. | Integra scripts de pipeline, ETLs e treinamentos de IA via `POST /api/schedule` para agendar tarefas automaticamente. |
| **Analista de Sustentabilidade / ESG** | Médio em tecnologia, foco em métricas. | Acessa dashboards e consome métricas de emissão evitada para relatórios corporativos. |
| **Frontend Web / Painel de Controle** | Sistema automatizado cliente. | Consome endpoints REST para renderizar gráficos interativos e demonstrar economia em tempo real. |

### 2.4 Ambiente Operacional
- **Linguagem / Runtime:** Python 3.11+ (desenvolvido e testado em Python 3.12).
- **Framework Web:** FastAPI 0.115.6+ executado sobre servidor ASGI Uvicorn.
- **Validador de Esquemas:** Pydantic 2.10.4+ com tipagem moderna PEP 585.
- **Sistema Operacional:** Linux / macOS / Windows.
- **Consumo de Recursos:** $< 50\text{ MB}$ de memória RAM em regime de operação in-memory.

### 2.5 Restrições de Projeto e Implementação
1. **Operação 100% In-Memory:** Nenhuma dependência de banco de dados relacional ou serviços em nuvem no MVP.
2. **Determinismo Numérico:** O algoritmo deve produzir resultados idênticos e reproduzíveis para os mesmos parâmetros de entrada.
3. **Validação Fail-Fast:** Erros na telemetria devem abortar a inicialização do serviço imediatamente; requisições com dados fora dos limites devem retornar HTTP 422 sem causar exceções 500 no servidor.
4. **CORS Aberto:** O middleware de CORS deve permitir `*` para viabilizar conexões de aplicações frontend locais em hackathons e demonstrações.

### 2.6 Premissas e Dependências
1. **Integridade da Telemetria:** O arquivo `backend/data/grid_telemetry.json` deve conter exatamente 24 objetos horários correspondentes às horas 0 a 23.
2. **Unidades de Entrada:** O usuário fornece a potência em quilowatts ($\text{kW}$) e a duração/prazo em horas inteiras.

### 2.7 Escopo Futuro e Requisitos Diferidos
- **RF-DIF-01 (Múltiplos Subsistemas Elétricos):** Suporte a telemetrias regionais do ONS (Subsistemas Sul, Sudeste, Norte e Nordeste).
- **RF-DIF-02 (Integração com Webhooks):** Disparo automático de callbacks HTTP para acionar workers no início da janela ótima.
- **RF-DIF-03 (Tarefas Fracionadas):** Otimização de cargas de trabalho interrompíveis (*pausable/splittable tasks*).

---

### 2.8 Metodologia de Calibração e Fontes da Telemetria de Baseline

A telemetria horária do EcoOps (`backend/data/grid_telemetry.json`) foi rigorosamente calibrada com base em dados operacionais reais do Sistema Interligado Nacional (SIN), refletindo o perfil hidrológico, eólico, solar e térmico do Subsistema Nordeste e a estrutura tarifária regulada pela ANEEL e CCEE.

#### 2.8.1 Calibração da Intensidade de Carbono ($\text{gCO}_2\text{eq/kWh}$)
A intensidade de carbono horária $I[h]$ é calculada como a média ponderada das emissões específicas de cada fonte de geração despachada no horário $h$, utilizando os fatores de emissão do Ministério da Ciência, Tecnologia e Inovação (MCTI) e da Empresa de Pesquisa Energética (EPE):

$$I[h] = \frac{\sum_{s \in \text{Fontes}} G_s[h] \cdot EF_s}{\sum_{s \in \text{Fontes}} G_s[h]}$$

Onde $G_s[h]$ é a potência gerada pela fonte $s$ no horário $h$ (conforme dados do ONS) e $EF_s$ é o fator de emissão da fonte ($\text{Solar} = 0\text{ g/kWh}$, $\text{Eólica} = 0\text{ g/kWh}$, $\text{Hídrica} \approx 4\text{ a }10\text{ g/kWh}$ por emissões biogênicas de reservatório, $\text{Gás Natural Peaker} \approx 420\text{ a }500\text{ g/kWh}$ em ciclo aberto).

- **Vale de "Solar Surplus" (11h00 às 14h00):** Durante o pico de irradiação solar no semiárido nordestino, a geração solar e eólica combinada supera a carga local do subsistema, derrubando a intensidade de carbono para a faixa de **$25\text{ a }35\text{ gCO}_2\text{eq/kWh}$** (rotulada como *"Solar Surplus"*).
- **Pico Térmico Fóssil (18h00 às 21h00):** Com o pôr do sol e o encerramento da geração fotovoltaica, somado ao pico de consumo da curva de carga nacional, o ONS é forçado a despachar usinas termelétricas a gás fóssil de resposta rápida (*Gas Thermal Peakers*), elevando a intensidade de carbono para **$185\text{ a }220\text{ gCO}_2\text{eq/kWh}$** (um aumento de até $8,8\times$ em relação ao meio-dia).

#### 2.8.2 Calibração da Estrutura Tarifária ($\text{R\$/kWh}$)
A estrutura tarifária horária $T[h]$ reflete a **Tarifa Horossazonal Verde/Azul da ANEEL** combinada com o **Preço de Liquidação das Diferenças (PLD Horário) da CCEE**:

- **Período Fora de Ponta (00h00 às 17h00 e 22h00 às 23h00):** Tarifa base de energia calibrada em **$\text{R\$ } 0,55\text{/kWh}$**, refletindo custos marginais de operação baixos e disponibilidade hídrica/renovável.
- **Período de Ponta (18h00 às 21h00):** Tarifa de ponta calibrada em **$\text{R\$ } 1,65\text{/kWh}$** (fator multiplicador regulatório de $3,0\times$), internalizando o custo marginal de operação elevado e o custo unitário do combustível fóssil das termelétricas peakers.

#### 2.8.3 Fundamentação Física e Dinâmica de Fluxo de Potência do SIN
A variação temporal observada nos dados é fundamentada na física do Sistema Interligado Nacional:
1. **Gargalos de Escoamento e Exportação ao Meio-Dia:** O Subsistema Nordeste tornou-se um grande exportador de energia limpa, mas os troncos de transmissão de alta tensão em corrente contínua e alternada (linhas de 500kV e 800kV HVDC) atingem limites térmicos e de estabilidade dinâmica ao meio-dia. Como a energia elétrica não pode ser armazenada em larga escala na rede, o ONS emite ordens de corte compulsório (*curtailment*). O EcoOps aproveita essa janela física para alocar computação como carga absorvedora no momento exato do excedente.
2. **Rampa Noturna de Carga e Inflexibilidade Hídrica:** Ao entardecer, a perda abrupta da curva solar gera uma rampa de potência ascendente que a hidroeletricidade nem sempre consegue atender instantaneamente devido a restrições de vazão sanitária e nível de reservatórios, exigindo a entrada imediata das termelétricas fósseis mais caras e poluentes.

---

## 3. Requisitos Específicos

### 3.1 Requisitos de Interfaces Externas

#### 3.1.1 Interfaces de Usuário e Documentação Interativa
- **UI-01 (Swagger UI / OpenAPI):** O sistema DEVE disponibilizar documentação interativa no endpoint `/docs`, com esquemas em português, exemplos de payload e descrições detalhadas de parâmetros.

#### 3.1.2 Interfaces de Software e Contratos de Dados
- **SI-01 (Contrato de Telemetria — `GridTelemetryItem`):**
  - `hour`: int ($0 \le h \le 23$).
  - `carbon_intensity_g_kwh`: float ($\ge 0.0$).
  - `primary_source`: string (não vazia).
  - `tariff_brl_kwh`: float ($\ge 0.0$).
- **SI-02 (Contrato de Requisição — `ScheduleRequest`):**
  - `task_name`: string ($\ge 1$ caractere).
  - `duration_hours`: int ($1 \le D \le 24$).
  - `deadline_hours_from_now`: int ($D \le W \le 48$).
  - `estimated_power_kw`: float ($P \ge 0.0$).
  - `current_hour`: int ($0 \le H_{\text{cur}} \le 23$).

#### 3.1.3 Interfaces de Comunicação e Segurança de Origem
- **CI-01 (Protocolo HTTP REST):** Todas as rotas comunicam via JSON em UTF-8.
- **CI-02 (Permissividade CORS):** Configuração com `allow_origins=["*"]`, `allow_methods=["*"]` e `allow_headers=["*"]`.

---

### 3.2 Requisitos Funcionais (RF)

#### 3.2.1 Ingestão e Validação da Telemetria da Rede (RF-TEL)

##### RF-TEL-01: Validação Estrita na Inicialização via TypeAdapter
- **Descrição:** O sistema DEVE carregar o arquivo `grid_telemetry.json` na inicialização do módulo e validá-lo contra `TypeAdapter(list[GridTelemetryItem])`.
- **Critério de Aceitação:** Falhas de tipo, campos ausentes ou valores negativos no JSON abortam a inicialização com log explicativo (*fail-fast*).

##### RF-TEL-02: Disponibilização Imutável em Memória
- **Descrição:** Os 24 registros validados DEVEM permanecer acessíveis em memória para consultas $O(1)$ por índice de hora sem reabertura de arquivo por requisição.

---

#### 3.2.2 Motor de Otimização e Aritmética Circular (RF-OPT)

##### RF-OPT-01: Aritmética Circular com Rotação de Meia-Noite
- **Descrição:** O sistema DEVE suportar janelas de execução que ultrapassam a hora 23 e continuam na hora 0 e subsequentes, indexando os slots por $(H_{\text{inicio}} + i) \pmod{24}$.
- **Critério de Aceitação:** Uma tarefa iniciada às 22h com duração de 4h consome e analisa os dados das horas `[22, 23, 0, 1]` sem erros de índice.

##### RF-OPT-02: Varredura por Janela Deslizante
- **Descrição:** O sistema DEVE avaliar todas as posições de início candidatas $k \in [0, W - D]$.
- **Critério de Aceitação:** Para $W = D$, avalia exatamente $k=0$; para $W > D$, varre todos os deslocamentos viáveis.

##### RF-OPT-03: Hierarquia de Desempate Multicritério
- **Descrição:** O sistema DEVE selecionar a janela ótima seguindo estritamente a ordem:
  1. Menor emissão total de carbono ($\text{gCO}_2$).
  2. Menor custo financeiro total ($\text{R\$}$).
  3. Menor deslocamento de início ($k$ mais próximo).

---

#### 3.2.3 Cálculo de Economia e Recomendações Dinâmicas (RF-SAV)

##### RF-SAV-01: Quantificação de Economia com Proteção contra Divisão por Zero
- **Descrição:** O sistema DEVE computar a economia absoluta e percentual de carbono e custo em relação ao agendamento imediato.
- **Critério de Aceitação:** Para tarefas de potência $P = 0.0\text{ kW}$ ou quando a execução imediata já é a ótima, as porcentagens de economia devem retornar $0.0\%$ sem disparar `ZeroDivisionError`.

##### RF-SAV-02: Geração de Mensagem em Linguagem Natural
- **Descrição:** O sistema DEVE gerar uma mensagem textual descritiva em português no campo `recommendation_summary` informando o horário de início e término, o percentual de redução de carbono/custo e a fonte limpa aproveitada.

---

#### 3.2.4 Exposição de Endpoints REST (RF-API)

##### RF-API-01: Endpoint de Saúde (`GET /`)
- **Descrição:** Retorna status operacional e versão (`{"status": "healthy", "service": "EcoOps API", "version": "1.0.0"}`).

##### RF-API-02: Endpoint de Telemetria (`GET /api/grid-telemetry`)
- **Descrição:** Retorna a lista completa dos 24 objetos horários de telemetria base.

##### RF-API-03: Endpoint de Agendamento (`POST /api/schedule`)
- **Descrição:** Recebe o payload `ScheduleRequest`, executa a otimização e retorna o objeto `ScheduleResponse` com status HTTP 200.

---

### 3.3 Requisitos Não-Funcionais (RNF)

#### 3.3.1 Desempenho e Latência (RNF-PERF)
- **RNF-PERF-01 (Latência do Solver):** O cálculo de otimização de uma requisição DEVE ser concluído em tempo inferior a **$5\text{ms}$** ($T_{calc} < 5\text{ms}$).
- **RNF-PERF-02 (Tempo de Inicialização):** O boot da aplicação e validação dos dados em memória DEVE ocorrer em menos de **$1.0\text{s}$**.

#### 3.3.2 Qualidade Arquitetural e Tipagem Estrita (RNF-ARCH)
- **RNF-ARCH-01 (Conformidade PEP 585):** O código DEVE utilizar exclusivamente tipos genéricos nativos (`list[...]`, `dict[...]`), eliminando o uso de `typing.List` e `typing.Dict`.
- **RNF-ARCH-02 (Validação Pydantic V2):** As validações de modelo DEVEM utilizar o decorador `@model_validator(mode="after")`.

#### 3.3.3 Precisão Numérica e Integridade Matemática (RNF-PREC)
- **RNF-PREC-01 (Precisão Decimal):** Valores monetários e percentuais devem ser arredondados com no mínimo 2 casas decimais; emissões em gramas devem manter precisão de 2 casas decimais.

#### 3.3.4 Confiabilidade e Autonomia Operacional (RNF-RELI)
- **RNF-RELI-01 (Autonomia In-Memory):** O serviço DEVE ser totalmente funcional sem conexões externas de rede ou banco de dados.

---

## 4. Modelagem de Domínio e Regras de Negócio Matemáticas

### 4.1 Casos de Uso do Sistema

#### 4.1.1 Diagrama de Casos de Uso

```mermaid
flowchart LR
    subgraph Atores ["Atores"]
        DEV["Engenheiro de Software / Pipeline (Ator)"]
        DASH["Frontend / Dashboard ESG (Ator)"]
    end

    subgraph FronteiraSistema ["Sistema EcoOps"]
        CDU1(["CDU01: Calcular Agendamento Ótimo de Carga"])
        CDU2(["CDU02: Consultar Telemetria Horária da Rede"])
        CDU3(["CDU03: Verificar Integridade e Saúde da API"])
        
        SUB1(["Avaliar Janela Imediata (k = 0)"])
        SUB2(["Varredura Circular de Janelas Candidatas"])
        SUB3(["Calcular Economia e Gerar Recomendação"])
    end

    DEV --> CDU1
    DASH --> CDU1
    DASH --> CDU2
    DEV --> CDU3

    CDU1 -.->|«inclui»| SUB1
    CDU1 -.->|«inclui»| SUB2
    CDU1 -.->|«inclui»| SUB3
```

---

#### 4.1.2 CDU01: Calcular Agendamento Ótimo de Carga
- **Ator Principal:** Desenvolvedor / Pipeline / Dashboard.
- **Pré-condições:** Serviço EcoOps ativo; payload com parâmetros válidos ($D \le W$, $P \ge 0$, $0 \le H_{\text{cur}} \le 23$).
- **Fluxo Principal:**
  1. O cliente envia `POST /api/schedule` com o payload JSON da carga.
  2. O Pydantic valida os tipos e restrições de limites.
  3. O solver calcula a linha de base imediata ($k=0$) gerando o detalhamento horário.
  4. O solver avalia todas as janelas candidatas $k \in [0, W - D]$.
  5. Aplica os critérios de desempate e identifica a janela com menor emissão.
  6. Calcula a economia absoluta e percentual de carbono e custo.
  7. Constrói a mensagem em linguagem natural em português.
  8. Retorna o objeto `ScheduleResponse` estruturado com HTTP 200 em $< 5\text{ms}$.
- **Fluxos Alternativos:**
  - *1A (Prazo Menor que a Duração — $W < D$):* O validador rejeita a requisição e retorna HTTP 422 Unprocessable Entity com a mensagem de erro.
  - *1B (Potência Nula — $P = 0.0$):* O sistema processa normalmente, retornando emissões zero e economia $0.0\%$.

---

#### 4.1.3 CDU02: Consultar Telemetria Horária da Rede Elétrica
- **Ator Principal:** Dashboard / Aplicação Cliente.
- **Fluxo Principal:**
  1. O cliente envia `GET /api/grid-telemetry`.
  2. O controlador recupera a lista `GRID_TELEMETRY` mantida em memória.
  3. Retorna o array JSON com os 24 pontos horários com HTTP 200.

---

#### 4.1.4 CDU03: Verificar Integridade e Saúde da API
- **Ator Principal:** Monitor de Infraestrutura / Healthcheck.
- **Fluxo Principal:**
  1. O cliente envia `GET /`.
  2. Retorna `{"status": "healthy", "service": "EcoOps API", "version": "1.0.0"}` com HTTP 200.

---

### 4.2 Regras de Negócio Matemáticas (RN)

#### 4.2.1 RN-MAT-01: Aritmética Circular com Módulo 24 para Transição de Meia-Noite
- **Descrição da Regra:**
  A rede elétrica segue um ciclo contínuo e repetitivo de 24 horas. Qualquer cálculo de hora de execução para uma janela iniciada em $H_{\text{inicio}}$ e duração de $D$ horas utiliza aritmética modular base 24.
- **Formulação Matemática:**
  $$\text{HoraSlot}(i) = (H_{\text{inicio}} + i) \pmod{24}, \quad \forall i \in \{0, 1, \dots, D - 1\}$$
  $$\text{HoraTermino} = (H_{\text{inicio}} + D) \pmod{24}$$

---

#### 4.2.2 RN-MAT-02: Espaço de Busca da Janela Deslizante
- **Descrição da Regra:**
  Dada uma duração de tarefa $D$ e um prazo máximo de conclusão $W$ horas a partir da hora atual $H_{\text{cur}}$ (com $D \le W$), o número total de janelas candidatas $N_{janelas}$ e os deslocamentos válidos $k$ são estritamente delimitados por:
- **Formulação Matemática:**
  $$k \in \left\{0, 1, 2, \dots, (W - D)\right\}$$
  $$N_{janelas} = W - D + 1$$
  $$H_{\text{inicio}}(k) = (H_{\text{cur}} + k) \pmod{24}$$

---

#### 4.2.3 RN-MAT-03: Função Objetivo Multicritério e Hierarquia de Desempate
- **Descrição da Regra:**
  Para cada janela candidata $k$, calcula-se a emissão total de carbono $E(k)$, o custo financeiro total $C(k)$ e a intensidade média de carbono $I_{med}(k)$:
- **Formulação Matemática:**
  $$E(k) = \sum_{i=0}^{D-1} P \cdot I[(H_{\text{inicio}}(k) + i) \pmod{24}]$$
  $$C(k) = \sum_{i=0}^{D-1} P \cdot T[(H_{\text{inicio}}(k) + i) \pmod{24}]$$
  $$I_{med}(k) = \frac{1}{D} \sum_{i=0}^{D-1} I[(H_{\text{inicio}}(k) + i) \pmod{24}]$$
  Onde $I[h]$ é a intensidade em $\text{gCO}_2\text{eq/kWh}$, $T[h]$ é a tarifa em $\text{R\$/kWh}$ e $P$ é a potência em $\text{kW}$.

  **Hierarquia de Minimização:**
  Uma janela candidata $k_A$ é estritamente superior a $k_B$ ($k_A \prec k_B$) se, e somente se:
  $$(E(k_A) < E(k_B)) \lor (E(k_A) = E(k_B) \land C(k_A) < C(k_B)) \lor (E(k_A) = E(k_B) \land C(k_A) = C(k_B) \land k_A < k_B)$$

---

#### 4.2.4 RN-MAT-04: Cálculo de Economia e Proteção contra Divisão por Zero
- **Descrição da Regra:**
  Seja $k=0$ a janela de execução imediata e $k^*$ a janela ótima selecionada.
- **Formulação Matemática:**
  $$\Delta E = \max(0.0, E(0) - E(k^*))$$
  $$\Delta C = \max(0.0, C(0) - C(k^*))$$
  $$\% \Delta E = \begin{cases} \left( \frac{\Delta E}{E(0)} \right) \cdot 100, & \text{se } E(0) > 0 \\ 0.0, & \text{se } E(0) = 0 \end{cases}$$
  $$\% \Delta C = \begin{cases} \left( \frac{\Delta C}{C(0)} \right) \cdot 100, & \text{se } C(0) > 0 \\ 0.0, & \text{se } C(0) = 0 \end{cases}$$

---

#### 4.2.5 RN-VAL-01: Validação Estrita de Janela de Tolerância
- **Descrição da Regra:**
  O prazo limite de conclusão em horas a partir de agora ($W$) não pode ser inferior à duração da tarefa ($D$).
- **Formulação Matemática:**
  $$\text{Validade}(D, W) = \begin{cases} \text{VÁLIDO}, & \text{se } W \ge D \land D \ge 1 \\ \text{INVÁLIDO}, & \text{se } W < D \lor D < 1 \end{cases}$$

---

## 5. Matriz de Rastreabilidade e Metodologias de Verificação

### 5.1 Matriz de Rastreabilidade de Requisitos (RTM)

| ID do Requisito | Descrição | Regra de Negócio | Caso de Uso | Método de Verificação |
| :--- | :--- | :--- | :--- | :--- |
| **RF-TEL-01** | Validação no Boot via TypeAdapter | N/A | N/A | Teste de inicialização e injeção de JSON inválido |
| **RF-TEL-02** | Telemetria In-Memory $O(1)$ | N/A | CDU02 | Teste de endpoint `GET /api/grid-telemetry` |
| **RF-OPT-01** | Aritmética Circular Módulo 24 | RN-MAT-01 | CDU01 | Teste unitário `test_rollover_across_midnight` |
| **RF-OPT-02** | Varredura de Janela Deslizante | RN-MAT-02 | CDU01 | Teste unitário `test_equal_duration_and_deadline` |
| **RF-OPT-03** | Desempate Multicritério | RN-MAT-03 | CDU01 | Teste unitário `test_cost_and_offset_tie_breakers` |
| **RF-SAV-01** | Economia com Salvaguarda de Zero | RN-MAT-04 | CDU01 | Teste unitário `test_zero_power_workload` |
| **RF-SAV-02** | Recomendação em Linguagem Natural | N/A | CDU01 | Teste de asserção de string em português |
| **RF-API-01** | Endpoint de Saúde `GET /` | N/A | CDU03 | Teste de integração de rota |
| **RF-API-02** | Endpoint Telemetria `GET /api/grid-telemetry` | N/A | CDU02 | Teste de integração de rota |
| **RF-API-03** | Endpoint Agendador `POST /api/schedule` | Todas | CDU01 | Teste de ponta a ponta com carga real |
| **RNF-PERF-01**| Latência do Solver $< 5\text{ms}$ | RN-MAT-02 | CDU01 | Benchmark de tempo de execução |
| **RNF-ARCH-01**| Tipagem Moderna PEP 585 | N/A | Todos | Análise estática de código e inspeção |
| **RNF-ARCH-02**| Validação Pydantic V2 | RN-VAL-01 | CDU01 | Teste unitário `test_invalid_deadline_smaller_than_duration` |
| **RNF-PREC-01**| Precisão Numérica e Arredondamento | RN-MAT-04 | CDU01 | Asserções numéricas `assertAlmostEqual` |
| **RNF-RELI-01**| Autonomia Operacional In-Memory | N/A | Todos | Execução isolada sem serviços externos |

---

### 5.2 Metodologias de Verificação e Testes Automatizados

O sistema conta com suíte de testes unitários automatizada implementada em `tests/test_solver.py` utilizando o framework padrão `unittest` do Python:

```bash
$ .venv/bin/python -m unittest tests/test_solver.py
.....
----------------------------------------------------------------------
Ran 5 tests in 0.002s

OK
```

**Cobertura dos Cenários de Teste:**
1. `test_rollover_across_midnight`: Valida o comportamento de rotação circular através da meia-noite (hora 22 com duração 4 resultando nos slots `[22, 23, 0, 1]`) e confere os cálculos de carbono.
2. `test_equal_duration_and_deadline`: Valida a condição limite $D = W$, garantindo que apenas a janela imediata é avaliada ($k=0$), retornando $0.0\%$ de economia e mensagem correta.
3. `test_zero_power_workload`: Valida cargas com $P = 0.0\text{ kW}$, garantindo que não ocorram erros de divisão por zero.
4. `test_cost_and_offset_tie_breakers`: Valida o desempate hierárquico por menor custo e menor tempo de início em matrizes sintéticas de teste.
5. `test_invalid_deadline_smaller_than_duration`: Valida a rejeição estrita via Pydantic V2 com `ValidationError` quando $W < D$.

---

## 6. Aprovação e Assinatura do Documento

Este Documento de Especificação de Requisitos de Software foi elaborado, auditado tecnicamente e aprovado como especificação baseline oficial para o projeto EcoOps:

| Papel / Atribuição | Nome do Responsável | Assinatura / Registro Técnico | Data |
| :--- | :--- | :--- | :--- |
| **Autor, Engenheiro de Software Líder e Arquiteto de Sistemas** | Henry Maia Fagundes | *Henry Maia Fagundes* | 28 de agosto de 2026 |

---
*Fim do Documento de Especificação de Requisitos — EcoOps*
