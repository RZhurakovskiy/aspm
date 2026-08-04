// === АВТОМАТИЧЕСКИЙ СБОР API И ГЕНЕРАЦИЯ HTML-ДОКУМЕНТА (dev only) ===
if (process.env.APP_ENV === "development") {
	// Хранилище всех вызовов
	window.__apiRecords__ = window.__apiRecords__ || []

	const saveRecord = (type, data) => {
		window.__apiRecords__.push({
			id: Date.now() + Math.random(),
			type,
			timestamp: new Date().toISOString(),
			...data,
		})
	}

	const logRequest = req => {
		const record = {
			method: req.method?.toUpperCase() || "UNKNOWN",
			url: new URL(req.url, req.baseURL).href,
			payload: req.data,
			params: req.params,
			headers: req.headers,
		}
		saveRecord("request", record)

		// Опционально: оставить console.log
		console.groupCollapsed(`📡 [API CALL] ${record.method} ${record.url}`)
		console.log("Payload:", record.payload)
		console.log("Params:", record.params)
		console.groupEnd()

		return req
	}

	const logResponse = res => {
		const record = {
			method: res.config.method?.toUpperCase(),
			url: new URL(res.config.url, res.config.baseURL).href,
			status: res.status,
			data:
				res.data instanceof Blob
					? `[Blob: ${res.data.type}, ${res.data.size} bytes]`
					: res.data,
		}
		saveRecord("response", record)
		return res
	}

	const logError = err => {
		const req = err.config
		const record = {
			method: req?.method?.toUpperCase(),
			url: req ? new URL(req.url, req.baseURL).href : "unknown",
			error: err.message,
			response: err.response
				? {
						status: err.response.status,
						data: err.response.data,
				  }
				: null,
		}
		saveRecord("error", record)
		return Promise.reject(err)
	}

	// Подключаем перехватчики
	const clients = [httpServer, httpServerBlob]
	clients.forEach(client => {
		client.interceptors.request.use(logRequest)
		client.interceptors.response.use(logResponse, logError)
	})

	// === КНОПКА ЭКСПОРТА В HTML ===
	if (!window.__apiExportInstalled__) {
		window.__apiExportInstalled__ = true

		const exportButton = document.createElement("button")
		exportButton.innerText = "📄 Экспортировать API-документацию"
		exportButton.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 10000;
      padding: 10px 16px;
      background: #4CAF50;
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(0,0,0,0.2);
    `
		exportButton.onclick = () => {
			const records = window.__apiRecords__

			if (records.length === 0) {
				alert(
					"Нет записанных API-вызовов. Попробуйте сделать несколько действий в приложении."
				)
				return
			}

			// Группируем запросы и ответы по URL + методу
			const grouped = {}
			records.forEach(r => {
				if (r.type === "request") {
					const key = `${r.method} ${r.url}`
					if (!grouped[key])
						grouped[key] = { request: null, response: null, errors: [] }
					grouped[key].request = r
				} else if (r.type === "response") {
					const key = `${r.method} ${r.url}`
					if (!grouped[key])
						grouped[key] = { request: null, response: null, errors: [] }
					grouped[key].response = r
				} else if (r.type === "error") {
					const key = `${r.method} ${r.url}`
					if (!grouped[key])
						grouped[key] = { request: null, response: null, errors: [] }
					grouped[key].errors.push(r)
				}
			})

			// Генерация HTML
			let html = `
        <!DOCTYPE html>
        <html lang="ru">
        <head>
          <meta charset="UTF-8">
          <title>API Документация — Анализ Vue.js</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 2rem; background: #f9f9f9; }
            h1 { color: #333; }
            .endpoint { background: white; margin: 1.5rem 0; padding: 1.2rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .method-get { border-left: 4px solid #4CAF50; }
            .method-post { border-left: 4px solid #2196F3; }
            .method-put { border-left: 4px solid #FF9800; }
            .method-delete { border-left: 4px solid #F44336; }
            .url { font-weight: bold; word-break: break-all; margin: 0.3rem 0; }
            pre { background: #f1f1f1; padding: 0.8rem; border-radius: 4px; overflow-x: auto; }
            .section { margin-top: 0.8rem; }
            .error { background: #ffebee; padding: 0.5rem; margin-top: 0.5rem; border-radius: 4px; color: #c62828; }
          </style>
        </head>
        <body>
          <h1>🔍 API Документация (автоматически сгенерировано)</h1>
          <p>Всего записано вызовов: ${records.length}</p>
      `

			Object.entries(grouped).forEach(
				([key, { request, response, errors }]) => {
					const method = request?.method || response?.method || "UNKNOWN"
					const cls = `method-${method.toLowerCase()}`
					const payload = request?.payload
						? JSON.stringify(request.payload, null, 2)
						: "—"
					const resp = response?.data
						? typeof response.data === "string"
							? response.data
							: JSON.stringify(response.data, null, 2)
						: "—"

					html += `
          <div class="endpoint ${cls}">
            <div class="url">${method} ${
						request?.url || response?.url || key.split(" ").slice(1).join(" ")
					}</div>
            <div class="section">
              <strong>📤 Payload (запрос):</strong>
              <pre>${payload}</pre>
            </div>
            <div class="section">
              <strong>📥 Response (ответ):</strong>
              <pre>${resp}</pre>
            </div>
            ${
							errors?.length
								? `
            <div class="section">
              <strong>⚠️ Ошибки (${errors.length}):</strong>
              ${errors
								.map(
									e => `<div class="error">${e.error || "Network error"}</div>`
								)
								.join("")}
            </div>
            `
								: ""
						}
          </div>
        `
				}
			)

			html += `
        </body>
        </html>
      `

			// Скачивание файла
			const blob = new Blob([html], { type: "text/html;charset=utf-8" })
			const url = URL.createObjectURL(blob)
			const a = document.createElement("a")
			a.href = url
			a.download = "api-documentation.html"
			document.body.appendChild(a)
			a.click()
			document.body.removeChild(a)
			URL.revokeObjectURL(url)
		}

		document.addEventListener("DOMContentLoaded", () => {
			document.body.appendChild(exportButton)
		})
	}
}
