const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8081";

/**
 * 呼叫後端計算還款表。
 * 失敗時丟出的 Error 帶有：
 *   code        錯誤代碼（NETWORK / SERVER / VALIDATION / DOWN_PAYMENT_TOO_HIGH ...），
 *               由前端依目前語言翻譯，所以切換語言後錯誤訊息會跟著變
 *   status      HTTP 狀態碼
 *   fieldCodes  各欄位的驗證錯誤代碼，例如 { carPrice: "Positive" }
 */
export async function fetchSchedule(payload) {
  let res;
  try {
    res = await fetch(`${API_URL}/api/loans/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw apiError("NETWORK");
  }

  if (!res.ok) {
    let body = null;
    try {
      body = await res.json();
    } catch {
      // 回應不是 JSON
    }
    throw apiError(body?.code ?? "SERVER", {
      status: res.status,
      message: body?.error, // 舊版後端沒有 code 時，當作備用顯示
      fieldCodes: body?.fieldCodes,
    });
  }
  return res.json();
}

function apiError(code, extra = {}) {
  const err = new Error(extra.message ?? code);
  err.code = code;
  err.status = extra.status;
  err.fieldCodes = extra.fieldCodes ?? {};
  return err;
}
