import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { num } from "../format";
import { useI18n } from "../i18n/useI18n";
import { useThemeColors } from "../theme/useTheme";

export default function ScheduleChart({ schedule }) {
  const { t } = useI18n();
  const colors = useThemeColors();
  const [view, setView] = useState("split");

  const tooltipFmt = (v) => num(v);
  const axisFmt = (v) => (v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : v);

  const axisProps = {
    stroke: colors.grid,
    tick: { fill: colors.muted, fontSize: 12 },
    tickLine: { stroke: colors.grid },
  };
  const margin = { top: 8, right: 12, left: 0, bottom: 0 };

  // 提示框和圖例用 CSS 變數，深色/淺色模式都看得清楚
  const tooltip = (
    <Tooltip
      formatter={tooltipFmt}
      labelFormatter={(l) => t("chart.period", { n: l })}
      contentStyle={{
        background: "var(--tooltip-bg)",
        border: "1px solid var(--border)",
        borderRadius: 10,
        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
      }}
      labelStyle={{ color: "var(--text)", fontWeight: 600, marginBottom: 4 }}
      itemStyle={{ color: "var(--text)" }}
      cursor={{ stroke: colors.muted, strokeDasharray: "4 4" }}
    />
  );
  const legend = (
    <Legend
      formatter={(value) => <span style={{ color: "var(--text)" }}>{value}</span>}
    />
  );

  return (
    <section className="card">
      <div className="chart-head">
        <h2>{t("chart.title")}</h2>
        <div className="tabs">
          <button
            type="button"
            className={view === "split" ? "active" : ""}
            onClick={() => setView("split")}
          >
            {t("chart.split")}
          </button>
          <button
            type="button"
            className={view === "balance" ? "active" : ""}
            onClick={() => setView("balance")}
          >
            {t("chart.balance")}
          </button>
        </div>
      </div>

      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          {view === "split" ? (
            <AreaChart data={schedule} margin={margin}>
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" />
              <XAxis dataKey="period" tickMargin={6} {...axisProps} />
              <YAxis tickFormatter={axisFmt} width={48} {...axisProps} />
              {tooltip}
              {legend}
              <Area
                type="monotone"
                dataKey="principal"
                name={t("chart.principal")}
                stackId="1"
                stroke={colors.primary}
                fill={colors.primary}
                fillOpacity={0.55}
              />
              <Area
                type="monotone"
                dataKey="interest"
                name={t("chart.interest")}
                stackId="1"
                stroke={colors.secondary}
                fill={colors.secondary}
                fillOpacity={0.7}
              />
            </AreaChart>
          ) : (
            <LineChart data={schedule} margin={margin}>
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" />
              <XAxis dataKey="period" tickMargin={6} {...axisProps} />
              <YAxis tickFormatter={axisFmt} width={48} {...axisProps} />
              {tooltip}
              {legend}
              <Line
                type="monotone"
                dataKey="balance"
                name={t("chart.balance")}
                stroke={colors.primary}
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
