import { format } from "echarts";

import { ChartState, CHART_TOKENS, LineChart } from "@components/charts";
import type { LearningCurvePoint } from "types";

import { CHART } from "../../chartColors";

const CHART_HEIGHT = 280;

interface CurveRun {
  documents: number;
  label: string;
  macroF1: number;
  isSelected: boolean;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

interface LearningCurveChartProps {
  points: LearningCurvePoint[];
  baselineMacroF1?: number | null;
  selectedModelId?: number | null;
}

const LearningCurveChart = ({ points, baselineMacroF1, selectedModelId }: LearningCurveChartProps) => {
  const sortedPoints = [...points].sort((a, b) => a.num_train_documents - b.num_train_documents || a.run_id - b.run_id);

  const selectedPoint = sortedPoints.find((point) => point.model_id === selectedModelId);

  const baselineValue =
    typeof baselineMacroF1 === "number" && Number.isFinite(baselineMacroF1) ? baselineMacroF1 : null;

  // one entry per run, ordered by document count; the base model sits at 0
  const runs: CurveRun[] = [
    ...(baselineValue === null
      ? []
      : [{ documents: 0, label: "Base model", macroF1: baselineValue, isSelected: false }]),
    ...sortedPoints.map((point) => ({
      documents: point.num_train_documents,
      label: point.name?.trim() || `Run #${point.run_id}`,
      macroF1: point.macro_f1,
      isSelected: point.model_id === selectedModelId,
    })),
  ];
  const xData = runs.map((run) => run.documents);
  const f1Data = runs.map((run) => run.macroF1);
  const runsAt = (documents: number) => runs.filter((run) => run.documents === documents);

  // the line runs through the mean of runs that share a document count
  const meanData = xData.map((documents, index) =>
    xData.indexOf(documents) === index ? mean(runsAt(documents).map((run) => run.macroF1)) : null
  );

  const tooltipFormatter = (value: string) => {
    const documents = Number(value);
    const runsHere = runsAt(documents);
    const rows = runsHere.map(
      (run) =>
        `${format.encodeHTML(run.label)}${run.isSelected ? " (this model)" : ""}: <b>${formatPercent(run.macroF1)}</b>`
    );
    if (runsHere.length > 1) {
      rows.push(`Mean: <b>${formatPercent(mean(runsHere.map((run) => run.macroF1)))}</b>`);
    }
    return [`Training documents: ${documents.toLocaleString()}`, ...rows].join("<br/>");
  };

  if (xData.length === 0) {
    return (
      <ChartState
        variant="empty"
        title="No learning curve data"
        message="No comparable completed runs with evaluation results are available."
        height={CHART_HEIGHT}
      />
    );
  }

  return (
    <>
      <LineChart
        xData={xData}
        xAxisType="value"
        xName="Training documents"
        yName="Macro F1"
        yMin={0}
        yMax={1}
        height={CHART_HEIGHT}
        showLegend={false}
        notMerge
        xAxisFormatter={(value) => {
          const numericValue = Number(value);

          return baselineValue !== null && numericValue === 0 ? "Base model" : numericValue.toLocaleString();
        }}
        tooltipFormatter={tooltipFormatter}
        valueFormatter={formatPercent}
        series={[
          {
            name: "Mean Macro F1",
            data: meanData,
            color: CHART.exactF1,
            smooth: false,
            connectNulls: true,
          },
          {
            name: "Macro F1",
            data: f1Data,
            color: CHART.exactF1,
            markersOnly: true,
            highlightPoint: selectedPoint
              ? {
                  x: selectedPoint.num_train_documents,
                  y: selectedPoint.macro_f1,
                  color: CHART_TOKENS.primary,
                  symbolSize: 12,
                }
              : undefined,
          },
        ]}
      />

      {xData.length === 1 && (
        <p role="note">
          {baselineValue !== null
            ? "Only the base model result is available."
            : "One completed run is available. Train the same base model with a different amount of data to form a learning curve."}
        </p>
      )}
    </>
  );
};

export default LearningCurveChart;
