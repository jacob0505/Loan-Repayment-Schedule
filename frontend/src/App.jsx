import { useState } from "react";
import { fetchSchedule } from "./api";
import { useRipple } from "./hooks/useRipple";
import { useI18n } from "./i18n/useI18n";
import Appearance from "./components/Appearance";
import LanguageSwitch from "./components/LanguageSwitch";
import LoanForm from "./components/LoanForm";
import ScheduleChart from "./components/ScheduleChart";
import ScheduleTable from "./components/ScheduleTable";
import Snowfall from "./components/Snowfall";
import Summary from "./components/Summary";

export default function App() {
  const { t } = useI18n();
  useRipple(); // 全站按鈕的點擊波紋

  const [result, setResult] = useState(null);
  // 這次計算用的輸入（含首次還款日），還款明細的 PDF 標題和日期欄會用到
  const [meta, setMeta] = useState(null);
  const [runId, setRunId] = useState(0); // 每次算完 +1，讓結果區重新播放進場動畫
  const [loading, setLoading] = useState(false);
  // 存錯誤代碼而不是文字，這樣切換語言時錯誤訊息會一起切換
  const [error, setError] = useState(null);

  const handleSubmit = async (payload, extras = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSchedule(payload);
      setResult(data);
      setMeta({
        ...payload,
        annualInterestRate: extras.rawRate ?? payload.annualInterestRate, // 顯示用原始利率（Flat 時是 5，不是換算值）
        startDate: extras.startDate ?? "",
        interestType: extras.interestType ?? "reducing",
      });
      setRunId((n) => n + 1);
    } catch (err) {
      setResult(null);
      setError({
        code: err.code,
        status: err.status,
        message: err.message,
        fieldCodes: err.fieldCodes ?? {},
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Snowfall />
      <main className="app">
        <header className="app-header">
          <div>
            <h1>{t("app.title")}</h1>
            <p>{t("app.subtitle")}</p>
          </div>
          <div className="toolbar">
            <LanguageSwitch />
            <Appearance />
          </div>
        </header>

        <div className="layout">
          <aside>
            <LoanForm
              onSubmit={handleSubmit}
              loading={loading}
              fieldErrors={error?.fieldCodes}
            />
            {error && (
              <div className="card alert pop">
                {t(`err.${error.code}`, { status: error.status }, error.message)}
              </div>
            )}
          </aside>

          <div className="results">
            {result ? (
              <div className="stack" key={runId}>
                <Summary data={result} months={result.schedule.length} />
                <ScheduleChart schedule={result.schedule} />
                <ScheduleTable data={result} meta={meta} />
              </div>
            ) : (
              !error && <div className="card empty">{t("empty.hint")}</div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}