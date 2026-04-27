"use client";

import { useSearchParams } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  METRICS,
  buildContext,
  parseMetric,
  parseRangeDays,
  parseView,
  type MetricDef,
} from "../../lib/metrics/config";
import {
  prs,
  incidents,
  engineers,
  dailyMetrics,
} from "../../lib/mock-data";

interface TooltipPoint {
  payload: { date: string; value: number };
}

function CustomTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: TooltipPoint[];
  metric: MetricDef;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const { date, value } = payload[0]!.payload;
  const formatted = metric.formatter(value);
  const unit = metric.unit ? ` ${metric.unit}` : "";
  return (
    <div className="bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums shadow-none">
      <div className="text-text-muted">{date}</div>
      <div className="text-text-primary mt-1">
        {formatted}
        {unit}
      </div>
    </div>
  );
}

function shortDate(iso: string): string {
  return iso.slice(5);
}

export function MainChart() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const view = parseView(searchParams.get("view"));
  const metricId = parseMetric(searchParams.get("metric"));
  const metric = METRICS[metricId];

  const ctx = buildContext(
    { prs, incidents, engineers, dailyMetrics },
    rangeDays,
    view,
    "current",
  );
  const series = metric.computeDaily(ctx).map((d) => ({
    date: shortDate(d.date),
    value: d.value,
  }));

  const interval = Math.max(0, Math.ceil(rangeDays / 10) - 1);

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        {metric.label} · Last {rangeDays} days
      </h2>
      <div className="mt-4 h-[320px] border border-rule bg-bg-raised p-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-rule)"
            />
            <XAxis
              dataKey="date"
              interval={interval}
              tick={{
                fill: "var(--color-text-muted)",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "var(--color-rule)" }}
              tickLine={{ stroke: "var(--color-rule)" }}
              tickMargin={6}
            />
            <YAxis
              tickFormatter={(n: number) =>
                (metric.yAxisFormatter ?? metric.formatter)(n)
              }
              tick={{
                fill: "var(--color-text-muted)",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "var(--color-rule)" }}
              tickLine={{ stroke: "var(--color-rule)" }}
              width={44}
            />
            <Tooltip
              content={<CustomTooltip metric={metric} />}
              cursor={{ stroke: "var(--color-rule-strong)", strokeWidth: 1 }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--color-accent)"
              strokeWidth={1.5}
              fill="var(--color-accent)"
              fillOpacity={0.08}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
