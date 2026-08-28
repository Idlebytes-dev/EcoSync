from pydantic import BaseModel, Field, model_validator


class GridTelemetryItem(BaseModel):
    hour: int = Field(..., ge=0, le=23, description="Hour of the day (0-23)")
    carbon_intensity_g_kwh: float = Field(..., ge=0.0, description="Carbon intensity in gCO2eq/kWh")
    primary_source: str = Field(..., min_length=1, description="Primary energy generation source")
    tariff_brl_kwh: float = Field(..., ge=0.0, description="Electricity tariff in BRL/kWh")


class HourlySlotBreakdown(BaseModel):
    hour: int = Field(..., ge=0, le=23, description="Hour of the day (0-23)")
    primary_source: str = Field(..., description="Primary energy generation source")
    carbon_intensity_g_kwh: float = Field(..., description="Carbon intensity in gCO2eq/kWh")
    tariff_brl_kwh: float = Field(..., description="Electricity tariff in BRL/kWh")
    hourly_carbon_g: float = Field(..., description="Total carbon emitted in this hour (gCO2eq)")
    hourly_cost_brl: float = Field(..., description="Total cost incurred in this hour (BRL)")


class ScheduleWindowMetrics(BaseModel):
    start_hour: int = Field(..., ge=0, le=23, description="Execution start hour (0-23)")
    end_hour: int = Field(..., ge=0, le=23, description="Execution completion hour (0-23)")
    delay_hours: int = Field(..., ge=0, description="Shift / delay in hours relative to current_hour")
    total_carbon_g: float = Field(..., ge=0.0, description="Total carbon emission in grams")
    total_cost_brl: float = Field(..., ge=0.0, description="Total cost in BRL")
    avg_carbon_intensity_g_kwh: float = Field(..., ge=0.0, description="Average carbon intensity (gCO2eq/kWh)")
    hourly_breakdown: list[HourlySlotBreakdown] = Field(default_factory=list, description="Hourly slot execution details")


class SavingsSummary(BaseModel):
    carbon_saved_g: float = Field(..., description="Carbon saved in grams")
    carbon_saved_percent: float = Field(..., description="Percentage of carbon saved")
    cost_saved_brl: float = Field(..., description="Cost saved in BRL")
    cost_saved_percent: float = Field(..., description="Percentage of cost saved")


class ScheduleRequest(BaseModel):
    task_name: str = Field(..., min_length=1, description="Name or identifier of the workload")
    duration_hours: int = Field(..., gt=0, le=24, description="Duration of the task in hours")
    deadline_hours_from_now: int = Field(..., gt=0, le=48, description="Maximum window (hours from now) to finish")
    estimated_power_kw: float = Field(..., ge=0.0, description="Average power consumption in kW")
    current_hour: int = Field(..., ge=0, le=23, description="Current hour of the day (0-23)")

    @model_validator(mode="after")
    def validate_deadline_ge_duration(self) -> "ScheduleRequest":
        if self.deadline_hours_from_now < self.duration_hours:
            raise ValueError("deadline_hours_from_now must be greater than or equal to duration_hours")
        return self


class ScheduleResponse(BaseModel):
    task_name: str = Field(..., description="Name of the scheduled workload")
    duration_hours: int = Field(..., description="Workload duration in hours")
    estimated_power_kw: float = Field(..., description="Workload estimated power in kW")
    total_energy_kwh: float = Field(..., description="Total energy required in kWh")
    immediate_schedule: ScheduleWindowMetrics = Field(..., description="Metrics if executed immediately")
    optimal_schedule: ScheduleWindowMetrics = Field(..., description="Metrics if executed at optimal window")
    savings: SavingsSummary = Field(..., description="Savings achieved by shifting execution")
    recommendation_summary: str = Field(..., description="Human-readable recommendation message")
