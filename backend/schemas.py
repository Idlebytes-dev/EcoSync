from pydantic import BaseModel, Field, model_validator


class GridTelemetryItem(BaseModel):
    hour: int = Field(..., ge=0, le=23, description="Hora do dia (0 a 23)")
    carbon_intensity_g_kwh: float = Field(..., ge=0.0, description="Intensidade de carbono em gCO2eq/kWh")
    primary_source: str = Field(..., min_length=1, description="Fonte primária de geração de energia (ex.: Solar, Eólica, Hídrica, Gás Peaker)")
    tariff_brl_kwh: float = Field(..., ge=0.0, description="Preço do kilowatt/hora em reais (R$/kWh)")


class HourlySlotBreakdown(BaseModel):
    hour: int = Field(..., ge=0, le=23, description="Hora do dia (0 a 23)")
    primary_source: str = Field(..., description="Fonte primária de geração de energia")
    carbon_intensity_g_kwh: float = Field(..., description="Intensidade de carbono em gCO2eq/kWh")
    tariff_brl_kwh: float = Field(..., description="Preço do kilowatt/hora em reais (R$/kWh)")
    hourly_carbon_g: float = Field(..., description="Emissão total de carbono nesta hora (gCO2eq)")
    hourly_cost_brl: float = Field(..., description="Custo financeiro total incorrido nesta hora em reais (R$)")


class ScheduleWindowMetrics(BaseModel):
    start_hour: int = Field(..., ge=0, le=23, description="Hora de início da execução (0 a 23)")
    end_hour: int = Field(..., ge=0, le=23, description="Hora de término da execução (0 a 23)")
    delay_hours: int = Field(..., ge=0, description="Deslocamento / atraso em horas em relação à hora atual")
    total_carbon_g: float = Field(..., ge=0.0, description="Emissão total de carbono em gramas (gCO2eq)")
    total_cost_brl: float = Field(..., ge=0.0, description="Custo financeiro total em reais (R$)")
    avg_carbon_intensity_g_kwh: float = Field(..., ge=0.0, description="Intensidade média de carbono (gCO2eq/kWh)")
    hourly_breakdown: list[HourlySlotBreakdown] = Field(default_factory=list, description="Detalhamento horário slot a slot da execução da tarefa")


class SavingsSummary(BaseModel):
    carbon_saved_g: float = Field(..., description="Carbono economizado em gramas (gCO2eq)")
    carbon_saved_percent: float = Field(..., description="Percentual de carbono economizado (%)")
    cost_saved_brl: float = Field(..., description="Custo financeiro economizado em reais (R$)")
    cost_saved_percent: float = Field(..., description="Percentual de custo financeiro economizado (%)")


class ScheduleRequest(BaseModel):
    task_name: str = Field(..., min_length=1, description="Nome ou identificador da carga de trabalho / tarefa")
    duration_hours: int = Field(..., gt=0, le=24, description="Duração estimada da tarefa em horas (1 a 24)")
    deadline_hours_from_now: int = Field(..., gt=0, le=48, description="Janela limite máxima (em horas a partir de agora) para conclusão da tarefa")
    estimated_power_kw: float = Field(..., ge=0.0, description="Consumo médio estimado de potência em kW")
    current_hour: int = Field(..., ge=0, le=23, description="Hora atual do dia (0 a 23)")

    @model_validator(mode="after")
    def validate_deadline_ge_duration(self) -> "ScheduleRequest":
        if self.deadline_hours_from_now < self.duration_hours:
            raise ValueError("deadline_hours_from_now must be greater than or equal to duration_hours")
        return self


class ScheduleResponse(BaseModel):
    task_name: str = Field(..., description="Nome da carga de trabalho agendada")
    duration_hours: int = Field(..., description="Duração da tarefa em horas")
    estimated_power_kw: float = Field(..., description="Potência estimada da tarefa em kW")
    total_energy_kwh: float = Field(..., description="Consumo total de energia estimado em kWh")
    immediate_schedule: ScheduleWindowMetrics = Field(..., description="Métricas e detalhamento do cenário de execução imediata")
    optimal_schedule: ScheduleWindowMetrics = Field(..., description="Métricas e detalhamento do cenário de execução na janela ótima")
    savings: SavingsSummary = Field(..., description="Resumo comparativo da economia obtida pelo deslocamento da execução")
    recommendation_summary: str = Field(..., description="Mensagem de recomendação em linguagem natural (Português)")
