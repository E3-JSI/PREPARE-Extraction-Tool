import type { EChartsOption } from "echarts";

import EChart from "../EChart";
import { buildAxisTooltipFormatter, type AxisTooltipItem } from "./tooltip";

export interface LineSeries {
  /** Series label shown in the legend and tooltip. */
  name: string;
  /** Y values, aligned by index with `xData`. Null entries render as gaps. */
  data: (number | null)[];
  /** Optional explicit line color (defaults to the theme palette). */
  color?: string;
  /** Smooth the line. Defaults to true. */
  smooth?: boolean;
  /** Fill the area under the line. */
  area?: boolean;
  /** Draw the line across null gaps (for series with sparse points). */
  connectNulls?: boolean;
  /** Show a marker for every data point. */
  showSymbol?: boolean;
  /** Draw only a marker per data point, with no connecting line. */
  markersOnly?: boolean;
  /** Draw a larger marker over one specific point. */
  highlightPoint?: {
    x: string | number;
    y: number;
    color?: string;
    symbolSize?: number;
  };
}

export interface LineChartProps {
  /** Category values along the x-axis. */
  xData: Array<string | number>;
  /** Use a proportional numeric axis instead of equally spaced categories. */
  xAxisType?: "category" | "value";
  /** One or more line series. */
  series: LineSeries[];
  height?: number;
  xName?: string;
  yName?: string;
  yMin?: number;
  yMax?: number;
  showLegend?: boolean;
  /** See {@link EChart}. Defaults to false so live data animates in. */
  notMerge?: boolean;
  /** Format y-values for the y-axis labels and tooltip series values. */
  valueFormatter?: (value: number) => string;
  /** Format visible x-axis labels. */
  xAxisFormatter?: (value: string) => string;
  /** Format the tooltip header independently of x-axis labels. */
  tooltipXAxisFormatter?: (value: string) => string;
  /** Build the whole tooltip (HTML) for the hovered x value, replacing the default body. */
  tooltipFormatter?: (xValue: string) => string;
}

/** Generic multi-series line chart. */
const LineChart = ({
  xData,
  xAxisType = "category",
  series,
  height = 300,
  xName,
  yName,
  yMin,
  yMax,
  showLegend = true,
  notMerge,
  valueFormatter,
  xAxisFormatter,
  tooltipXAxisFormatter,
  tooltipFormatter,
}: LineChartProps) => {
  const buildSeriesData = (values: (number | null)[]) => {
    if (xAxisType === "category") {
      return values;
    }

    return values.map((value, index) => [Number(xData[index]), value ?? "-"] as [number, number | "-"]);
  };

  const tooltipXFormatter = tooltipXAxisFormatter ?? xAxisFormatter;

  const option: EChartsOption = {
    grid: {
      left: 8,
      right: 16,
      top: showLegend ? 36 : 16,
      bottom: 8,
      outerBoundsMode: "same",
      outerBoundsContain: "all",
    },
    legend: showLegend ? { top: 0 } : undefined,
    tooltip: {
      trigger: "axis",
      // Build the body ourselves so both the header (x) and series values (y) are formatted.
      formatter: tooltipFormatter
        ? (params: unknown) => {
            const items = params as AxisTooltipItem[];
            return items.length ? tooltipFormatter(String(items[0].axisValue)) : "";
          }
        : valueFormatter || tooltipXFormatter
          ? buildAxisTooltipFormatter(valueFormatter, tooltipXFormatter)
          : undefined,
    },
    xAxis:
      xAxisType === "value"
        ? {
            type: "value",
            name: xName,
            nameLocation: "middle",
            nameGap: 28,
            axisLabel: xAxisFormatter
              ? {
                  formatter: (value: number) => xAxisFormatter(String(value)),
                }
              : undefined,
          }
        : {
            type: "category",
            data: xData.map(String),
            name: xName,
            nameLocation: "middle",
            nameGap: 28,
            boundaryGap: false,
            axisLabel: xAxisFormatter
              ? {
                  formatter: (value: string) => xAxisFormatter(value),
                }
              : undefined,
          },
    yAxis: {
      type: "value",
      name: yName,
      nameLocation: "middle",
      nameGap: 52,
      min: yMin,
      max: yMax,
      axisLabel: valueFormatter ? { formatter: (value: number) => valueFormatter(value) } : undefined,
    },
    series: series.map((s) => ({
      name: s.name,
      data: buildSeriesData(s.data),
      itemStyle: s.color ? { color: s.color } : undefined,
      ...(s.markersOnly
        ? { type: "scatter" as const, symbolSize: 7 }
        : {
            type: "line" as const,
            smooth: s.smooth ?? true,
            showSymbol: s.showSymbol ?? false,
            connectNulls: s.connectNulls ?? false,
            lineStyle: s.color ? { color: s.color, width: 2 } : { width: 2 },
            areaStyle: s.area ? { opacity: 0.08 } : undefined,
          }),
      markPoint: s.highlightPoint
        ? {
            silent: true,
            symbol: "circle",
            symbolSize: s.highlightPoint.symbolSize ?? 10,
            label: { show: false },
            itemStyle: {
              color: s.highlightPoint.color ?? s.color,
            },
            data: [
              {
                name: s.name,
                coord: [s.highlightPoint.x, s.highlightPoint.y],
              },
            ],
          }
        : undefined,
    })),
  };

  return <EChart option={option} height={height} notMerge={notMerge} />;
};

export default LineChart;
