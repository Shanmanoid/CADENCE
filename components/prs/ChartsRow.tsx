"use client";

import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { prs } from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import {
  buildPRContext,
  computePRAnalytics,
  type SizeBucket,
  type VelocityPoint,
} from "../../lib/prs/compute";

export function ChartsRow() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const ctx = buildPRContext(rangeDays, prs);
  const { velocitySeries, sizeDistribution } = computePRAnalytics(ctx);

  const xInterval = Math.max(0, Math.ceil(rangeDays / 10) - 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <VelocityChart series={velocitySeries} xInterval={xInterval} />
      <SizeChart distribution={sizeDistribution} />
    </div>
  );
}

interface VelocityTooltipPoint {
  payload: VelocityPoint;
}

function VelocityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: VelocityTooltipPoint[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const { date, opened, merged } = payload[0]!.payload;
  return (
    <div className="bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums">
      <div className="text-text-muted">{date}</div>
      <div className="mt-1 text-info">Opened: {opened}</div>
      <div className="text-accent">Merged: {merged}</div>
    </div>
  );
}

interface SizeTooltipPoint {
  payload: SizeBucket;
}

function SizeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: SizeTooltipPoint[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const { bucket, count } = payload[0]!.payload;
  return (
    <div className="bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums">
      <div className="text-text-muted">{bucket} lines</div>
      <div className="mt-1 text-text-primary">{count} PRs</div>
    </div>
  );
}

function VelocityChart({
  series,
  xInterval,
}: {
  series: VelocityPoint[];
  xInterval: number;
}) {
  return (
    <section>
      <h3 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Velocity
      </h3>
      <div className="mt-3 h-[280px] border border-rule bg-bg-raised p-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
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
              content={<VelocityTooltip />}
              cursor={{ stroke: "var(--color-rule-strong)", strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="opened"
              stroke="var(--color-info)"
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="merged"
              stroke="var(--color-accent)"
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex gap-4 font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="block w-2 h-2 bg-info" /> Opened
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="block w-2 h-2 bg-accent" /> Merged
        </span>
      </div>
    </section>
  );
}

function SizeChart({ distribution }: { distribution: SizeBucket[] }) {
  return (
    <section>
      <h3 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Size distribution
      </h3>
      <div className="mt-3 h-[280px] border border-rule bg-bg-raised p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={distribution}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-rule)"
            />
            <XAxis
              dataKey="bucket"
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
              content={<SizeTooltip />}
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
