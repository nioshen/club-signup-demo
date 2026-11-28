// 前端用 fetch 呼叫報名 API（第 6 週 6-6）
// 第 11 週：先用瀏覽器內建的檢查（Constraint Validation API），再把後端 422 的錯誤放到對應欄位下面

function selectEvent(eventId, title) {
  document.getElementById("event-id").value = eventId;
  document.getElementById("form-title").textContent = "報名：" + title;
  document.getElementById("result").innerHTML = "";
}

// 在某個欄位下面顯示錯誤（Bootstrap：is-invalid＋invalid-feedback）
function showFieldError(form, field, text) {
  const input = form.querySelector(`[name="${field}"]`);
  const box = form.querySelector(`.invalid-feedback[data-for="${field}"]`);
  if (!input || !box) return false;
  input.classList.add("is-invalid");
  box.textContent = text;
  return true;
}

function clearErrors(form) {
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
}

const HINT = { student_id: "學號是 9 碼數字", name: "請填姓名（1～20 個字）" };

async function register(e) {
  e.preventDefault();                       // 不要讓表單整頁重新載入
  const form = e.target;
  const box = document.getElementById("result");
  clearErrors(form);
  box.innerHTML = "";

  const eventId = document.getElementById("event-id").value;
  if (!eventId) {
    box.innerHTML = '<div class="alert alert-warning">請先在上方點「我要報名」</div>';
    return;
  }

  // 1. 前端檢查：required、pattern、maxlength 都寫在 HTML 上，這裡只是問瀏覽器「合不合格」
  let ok = true;
  for (const input of form.querySelectorAll("input[name]")) {
    if (!input.checkValidity()) {
      showFieldError(form, input.name, HINT[input.name] || input.validationMessage);
      ok = false;
    }
  }
  if (!ok) return;                          // 前端擋下來，就不用浪費一次請求

  // 2. 送到後端：FormData 讀出表單欄位，再轉成 JSON
  const data = Object.fromEntries(new FormData(form));
  const res = await fetch(`/events/${eventId}/registrations`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ student_id: data.student_id, name: data.name }),
  });
  const body = await res.json();

  if (res.ok) {                             // 狀態碼是 2xx
    box.innerHTML = `<div class="alert alert-success">報名成功：${body.name}（報名編號 ${body.id}）</div>`;
    const count = document.getElementById("count-" + eventId);
    count.textContent = Number(count.textContent) + 1;
    form.reset();
  } else if (res.status === 422) {          // 3. 後端也擋下來：detail 是 list，loc 最後一個是欄位名稱
    body.detail.forEach((d) => {
      const field = d.loc.at(-1);
      if (!showFieldError(form, field, HINT[field] || d.msg)) {
        box.innerHTML += `<div class="alert alert-danger">${field}：${d.msg}</div>`;
      }
    });
  } else {                                  // 404、409：detail 是字串
    box.innerHTML = `<div class="alert alert-danger">${body.detail}（${res.status}）</div>`;
  }
}
