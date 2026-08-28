from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import TypeAdapter

from backend.schemas import GridTelemetryItem, ScheduleRequest, ScheduleResponse
from backend.solver import optimize_schedule

# Carrega e valida a telemetria da rede uma única vez na inicialização
DATA_PATH = Path(__file__).parent / "data" / "grid_telemetry.json"

_telemetry_adapter = TypeAdapter(list[GridTelemetryItem])
with open(DATA_PATH, "r", encoding="utf-8") as f:
    GRID_TELEMETRY: list[GridTelemetryItem] = _telemetry_adapter.validate_json(f.read())

app = FastAPI(
    title="EcoOps API",
    version="1.0.0",
    description=(
        "API do **EcoOps**: Agendador inteligente de cargas de trabalho computacionais "
        "consciente de emissões de carbono e tarifas elétricas da rede."
    ),
    contact={
        "name": "EcoOps Team",
    },
)

# Habilita o CORS para integração com o frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(
    "/",
    tags=["Saúde do Sistema"],
    summary="Verificação de Integridade da API",
    description="Retorna o status de saúde operacional e a versão atual da API EcoOps.",
    response_description="Status de integridade operacional do serviço",
)
def health_check() -> dict[str, str]:
    """Verificação de saúde (health check) e metadados da API."""
    return {
        "status": "healthy",
        "service": "EcoOps API",
        "version": "1.0.0",
    }


@app.get(
    "/api/grid-telemetry",
    response_model=list[GridTelemetryItem],
    tags=["Telemetria da Rede"],
    summary="Consultar Telemetria Horária da Rede Elétrica",
    description=(
        "Retorna a curva base de telemetria horária de 24 horas (0 a 23h), contendo "
        "a intensidade de emissão de carbono (gCO2eq/kWh), fonte primária de geração de energia "
        "e o preço do kilowatt/hora em reais (R$/kWh)."
    ),
    response_description="Lista contendo os 24 pontos horários de telemetria da rede elétrica",
)
def get_grid_telemetry() -> list[GridTelemetryItem]:
    """Retorna a telemetria de 24 horas da rede com intensidade de carbono e tarifas."""
    return GRID_TELEMETRY


@app.post(
    "/api/schedule",
    response_model=ScheduleResponse,
    tags=["Agendador de Cargas"],
    summary="Calcular Agendamento Ótimo Consciente de Carbono",
    description=(
        "Calcula a janela ótima de execução para a tarefa dentro da tolerância de prazo (deadline), "
        "utilizando busca por janela deslizante e rotação horária de 24 horas. Retorna a comparação detalhada "
        "entre a execução imediata e o agendamento ótimo, incluindo economia percentual e detalhamento slot a slot."
    ),
    response_description="Relatório comparativo completo entre agendamento imediato e ótimo",
)
def schedule_workload(request: ScheduleRequest) -> ScheduleResponse:
    """
    Calcula o agendamento ótimo considerando emissões de carbono dentro da janela limite,
    comparando as emissões de carbono e tarifas elétricas entre o agendamento imediato e o ótimo.
    """
    return optimize_schedule(request, GRID_TELEMETRY)