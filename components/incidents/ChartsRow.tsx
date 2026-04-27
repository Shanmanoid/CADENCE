"use client";

import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { incidents } from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import {
  buildIncidentContext,
  computeIncidentAnalytics,
  type FrequencyPoint,
  type ServiceCount,
} from "../../lib/incidents/compute";

export function ChartsRow() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const ctx = buildIncidentContext(rangeDays, incidents);
  const { frequencySeries, perService } = computeIncidentAnalytics(ctx);
  const xInterval = Math.max(0, Math.ceil(rangeDays / 10) - 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <FrequencyChart series={frequencySeries} xInterval={xInterval} />
      <ServiceChart data={perService} />
    </div>
  );
}

interface FreqTooltipPoint {
  payload: FrequencyPoint;
}

function FrequencyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: FreqTooltipPoint[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]!.payload;
  const total = d.p1 + d.p2 + d.p3 + d.p4;
  return (
    <div className="bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums">
      <div className="text-text-muted">{d.date}</div>
      <div className="mt-1 text-text-primary">Total: {total}</div>
      {d.p1 > 0 && <div className="text-critical">P1: {d.p1}</div>}
      {d.p2 > 0 && <div className="text-warning">P2: {d.p2}</div>}
      {d.p3 > 0 && <div className="text-info">P3: {d.p3}</div>}
      {d.p4 > 0 && <div className="text-text-faint">P4: {d.p4}</div>}
    </div>
  );
}

interface ServiceTooltipPoint {
  payload: ServiceCount;
}

function ServiceTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ServiceTooltipPoint[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]!.payload;
  return (
    <div className="bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums">
      <div className="text-text-muted">{d.service}</div>
      <div className="mt-1 text-text-primary">{d.count} incidents</div>
    </div>
  );
}

function SeverityDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`block w-2 h-2 ${color}`} />
      {label}
    </span>
  );
}

function FrequencyChart({
  series,
  xInterval,
}: {
  series: FrequencyPoint[];
  xInterval: number;
}) {
  return (
    <section>
      <h3 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Frequency by severity
      </h3>
      <div className="mt-3 h-[280px] border border-rule bg-bg-raised p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={series}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-rule)"
            />
            <XAxis
              dataKey="date"
              interval={xInterval}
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
              tick={{
                fill: "var(--color-text-muted)",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "var(--color-rule)" }}
              tickLine={{ stroke: "var(--color-rule)" }}
              width={36}
              allowDecimals={false}
            />
            <Tooltip
              content={<FrequencyTooltip />}
              cursor={{ fill: "var(--color-bg-elevated)" }}
            />
            <Bar
              dataKey="p1"
              stackId="sev"
              fill="var(--color-critical)"
              isAnimationActive={false}
            />
            <Bar
              dataKey="p2"
              stackId="sev"
              fill="var(--color-warning)"
              isAnimationActive={false}
            />
            <Bar
              dataKey="p3"
              stackId="sev"
              fill="var(--color-info)"
              isAnimationActive={false}
            />
            <Bar
              dataKey="p4"
              stackId="sev"
              fill="var(--color-text-faint)"
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
        <SeverityDot color="bg-critical" label="P1" />
        <SeverityDot color="bg-warning" label="P2" />
        <SeverityDot color="bg-info" label="P3" />
        <SeverityDot color="bg-text-faint" label="P4" />
      </div>
    </section>
  );
}

function ServiceChart({ data }: { data: ServiceCount[] }) {
  return (
    <section>
      <h3 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        By service
      </h3>
      <div className="mt-3 h-[280px] border border-rule bg-bg-raised p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="var(--color-rule)"
            />
            <XAxis
              type="number"
              tick={{
                fill: "var(--color-text-muted)",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "var(--color-rule)" }}
              tickLine={{ stroke: "var(--color-rule)" }}
              allowDecimals={false}
            />
            <YAxis
              type="category"
              dataKey="service"
              tick={{
                fill: "var(--color-text-muted)",
                fontSize: 10,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "var(--color-rule)" }}
              tickLine={{ stroke: "var(--color-rule)" }}
              width={100}
            />
            <Tooltip
              content={<ServiceTooltip />}
              cursor={{ fill: "var(--color-bg-elevated)" }}
            />
            <Bar
              dataKey="count"
              fill="var(--color-text-muted)"
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
