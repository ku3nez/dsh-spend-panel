/**
 * Client half of the spend-panel bundle.
 *
 * A full central page, opened from the sidebar icon: the Host returns the
 * aggregates, this file only renders them. No raw session events reach the
 * browser, and every colour comes from the --dsw-alias-* theme tokens.
 */
window.__ModuleLoader__.load({
  id: 'dsh-spend-panel',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'spend-panel'
    const PANEL_ID = 'spend'
    const ENDPOINT = '/plugins/spend-panel/data'
    const SUPPORT_URL = 'https://t.tb.ru/pm_short/1bSmCsUjIA5'
    const REFRESH_MS = 60_000
    const RU = {
      panel: 'Расходы',
      title: 'Расходы',
      subtitle: 'Траты по журналам сессий: модели, проекты и операции. Суммы в USD.',
      updated: 'обновлено {time}',
      refresh: 'Обновить',
      refreshing: 'Обновляю…',
      loading: 'Считаю журналы сессий…',
      error: 'Не удалось получить данные.',
      retry: 'Повторить',
      stale: 'Показаны прошлые данные: обновить не удалось.',
      period: 'Период',
      days7: '7 дней',
      days30: '30 дней',
      days90: '90 дней',
      allTime: 'Всё время',
      project: 'Проект',
      allProjects: 'Все проекты',
      model: 'Модель',
      allModels: 'Все модели',
      overview: 'Обзор',
      models: 'Модели',
      projects: 'Проекты',
      operations: 'Операции',
      turns: 'Ходы',
      overhead: 'Накладные',
      usd: 'Сумма',
      tokens: 'Токены',
      requests: 'Запросы',
      cacheShare: 'Доля кэша',
      per100: 'USD за 100 запросов',
      sessions: 'Сессии',
      mainSessions: 'основных',
      subSessions: 'субагентских',
      subShare: 'доля субагентов',
      breakdown: 'Из чего складывается сумма',
      byType: 'По типу токенов',
      providers: 'По провайдерам',
      provider: 'Провайдер',
      noPrice: 'без цены',
      noPriceNote: 'Модели без таблицы цен показаны с прочерком и не входят в сумму.',
      noPriceModel: 'Нет таблицы цен: стоимость не суммируется.',
      share: 'Доля',
      modelTitle: 'Модели',
      modelHint: 'Нажмите на строку, чтобы раскрыть статистику модели.',
      modelCol: 'Провайдер / модель',
      requestsCol: 'Запросы',
      tokensCol: 'Токены',
      cacheCol: 'Кэш',
      usdCol: 'USD',
      shareCol: 'Доля',
      per100Col: 'USD/100',
      tokenIn: 'вход',
      tokenOut: 'выход',
      tokenCache: 'кэш-чтение',
      contextAvg: 'средний контекст',
      contextP90: 'p90 контекста',
      topProjects: 'Топ проектов',
      topSessions: 'Топ сессий',
      byDays: 'По дням',
      modelOps: 'Операции внутри модели',
      projectOps: 'Операции внутри проекта',
      projectModels: 'Модели внутри проекта',
      modelPeriod: 'Период модели',
      projectTitle: 'Проекты',
      projectHint: 'Нажмите на строку, чтобы раскрыть операции и модели проекта.',
      projectCol: 'Проект',
      sessionsCol: 'Сессии',
      operationsTitle: 'Операции',
      operationsHint: 'Операция определяется по доминирующему инструменту хода; правки, картинки и интернет забирают ход, если присутствуют.',
      byModels: 'По моделям',
      byProjects: 'По проектам',
      overall: 'Всего',
      noOperations: 'Нет данных по операциям за выбранный период.',
      turnsTitle: 'Самые дорогие ходы',
      turnsHint: 'Клик по карточке копирует ID сессии. Стоимость хода — сумма LLM-вызовов, инструменты отдельно не биллятся.',
      turnPrompt: 'Запрос',
      turnTools: 'Инструменты',
      copied: 'ID сессии скопирован',
      copyFailed: 'Не удалось скопировать — выделите ID вручную',
      noTurns: 'Нет ходов за выбранный период.',
      overheadTitle: 'Накладные и контекст',
      overheadHint: 'Оценка по символам: 4 символа ≈ 1 токен.',
      systemPrompt: 'Системный промпт',
      toolSchemas: 'Схемы инструментов',
      toolsCount: '{n} инструментов',
      context: 'Контекст на запрос',
      contextMedian: 'медиана',
      contextP90: 'p90',
      contextMax: 'максимум',
      contextAvg: 'средний',
      compactions: 'Сжатия контекста',
      images: 'Картинки',
      imagesRead: 'просмотр',
      imagesGenerate: 'генерация',
      imagesNote: 'Генерация картинок оплачивается провайдеру отдельно и в токены не входит; read_image входит.',
      caveats: 'Как считается',
      caveatHint: 'Это оценка по журналам сессий, а не бухгалтерия провайдера.',
      tokensUnpriced: 'без цены',
      allData: 'Все данные',
      supportTitle: 'Поддержать автора',
      supportText: 'Если страница «Расходы» оказалась полезной — можно закинуть на миску токенов.',
      supportNote: 'Это личная поддержка, не оплата DSH или провайдера: на отчёт и цифры она не влияет.',
      supportCta: 'Т-Банк ↗',
      unknown: '—',
      localeCode: "ru",
      tokensUnit: "ток.",
      per100Hint: "{usd} за 100 запросов",
      withPrice: "{tokens} с ценой",
      totalRequests: "всего {requests}",
      mainSub: "{main} основных · {sub} субагентов",
      perRequest: "на запрос",
      toolCallsChars: "{calls} вызовов · {chars} символов",
      kilobytes: "{n} КБ",
      caveatOperations: "Операция определяется по доминирующему инструменту хода; при смене модели стоимость хода делится между моделями по их вызовам. Это оценка, а не бухгалтерия провайдера.",
      caveatImages: "Генерация картинок оплачивается провайдеру отдельно и в токены не входит; просмотр изображений (read_image) входит.",
      caveatUnpriced: "Модели без таблицы цен показаны с прочерком и не суммируются в USD: {tokens} без цены.",
      caveatRates: "DeepSeek считается по пиковому и ночному тарифу, TokenHarbor — по каталогу, Google — по прайсу Gemini; сумма по тарифам не равна списанию с карты.",
      caveatNoCatalog: "Каталог цен TokenHarbor не загрузился; такие вызовы считаются без цены.",
      opCode: "правки кода",
      opTerminal: "терминал и проверки",
      opImages: "картинки",
      opWeb: "интернет",
      opAnswer: "ответ без инструментов",
      opSearch: "чтение и поиск",
      opOther: "прочие инструменты",
      providerDeepseek: "пик/ночь DeepSeek",
      providerTokenHarbor: "каталог TokenHarbor",
      providerTokenHarborFree: "каталог TokenHarbor (бесплатные)",
      providerGoogle: "прайс Gemini",
      providerOpenrouter: "OpenRouter",
      providerNoPrice: "нет таблицы цен",
      typeOutput: "Выход (текст и код)",
      typeCacheRead: "Кэш-чтение контекста",
      typeInput: "Новый вход",
      typeCacheWrite: "Кэш-запись",
    }

    const CSS = `
.sp-page{box-sizing:border-box;height:100%;overflow-y:auto;padding:28px 32px 64px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:14px;line-height:1.45;overflow-wrap:anywhere}
.sp-inner{max-width:1120px;margin:0 auto}
.sp-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px}
.sp-title{margin:0;font-size:26px;line-height:1.2;font-weight:600}
.sp-sub{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:13px}
.sp-headActions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.sp-updated{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sp-btn{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:8px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;min-height:34px}
.sp-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.sp-btn:disabled{opacity:.5;cursor:default}
.sp-btn:focus-visible,.sp-tab:focus-visible,.sp-seg button:focus-visible,.sp-row:focus-visible,.sp-turnCard:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sp-filters{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);margin-bottom:14px}
.sp-field{display:flex;flex-direction:column;gap:4px;min-width:170px}
.sp-field>label,.sp-field>.sp-fieldLabel{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-tertiary)}
.sp-select{box-sizing:border-box;width:100%;min-height:34px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;padding:5px 8px}
.sp-seg{display:inline-flex;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;overflow:hidden}
.sp-seg button{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;padding:7px 10px;cursor:pointer;min-height:34px}
.sp-seg button+button{border-left:1px solid var(--dsw-alias-border-l1)}
.sp-seg button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font-weight:500}
.sp-caveat{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);padding:8px 12px;margin-bottom:16px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.sp-caveat summary{cursor:pointer;color:var(--dsw-alias-label-secondary)}
.sp-caveat ul{margin:8px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px}
.sp-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--dsw-alias-border-l1);margin:0 0 20px}
.sp-tab{border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;padding:9px 12px;cursor:pointer;white-space:nowrap}
.sp-tab[aria-selected=true]{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary);font-weight:500}
.sp-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin-bottom:16px}
.sp-stats-4{grid-template-columns:repeat(4,minmax(0,1fr))}
.sp-stat{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:12px;min-width:0}
.sp-statLabel{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-tertiary)}
.sp-statValue{margin-top:5px;font-size:20px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums}
.sp-statHint{margin-top:3px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.sp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;align-items:start}
.sp-col{display:flex;flex-direction:column;gap:16px;min-width:0}
.sp-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px;min-width:0}
.sp-cardTitle{margin:0;font-size:15px;font-weight:600}
.sp-cardHint{margin:4px 0 14px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sp-sectionTitle{margin:0 0 4px;font-size:14px;font-weight:600}
.sp-sectionHint{margin:0 0 10px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sp-tableWrap{overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.sp-table{width:100%;border-collapse:collapse;font-size:13px}
.sp-table th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-tertiary);text-align:left;padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);font-weight:500;white-space:nowrap}
.sp-table td{padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:middle}
.sp-table tr:last-child td{border-bottom:0}
.sp-row{cursor:pointer}
.sp-row:hover td{background:var(--dsw-alias-interactive-bg-hover)}
.sp-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-sub{font-size:11px;color:var(--dsw-alias-label-tertiary);margin-top:2px}
.sp-modelName{font-weight:500}
.sp-chev{color:var(--dsw-alias-label-tertiary);font-size:12px;padding-left:2px}
.sp-detailRow>td{padding:0;background:var(--dsw-alias-bg-layer-2)}
.sp-detail{display:flex;flex-direction:column;gap:16px;padding:16px}
.sp-detailGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.sp-detailGrid-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.sp-mini{min-width:0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
.sp-miniLabel{font-size:10px;text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-tertiary)}
.sp-miniValue{margin-top:3px;font-size:13px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.sp-list{display:flex;flex-direction:column;gap:10px}
.sp-listRow{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:12px}
.sp-listName{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-listValue{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.sp-meter{height:4px;border-radius:999px;background:var(--dsw-alias-bg-layer-3);overflow:hidden;margin-top:3px}
.sp-meterFill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary)}
.sp-days{display:flex;align-items:flex-end;gap:3px;height:74px;padding-top:6px}
.sp-dayCol{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.sp-dayTrack{flex:0 0 52px;width:100%;display:flex;align-items:flex-end;justify-content:center}
.sp-dayFill{width:100%;max-width:24px;min-height:2px;border-radius:3px 3px 0 0;background:var(--dsw-alias-brand-primary);opacity:.85}
.sp-dayLabel{margin-top:4px;font-size:9px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.sp-stack{display:flex;height:10px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-bg-layer-3)}
.sp-stackSeg{display:block;height:100%}
.sp-tone-brand{background:var(--dsw-alias-brand-primary)}
.sp-tone-business{background:var(--dsw-alias-state-business-primary)}
.sp-tone-success{background:var(--dsw-alias-state-success-primary)}
.sp-tone-warn{background:var(--dsw-alias-state-warn-primary)}
.sp-legend{display:flex;flex-direction:column;gap:7px;margin-top:14px}
.sp-legendRow{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:8px;align-items:center;font-size:12px}
.sp-dot{width:8px;height:8px;border-radius:50%}
.sp-providerRow{padding:10px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.sp-providerRow:last-child{border-bottom:0}
.sp-providerTop{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:13px}
.sp-providerName{font-weight:500;min-width:0}
.sp-providerValue{white-space:nowrap;font-variant-numeric:tabular-nums}
.sp-opName{min-width:0}
.sp-opMoney{white-space:nowrap;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.sp-banner{border:1px solid var(--dsw-alias-state-warn-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-warn-primary);padding:10px 12px;margin-bottom:14px;font-size:13px}
.sp-loading{display:flex;align-items:center;justify-content:center;min-height:40vh;color:var(--dsw-alias-label-tertiary);font-size:13px;gap:10px}
.sp-spinner{width:14px;height:14px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:sp-spin .8s linear infinite}
@keyframes sp-spin{to{transform:rotate(360deg)}}
.sp-empty{padding:18px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px}
.sp-support{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:24px;padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.sp-supportText{min-width:0}
.sp-supportTitle{margin:0;font-size:14px;font-weight:600}
.sp-supportTextLine{margin:5px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary)}
.sp-supportNote{margin:5px 0 0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sp-supportCta{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;padding:1px 0;border:0;background:transparent;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;font-size:12px;font-weight:500;min-height:0;color:var(--dsw-alias-brand-primary)}
.sp-supportCta:hover{background:transparent;color:var(--dsw-alias-brand-primary);text-decoration-thickness:2px}
.sp-note{padding:9px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px}
.sp-chips{display:flex;flex-wrap:wrap;gap:6px}
.sp-chip{display:inline-flex;align-items:center;max-width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);padding:2px 8px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-turnList{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.sp-turnCard{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:12px 14px;cursor:pointer}
.sp-turnCard:hover{background:var(--dsw-alias-interactive-bg-hover)}
.sp-turnTop{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
.sp-turnWhen{font-size:12px;color:var(--dsw-alias-label-tertiary)}
.sp-turnUsd{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
.sp-turnMeta{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.sp-turnPrompt{font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:4px 0 8px}
.sp-turnFoot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.sp-contextBar{position:relative;height:8px;border-radius:999px;background:var(--dsw-alias-bg-layer-3);overflow:hidden;margin:16px 0 6px}
.sp-contextFill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary)}
.sp-contextMark{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--dsw-alias-label-primary)}
.sp-contextMarks{display:flex;justify-content:space-between;gap:12px;font-size:10px;color:var(--dsw-alias-label-tertiary)}
.sp-caveats{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.sp-caveats li{padding-left:16px;position:relative}
.sp-caveats li::before{content:'';position:absolute;left:2px;top:7px;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary)}
.sp-copied{color:var(--dsw-alias-state-success-primary)}
.sp-copyFailed{color:var(--dsw-alias-state-error-primary)}
@media (max-width:980px){.sp-stats{grid-template-columns:repeat(3,minmax(0,1fr))}.sp-stats-4{grid-template-columns:repeat(2,minmax(0,1fr))}.sp-detailGrid,.sp-detailGrid-3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:720px){
.sp-page{padding:18px 12px 48px}
.sp-head{flex-direction:column}
.sp-title{font-size:22px}
.sp-headActions{width:100%;justify-content:space-between}
.sp-filters{flex-direction:column;align-items:stretch}
.sp-field{min-width:0}
.sp-stats,.sp-stats-4{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sp-statValue{font-size:17px}
.sp-grid2,.sp-two{grid-template-columns:1fr}
.sp-support{flex-direction:column;align-items:stretch}
.sp-supportCta{width:auto;align-self:flex-start}
.sp-detailGrid{grid-template-columns:repeat(2,minmax(0,1fr))}
.sp-tableWrap{border:0;background:transparent;overflow:visible}
.sp-table,.sp-table tbody{display:block}
.sp-table thead{display:none}
.sp-table tr.sp-row{display:block;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);margin-bottom:8px;padding:4px 10px}
.sp-table tr.sp-row td{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:5px 0;border:0;text-align:right}
.sp-table tr.sp-row td::before{content:attr(data-label);text-align:left;flex:0 0 auto;color:var(--dsw-alias-label-tertiary);font-size:10px;text-transform:uppercase;letter-spacing:.03em}
.sp-table tr.sp-detailRow{display:block;margin:-8px 0 12px}
.sp-table tr.sp-detailRow>td{display:block;padding:0;border:1px solid var(--dsw-alias-border-l1);border-top:0;border-radius:0 0 12px 12px;background:var(--dsw-alias-bg-layer-2)}
.sp-table tr.sp-detailRow>td::before{display:none}
.sp-detail{padding:12px}
.sp-chev{display:none}
.sp-days{height:58px}
.sp-dayTrack{flex-basis:40px}
.sp-tabs{flex-wrap:wrap;overflow:visible;gap:2px}
.sp-tab{flex:1 0 30%;padding:8px 6px;text-align:center;min-height:40px}
.sp-btn,.sp-seg button,.sp-select{min-height:40px}
.sp-legendRow{grid-template-columns:10px minmax(0,1fr)}
.sp-legendRow>:last-child{grid-column:2;grid-row:2;justify-self:start;margin-top:2px}
}
`

    const PERIODS = [
      [7, 'days7'],
      [30, 'days30'],
      [90, 'days90'],
      [0, 'allTime'],
    ]

    const EN = {
      "panel": "Spend",
      "title": "Spend",
      "subtitle": "Session-log spending across models, projects and operations. Amounts in USD.",
      "updated": "updated {time}",
      "refresh": "Refresh",
      "refreshing": "Refreshing…",
      "loading": "Reading session logs…",
      "error": "Could not load the data.",
      "retry": "Retry",
      "stale": "Showing the previous report: refresh failed.",
      "period": "Period",
      "days7": "7 days",
      "days30": "30 days",
      "days90": "90 days",
      "allTime": "All time",
      "project": "Project",
      "allProjects": "All projects",
      "model": "Model",
      "allModels": "All models",
      "overview": "Overview",
      "models": "Models",
      "projects": "Projects",
      "operations": "Operations",
      "turns": "Turns",
      "overhead": "Overhead",
      "usd": "Amount",
      "tokens": "Tokens",
      "requests": "Requests",
      "cacheShare": "Cache share",
      "per100": "USD per 100 requests",
      "sessions": "Sessions",
      "mainSessions": "main",
      "subSessions": "subagent",
      "subShare": "subagent share",
      "breakdown": "What the amount consists of",
      "byType": "By token type",
      "providers": "By provider",
      "provider": "Provider",
      "noPrice": "no price",
      "noPriceNote": "Models without a price table are shown with a dash and excluded from the total.",
      "noPriceModel": "No price table: cost is not included.",
      "share": "Share",
      "modelTitle": "Models",
      "modelHint": "Click a row to expand model stats.",
      "modelCol": "Provider / model",
      "requestsCol": "Requests",
      "tokensCol": "Tokens",
      "cacheCol": "Cache",
      "usdCol": "USD",
      "shareCol": "Share",
      "per100Col": "USD/100",
      "tokenIn": "input",
      "tokenOut": "output",
      "tokenCache": "cache read",
      "contextAvg": "average",
      "contextP90": "p90",
      "topProjects": "Top projects",
      "topSessions": "Top sessions",
      "byDays": "By day",
      "modelOps": "Operations in this model",
      "projectOps": "Operations in this project",
      "projectModels": "Models in this project",
      "modelPeriod": "Model period",
      "projectTitle": "Projects",
      "projectHint": "Click a row to expand project operations and models.",
      "projectCol": "Project",
      "sessionsCol": "Sessions",
      "operationsTitle": "Operations",
      "operationsHint": "An operation is the turn's dominant tool; edits, images and web take over the turn when present.",
      "byModels": "By model",
      "byProjects": "By project",
      "overall": "Total",
      "noOperations": "No operations for this period.",
      "turnsTitle": "Most expensive turns",
      "turnsHint": "Click a card to copy the session ID. A turn's cost is the sum of LLM calls; tools are not billed separately.",
      "turnPrompt": "Prompt",
      "turnTools": "Tools",
      "copied": "Session ID copied",
      "copyFailed": "Could not copy — select the ID manually",
      "noTurns": "No turns for this period.",
      "overheadTitle": "Overhead and context",
      "overheadHint": "Estimated by characters: 4 characters ≈ 1 token.",
      "systemPrompt": "System prompt",
      "toolSchemas": "Tool schemas",
      "toolsCount": "{n} tools",
      "context": "Context per request",
      "contextMedian": "median",
      "contextMax": "max",
      "compactions": "Context compactions",
      "images": "Images",
      "imagesRead": "read",
      "imagesGenerate": "generate",
      "imagesNote": "Image generation is billed by the provider separately and is not included in tokens; read_image is included.",
      "caveats": "How it is calculated",
      "caveatHint": "This is an estimate from session logs, not provider billing.",
      "tokensUnpriced": "unpriced",
      "allData": "All data",
      "supportTitle": "Support the author",
      "supportText": "If Spend is useful, you can leave a tip for the token bowl.",
      "supportNote": "This is a personal tip, not payment for DSH or a provider; it does not affect the report or numbers.",
      "supportCta": "T-Bank ↗",
      "unknown": "—",
      "localeCode": "en",
      "tokensUnit": "tokens",
      "per100Hint": "{usd} per 100 requests",
      "withPrice": "{tokens} priced",
      "totalRequests": "total {requests}",
      "mainSub": "{main} main · {sub} subagents",
      "perRequest": "per request",
      "toolCallsChars": "{calls} calls · {chars} chars",
      "kilobytes": "{n} KB",
      "caveatOperations": "An operation is the turn's dominant tool; when the model changes, the turn cost is split across models by calls. This is an estimate, not provider billing.",
      "caveatImages": "Image generation is billed by the provider separately and does not enter tokens; read_image does.",
      "caveatUnpriced": "Models without a price table are shown as — and excluded from USD: {tokens} unpriced.",
      "caveatRates": "DeepSeek uses peak/night rates, TokenHarbor the catalog, Google Gemini pricing; the tariff total is not a card charge.",
      "caveatNoCatalog": "The TokenHarbor price catalog did not load; those calls are counted as unpriced.",
      "opCode": "code edits",
      "opTerminal": "terminal and checks",
      "opImages": "images",
      "opWeb": "web",
      "opAnswer": "answer without tools",
      "opSearch": "reading and search",
      "opOther": "other tools",
      "providerDeepseek": "DeepSeek peak/night",
      "providerTokenHarbor": "TokenHarbor catalog",
      "providerTokenHarborFree": "TokenHarbor catalog (free)",
      "providerGoogle": "Gemini price list",
      "providerOpenrouter": "OpenRouter",
      "providerNoPrice": "no price table",
      "typeOutput": "Output (text and code)",
      "typeCacheRead": "Cache read",
      "typeInput": "New input",
      "typeCacheWrite": "Cache write"
    }
    const ZH = {
      "panel": "支出",
      "title": "支出",
      "subtitle": "按会话、模型、项目和操作统计的花费。金额以美元计。",
      "updated": "更新于 {time}",
      "refresh": "刷新",
      "refreshing": "刷新中…",
      "loading": "正在读取会话日志…",
      "error": "无法获取数据。",
      "retry": "重试",
      "stale": "正在显示上次的数据：刷新失败。",
      "period": "时间范围",
      "days7": "7 天",
      "days30": "30 天",
      "days90": "90 天",
      "allTime": "全部时间",
      "project": "项目",
      "allProjects": "所有项目",
      "model": "模型",
      "allModels": "所有模型",
      "overview": "概览",
      "models": "模型",
      "projects": "项目",
      "operations": "操作",
      "turns": "轮次",
      "overhead": "开销",
      "usd": "金额",
      "tokens": "Token 数",
      "requests": "请求数",
      "cacheShare": "缓存占比",
      "per100": "每 100 次请求的 USD",
      "sessions": "会话",
      "mainSessions": "主会话",
      "subSessions": "子代理",
      "subShare": "子代理占比",
      "breakdown": "金额构成",
      "byType": "按 token 类型",
      "providers": "按提供商",
      "provider": "提供商",
      "noPrice": "无价格",
      "noPriceNote": "没有价格表的模型以破折号显示，不计入总额。",
      "noPriceModel": "无价格表：费用未计入。",
      "share": "占比",
      "modelTitle": "模型",
      "modelHint": "点击行可展开模型统计。",
      "modelCol": "提供商 / 模型",
      "requestsCol": "请求数",
      "tokensCol": "Token 数",
      "cacheCol": "缓存",
      "usdCol": "USD",
      "shareCol": "占比",
      "per100Col": "USD/100",
      "tokenIn": "输入",
      "tokenOut": "输出",
      "tokenCache": "缓存读取",
      "contextAvg": "平均",
      "contextP90": "p90",
      "topProjects": "项目排行",
      "topSessions": "会话排行",
      "byDays": "按天",
      "modelOps": "模型内操作",
      "projectOps": "项目内操作",
      "projectModels": "项目内模型",
      "modelPeriod": "模型时间范围",
      "projectTitle": "项目",
      "projectHint": "点击行可展开项目操作和模型。",
      "projectCol": "项目",
      "sessionsCol": "会话",
      "operationsTitle": "操作",
      "operationsHint": "操作按该轮的主要工具归类；出现编辑、图片或联网时优先归入对应操作。",
      "byModels": "按模型",
      "byProjects": "按项目",
      "overall": "总计",
      "noOperations": "所选时间范围内没有操作数据。",
      "turnsTitle": "最贵的轮次",
      "turnsHint": "点击卡片复制会话 ID。一轮费用是 LLM 调用的总和，工具不单独计费。",
      "turnPrompt": "提示词",
      "turnTools": "工具",
      "copied": "已复制会话 ID",
      "copyFailed": "复制失败 — 请手动选择 ID",
      "noTurns": "所选时间范围内没有轮次。",
      "overheadTitle": "开销与上下文",
      "overheadHint": "按字符估算：4 个字符 ≈ 1 个 token。",
      "systemPrompt": "系统提示词",
      "toolSchemas": "工具 schema",
      "toolsCount": "{n} 个工具",
      "context": "每次请求的上下文",
      "contextMedian": "中位数",
      "contextMax": "最大值",
      "compactions": "上下文压缩",
      "images": "图片",
      "imagesRead": "读取",
      "imagesGenerate": "生成",
      "imagesNote": "图片生成由提供商单独计费，不计入 token；read_image 计入。",
      "caveats": "计算说明",
      "caveatHint": "这是根据会话日志估算的结果，不是提供商账单。",
      "tokensUnpriced": "无价格",
      "allData": "全部数据",
      "supportTitle": "支持作者",
      "supportText": "如果「支出」对你有帮助，可以给 token 碗添点粮。",
      "supportNote": "这是个人支持，不是支付 DSH 或提供商费用，不影响报告和数据。",
      "supportCta": "T-Bank ↗",
      "unknown": "—",
      "localeCode": "zh",
      "tokensUnit": "个 token",
      "per100Hint": "{usd} / 100 次请求",
      "withPrice": "{tokens} 有价格",
      "totalRequests": "共 {requests}",
      "mainSub": "主会话 {main} · 子代理 {sub}",
      "perRequest": "每次请求",
      "toolCallsChars": "{calls} 次调用 · {chars} 个字符",
      "kilobytes": "{n} KB",
      "caveatOperations": "操作按该轮主要工具归类；切换模型时，该轮费用按调用次数分摊到各模型。这是估算，不是提供商账单。",
      "caveatImages": "图片生成由提供商单独计费，不计入 token；read_image 计入。",
      "caveatUnpriced": "没有价格表的模型以破折号显示，不计入 USD：{tokens} 无价格。",
      "caveatRates": "DeepSeek 使用峰谷价格，TokenHarbor 使用目录价，Google 使用 Gemini 价格；按价格表加总不等于银行卡实际扣款。",
      "caveatNoCatalog": "TokenHarbor 价格目录未加载；相关调用按无价格处理。",
      "opCode": "代码编辑",
      "opTerminal": "终端与检查",
      "opImages": "图片",
      "opWeb": "联网",
      "opAnswer": "无工具回答",
      "opSearch": "读取与搜索",
      "opOther": "其他工具",
      "providerDeepseek": "DeepSeek 峰谷",
      "providerTokenHarbor": "TokenHarbor 目录",
      "providerTokenHarborFree": "TokenHarbor 目录（免费）",
      "providerGoogle": "Gemini 价格",
      "providerOpenrouter": "OpenRouter",
      "providerNoPrice": "无价格表",
      "typeOutput": "输出（文本与代码）",
      "typeCacheRead": "缓存读取",
      "typeInput": "新增输入",
      "typeCacheWrite": "缓存写入"
    }
    const DICTS = { ru: RU, en: EN, zh: ZH }

    const TABS = [
      ['overview', 'overview'],
      ['models', 'models'],
      ['projects', 'projects'],
      ['operations', 'operations'],
      ['turns', 'turns'],
      ['overhead', 'overhead'],
    ]

    const fill = (text, params) =>
      params === undefined ? text : text.replace(/\{(\w+)\}/g, (_, key) => (params[key] === undefined ? `{${key}}` : String(params[key])))
    const makeT = (props) => {
      const probe = typeof props.t === 'function' ? props.t('localeCode') : ''
      const documentLanguage = typeof document !== 'undefined' ? document.documentElement.lang : ''
      const browserLanguage = typeof navigator !== 'undefined' ? navigator.language : ''
      activeLocale = normalizeLocale(probe) || normalizeLocale(documentLanguage) || normalizeLocale(browserLanguage) || 'en'
      const dictionary = DICTS[activeLocale] || RU
      return (key, params) => {
        const value = typeof props.t === 'function' ? props.t(key, params) : key
        const text = value === undefined || value === key ? (dictionary[key] ?? RU[key] ?? EN[key] ?? key) : value
        return fill(text, params)
      }
    }

    let activeLocale = 'ru'
    const normalizeLocale = (value) => {
      const tag = String(value || '').toLowerCase()
      if (tag.startsWith('zh')) return 'zh'
      if (tag.startsWith('en')) return 'en'
      if (tag.startsWith('ru')) return 'ru'
      return ''
    }
    const localeTag = () => (activeLocale === 'en' ? 'en-US' : activeLocale === 'zh' ? 'zh-CN' : 'ru-RU')
    const formatters = new Map()
    const decimal = (digits) => {
      const key = `${activeLocale}:${digits}`
      let formatter = formatters.get(key)
      if (!formatter) {
        formatter = new Intl.NumberFormat(localeTag(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
        formatters.set(key, formatter)
      }
      return formatter
    }
    const num = (value) => (value === null || value === undefined || Number.isNaN(value) ? '—' : decimal(0).format(Math.round(value)))
    const money = (value, digits = 2) => {
      if (value === null || value === undefined || Number.isNaN(value)) return '—'
      return `${decimal(digits).format(value)} USD`
    }
    const money4 = (value) => money(value, 4)
    const plural = (count, forms) => {
      const n = Math.abs(Math.round(count || 0))
      const tail = n % 100
      const last = n % 10
      if (tail > 10 && tail < 20) return forms[2]
      if (last > 1 && last < 5) return forms[1]
      if (last === 1) return forms[0]
      return forms[2]
    }
    const UNITS = {
      ru: {
        request: ['запрос', 'запроса', 'запросов'],
        turn: ['ход', 'хода', 'ходов'],
        session: ['сессия', 'сессии', 'сессий'],
        tool: ['инструмент', 'инструмента', 'инструментов'],
        call: ['вызов', 'вызова', 'вызовов'],
        char: ['символ', 'символа', 'символов'],
        day: ['день', 'дня', 'дней'],
      },
      en: {
        request: ['request', 'requests'],
        turn: ['turn', 'turns'],
        session: ['session', 'sessions'],
        tool: ['tool', 'tools'],
        call: ['call', 'calls'],
        char: ['character', 'characters'],
        day: ['day', 'days'],
      },
      zh: {
        request: ['次请求', '次请求'],
        turn: ['轮', '轮'],
        session: ['个会话', '个会话'],
        tool: ['个工具', '个工具'],
        call: ['次调用', '次调用'],
        char: ['个字符', '个字符'],
        day: ['天', '天'],
      },
    }
    const unit = (count, kind) => {
      const forms = (UNITS[activeLocale] || UNITS.ru)[kind]
      const n = Math.abs(Math.round(count || 0))
      if (activeLocale === 'zh') return forms[0]
      if (activeLocale === 'en') return n === 1 ? forms[0] : forms[1] || forms[0]
      return plural(count, forms)
    }
    const requestsText = (count) => `${num(count)} ${unit(count, 'request')}`
    const turnsText = (count) => `${num(count)} ${unit(count, 'turn')}`
    const sessionsText = (count) => `${num(count)} ${unit(count, 'session')}`
    const toolsText = (count) => `${num(count)} ${unit(count, 'tool')}`
    const callsText = (count) => `${num(count)} ${unit(count, 'call')}`
    const charsText = (count) => `${num(count)} ${unit(count, 'char')}`
    const daysText = (count) => `${num(count)} ${unit(count, 'day')}`
    const tokensText = (count) => `${num(count)} ${(DICTS[activeLocale] || RU).tokensUnit}`
    const compactTokens = (count) => `${compact(count)} ${(DICTS[activeLocale] || RU).tokensUnit}`
    const pct = (value) => {
      if (value === null || value === undefined || Number.isNaN(value)) return '—'
      const key = `pct:${activeLocale}`
      let formatter = formatters.get(key)
      if (!formatter) {
        formatter = new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 1 })
        formatters.set(key, formatter)
      }
      return `${formatter.format(value)}${activeLocale === 'ru' ? ' %' : '%'}`
    }
    const compact = (value) => {
      if (value === null || value === undefined || Number.isNaN(value)) return '—'
      if (activeLocale === 'zh') {
        if (value >= 1e8) return `${decimal(2).format(value / 1e8)} 亿`
        if (value >= 1e4) return `${decimal(1).format(value / 1e4)} 万`
        return num(value)
      }
      if (activeLocale === 'en') {
        if (value >= 1e9) return `${decimal(2).format(value / 1e9)}B`
        if (value >= 1e6) return `${decimal(1).format(value / 1e6)}M`
        if (value >= 1e3) return `${decimal(1).format(value / 1e3)}K`
        return num(value)
      }
      if (value >= 1e9) return `${decimal(2).format(value / 1e9)} млрд`
      if (value >= 1e6) return `${decimal(1).format(value / 1e6)} млн`
      if (value >= 1e3) return `${decimal(1).format(value / 1e3)} тыс.`
      return num(value)
    }
    const dayShort = (iso) => {
      if (!iso) return '—'
      const date = new Date(iso)
      return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(localeTag(), { day: '2-digit', month: '2-digit' })
    }
    const dateTime = (iso) => {
      if (!iso) return '—'
      const date = new Date(iso)
      return Number.isNaN(date.getTime())
        ? '—'
        : date.toLocaleString(localeTag(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    }
    const clock = (value) => {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString(localeTag(), { hour: '2-digit', minute: '2-digit' })
    }
    const periodText = (from, to) => (from && to ? `${dayShort(from)} — ${dayShort(to)}` : '—')
    const splitKey = (key) => {
      const at = key.indexOf('/')
      return at === -1 ? { provider: key, model: key } : { provider: key.slice(0, at), model: key.slice(at + 1) }
    }

    const OPERATION_KEYS = {
      'правки кода': 'opCode',
      'терминал и проверки': 'opTerminal',
      'картинки': 'opImages',
      'интернет': 'opWeb',
      'ответ без инструментов': 'opAnswer',
      'чтение и поиск': 'opSearch',
      'прочие инструменты': 'opOther',
    }
    const PROVIDER_KEYS = {
      'deepseek-account': 'providerDeepseek',
      tokenharbor: 'providerTokenHarbor',
      'tokenharbor-free': 'providerTokenHarborFree',
      google: 'providerGoogle',
      openrouter: 'providerOpenrouter',
    }
    const TYPE_KEYS = {
      output: 'typeOutput',
      cacheRead: 'typeCacheRead',
      input: 'typeInput',
      cacheWrite: 'typeCacheWrite',
    }
    const translatedLabel = (t, key, fallback) => {
      if (!key) return fallback
      const value = t(key)
      return !value || value === key || value === undefined ? fallback : value
    }
    const operationLabel = (name, t) => translatedLabel(t, OPERATION_KEYS[name] || '', name)
    const providerLabel = (provider, t) => translatedLabel(t, PROVIDER_KEYS[provider.id] || '', provider.label || provider.id)
    const typeLabel = (type, t) => translatedLabel(t, TYPE_KEYS[type.key] || '', type.label || type.key)
    const caveatsFor = (pricing, t) => {
      if (activeLocale === 'ru') return pricing.caveats
      const list = [t('caveatOperations'), t('caveatImages')]
      if (pricing.unpricedTokens > 0) list.push(t('caveatUnpriced', { tokens: compactTokens(pricing.unpricedTokens) }))
      if (!pricing.catalogLoaded) list.push(t('caveatNoCatalog'))
      list.push(t('caveatRates'))
      return list
    }

    function Money({ value, digits = 2 }) {
      return h('span', { className: 'sp-money' }, money(value, digits))
    }

    function Bar({ value, tone = 'brand' }) {
      return h(
        'div',
        { className: 'sp-meter' },
        h('span', { className: `sp-meterFill sp-tone-${tone}`, style: { width: `${Math.max(0, Math.min(100, Number(value) || 0))}%` } }),
      )
    }

    function Stat({ label, value, hint }) {
      return h(
        'div',
        { className: 'sp-stat' },
        h('div', { className: 'sp-statLabel' }, label),
        h('div', { className: 'sp-statValue' }, value),
        hint ? h('div', { className: 'sp-statHint' }, hint) : null,
      )
    }

    function DayBars({ days, t }) {
      if (!days || days.length === 0) return h('div', { className: 'sp-empty' }, t('unknown'))
      const max = Math.max(...days.map((d) => d.usd || 0), 1e-9)
      const stride = Math.max(1, Math.ceil(days.length / 10))
      return h(
        'div',
        { className: 'sp-days', role: 'img', 'aria-label': t('byDays') },
        days.map((d, index) =>
          h(
            'div',
            { key: d.day, className: 'sp-dayCol', title: `${d.day} · ${requestsText(d.requests)} · ${money4(d.usd)}` },
            h('div', { className: 'sp-dayTrack' }, h('div', { className: 'sp-dayFill', style: { height: `${Math.max(2, ((d.usd || 0) / max) * 100)}%` } })),
            index % stride === 0 || index === days.length - 1 ? h('span', { className: 'sp-dayLabel' }, dayShort(d.day)) : null,
          ),
        ),
      )
    }

    function Mini({ label, value }) {
      return h('div', { className: 'sp-mini' }, h('div', { className: 'sp-miniLabel' }, label), h('div', { className: 'sp-miniValue' }, value))
    }

    function OperationList({ operations, t }) {
      if (!operations || operations.length === 0) return h('div', { className: 'sp-empty' }, t('noOperations'))
      return h(
        'div',
        { className: 'sp-list' },
        operations.map((op) =>
          h(
            'div',
            { key: op.name },
            h(
              'div',
              { className: 'sp-listRow' },
              h('span', { className: 'sp-opName' }, operationLabel(op.name, t)),
              h('span', { className: 'sp-opMoney' }, op.share === null ? money4(op.usd) : `${money4(op.usd)} · ${pct(op.share)}`),
            ),
            h(Bar, { value: op.share ?? 0 }),
            h('div', { className: 'sp-sub' }, `${turnsText(op.turns)} · ${requestsText(op.requests)}`),
          ),
        ),
      )
    }

    function NameRows({ rows, t, showUsd = true }) {
      if (!rows || rows.length === 0) return h('div', { className: 'sp-empty' }, t('unknown'))
      const max = Math.max(...rows.map((row) => row.usd || 0), 1e-9)
      return h(
        'div',
        { className: 'sp-list' },
        rows.map((row) =>
          h(
            'div',
            { key: row.name ?? row.short ?? row.id },
            h(
              'div',
              { className: 'sp-listRow' },
              h('span', { className: 'sp-listName', title: row.name ?? row.short ?? row.id }, row.name ?? row.short ?? row.id),
              h('span', { className: 'sp-listValue' }, showUsd && (row.usd || 0) > 0 ? `${money4(row.usd)} · ${num(row.requests)}` : requestsText(row.requests)),
            ),
            h(Bar, { value: ((row.usd || 0) / max) * 100 }),
          ),
        ),
      )
    }

    function TypeBreakdown({ data, t }) {
      const types = data.tokensByType
      const tones = ['brand', 'success', 'business', 'warn']
      const visible = types.filter((type) => type.tokens > 0 || type.usd > 0)
      return h(
        'div',
        { className: 'sp-card' },
        h('h2', { className: 'sp-cardTitle' }, t('byType')),
        h('p', { className: 'sp-cardHint' }, t('breakdown')),
        h(
          'div',
          { className: 'sp-stack', role: 'img', 'aria-label': t('byType') },
          visible.map((type, index) =>
            h('span', {
              key: type.key,
              className: `sp-stackSeg sp-tone-${tones[index % tones.length]}`,
              style: { width: `${Math.max(0, type.share || 0)}%` },
              title: `${typeLabel(type, t)} · ${money4(type.usd)} · ${pct(type.share)}`,
            }),
          ),
        ),
        h(
          'div',
          { className: 'sp-legend' },
          visible.map((type, index) =>
            h(
              'div',
              { key: type.key, className: 'sp-legendRow' },
              h('span', { className: `sp-dot sp-tone-${tones[index % tones.length]}` }),
              h('span', null, typeLabel(type, t)),
              h('span', { className: 'sp-listValue' }, `${money4(type.usd)} · ${pct(type.share)} · ${compactTokens(type.tokens)}`),
            ),
          ),
        ),
      )
    }

    function Providers({ data, t }) {
      const max = Math.max(...data.providers.map((provider) => provider.share || 0), 1)
      return h(
        'div',
        { className: 'sp-card' },
        h('h2', { className: 'sp-cardTitle' }, t('providers')),
        h('p', { className: 'sp-cardHint' }, t('caveatHint')),
        data.providers.map((provider) =>
          h(
            'div',
            { key: provider.id, className: 'sp-providerRow' },
            h(
              'div',
              { className: 'sp-providerTop' },
              h('span', { className: 'sp-providerName' }, providerLabel(provider, t), h('div', { className: 'sp-sub' }, provider.id)),
              h('span', { className: 'sp-providerValue' }, provider.hasPrice ? money(provider.usd) : `— · ${compactTokens(provider.tokens)}`),
            ),
            h(Bar, { value: ((provider.share || 0) / max) * 100 }),
            h(
              'div',
              { className: 'sp-sub' },
              `${requestsText(provider.requests)} · ${compactTokens(provider.tokens)} · ${provider.hasPrice ? pct(provider.share) : t('noPrice')}`,
            ),
          ),
        ),
      )
    }

    function SessionsCard({ data, t }) {
      return h(
        'div',
        { className: 'sp-card' },
        h('h2', { className: 'sp-cardTitle' }, t('sessions')),
        h(
          'div',
          { className: 'sp-detailGrid', style: { marginTop: '12px' } },
          h(Mini, { label: t('sessions'), value: num(data.overhead.sessions.total) }),
          h(Mini, { label: t('mainSessions'), value: `${num(data.overhead.sessions.main)} · ${money(data.overhead.sessions.mainUsd)}` }),
          h(Mini, { label: t('subSessions'), value: `${num(data.overhead.sessions.sub)} · ${money(data.overhead.sessions.subUsd)}` }),
          h(Mini, { label: t('subShare'), value: pct(data.overhead.sessions.subShare) }),
          h(Mini, { label: t('compactions'), value: num(data.overhead.compactions) }),
          h(Mini, { label: t('images'), value: `${t('imagesRead')}: ${num(data.overhead.images.read)} · ${t('imagesGenerate')}: ${num(data.overhead.images.generate)}` }),
          h(Mini, { label: t('systemPrompt'), value: tokensText(data.overhead.systemPromptTokens) }),
          h(Mini, { label: t('toolSchemas'), value: `${tokensText(data.overhead.toolSchemasTokens)} · ${toolsText(data.overhead.toolCount)}` }),
        ),
        h('p', { className: 'sp-sectionHint', style: { marginTop: '12px', marginBottom: 0 } }, t('noPriceNote')),
      )
    }

    function Overview({ data, t }) {
      const totals = data.totals
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'sp-stats' },
          h(Stat, { label: t('period'), value: periodText(data.period.from, data.period.to), hint: daysText(data.period.days) }),
          h(Stat, { label: t('usd'), value: money(totals.usd), hint: t('per100Hint', { usd: money(totals.usdPer100) }) }),
          h(Stat, { label: t('tokens'), value: compact(totals.tokens), hint: tokensText(totals.tokens) }),
          h(Stat, { label: t('requests'), value: num(totals.requests), hint: sessionsText(totals.sessions) }),
          h(Stat, { label: t('cacheShare'), value: pct(totals.cacheShare), hint: t('withPrice', { tokens: compactTokens(totals.tokens - totals.unpricedTokens) }) }),
          h(Stat, { label: t('per100'), value: money(totals.usdPer100), hint: t('totalRequests', { requests: requestsText(totals.requests) }) }),
        ),
        h(
          'div',
          { className: 'sp-grid2' },
          h('div', { className: 'sp-col' }, h(TypeBreakdown, { data, t }), h(SessionsCard, { data, t })),
          h(Providers, { data, t }),
        ),
      )
    }

    function ModelDetail({ model, t }) {
      const { provider, model: name } = splitKey(model.key)
      return h(
        'div',
        { className: 'sp-detail' },
        model.hasPrice ? null : h('div', { className: 'sp-note' }, t('noPriceModel')),
        h(
          'div',
          { className: 'sp-detailGrid' },
          h(Mini, { label: t('tokenIn'), value: tokensText(model.tokensByType.input) }),
          h(Mini, { label: t('tokenOut'), value: tokensText(model.tokensByType.output) }),
          h(Mini, { label: t('tokenCache'), value: tokensText(model.tokensByType.cacheRead) }),
          h(Mini, { label: t('cacheCol'), value: pct(model.cacheShare) }),
          h(Mini, { label: t('sessionsCol'), value: num(model.sessions) }),
          h(Mini, { label: t('projects'), value: num(model.projects) }),
          h(Mini, { label: t('contextAvg'), value: tokensText(model.context.avg) }),
          h(Mini, { label: t('contextP90'), value: tokensText(model.context.p90) }),
          h(Mini, { label: t('modelPeriod'), value: periodText(model.firstDay, model.lastDay) }),
          h(Mini, { label: t('usdCol'), value: model.hasPrice ? money(model.usd) : '—' }),
          h(Mini, { label: t('per100Col'), value: model.hasPrice ? money(model.usdPer100) : '—' }),
          h(Mini, { label: t('shareCol'), value: model.hasPrice ? pct(model.share) : '—' }),
        ),
        h(
          'div',
          { className: 'sp-two' },
          h(
            'div',
            null,
            h('h3', { className: 'sp-sectionTitle' }, t('topProjects')),
            h(NameRows, { rows: model.topProjects, t }),
          ),
          h(
            'div',
            null,
            h('h3', { className: 'sp-sectionTitle' }, t('topSessions')),
            h(NameRows, { rows: model.topSessions, t }),
          ),
        ),
        h('div', null, h('h3', { className: 'sp-sectionTitle' }, t('byDays')), h(DayBars, { days: model.days, t })),
        h('div', null, h('h3', { className: 'sp-sectionTitle' }, t('modelOps')), h(OperationList, { operations: model.operations, t })),
        h('div', { className: 'sp-sub' }, `${provider} / ${name}`),
      )
    }

    function ModelTable({ data, t, open, setOpen }) {
      const toggle = (key) => setOpen(open === key ? null : key)
      return h(
        'div',
        null,
        h('h2', { className: 'sp-sectionTitle' }, t('modelTitle')),
        h('p', { className: 'sp-sectionHint' }, t('modelHint')),
        h(
          'div',
          { className: 'sp-tableWrap' },
          h(
            'table',
            { className: 'sp-table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', null, t('modelCol')),
                h('th', { className: 'sp-num' }, t('requestsCol')),
                h('th', { className: 'sp-num' }, t('tokensCol')),
                h('th', { className: 'sp-num' }, t('cacheCol')),
                h('th', { className: 'sp-num' }, t('usdCol')),
                h('th', { className: 'sp-num' }, t('shareCol')),
                h('th', { className: 'sp-num' }, t('per100Col')),
              ),
            ),
            h(
              'tbody',
              null,
              data.models.map((model) =>
                h(
                  React.Fragment,
                  { key: model.key },
                  h(
                    'tr',
                    {
                      className: 'sp-row',
                      tabIndex: 0,
                      role: 'button',
                      'aria-expanded': open === model.key,
                      onClick: () => toggle(model.key),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          toggle(model.key)
                        }
                      },
                    },
                    h(
                      'td',
                      { 'data-label': t('modelCol') },
                      h('div', { className: 'sp-modelName' }, splitKey(model.key).model),
                      h('div', { className: 'sp-sub' }, `${splitKey(model.key).provider}${model.hasPrice ? '' : ` · ${t('noPrice')}`}`),
                    ),
                    h('td', { className: 'sp-num', 'data-label': t('requestsCol') }, num(model.requests)),
                    h('td', { className: 'sp-num', 'data-label': t('tokensCol'), title: num(model.tokens) }, compact(model.tokens)),
                    h('td', { className: 'sp-num', 'data-label': t('cacheCol') }, pct(model.cacheShare)),
                    h('td', { className: 'sp-num', 'data-label': t('usdCol') }, model.hasPrice ? money(model.usd) : '—'),
                    h('td', { className: 'sp-num', 'data-label': t('shareCol') }, model.hasPrice ? pct(model.share) : '—'),
                    h('td', { className: 'sp-num', 'data-label': t('per100Col') }, model.hasPrice ? money(model.usdPer100) : '—'),
                  ),
                  open === model.key
                    ? h('tr', { className: 'sp-detailRow' }, h('td', { colSpan: 7 }, h(ModelDetail, { model, t })))
                    : null,
                ),
              ),
            ),
          ),
        ),
      )
    }

    function ProjectDetail({ project, t }) {
      return h(
        'div',
        { className: 'sp-detail' },
        h(
          'div',
          { className: 'sp-detailGrid sp-detailGrid-3' },
          h(Mini, { label: t('sessionsCol'), value: num(project.sessions) }),
          h(Mini, { label: t('requestsCol'), value: num(project.requests) }),
          h(Mini, { label: t('tokensCol'), value: `${compact(project.tokens)} · ${num(project.tokens)}` }),
          h(Mini, { label: t('usdCol'), value: money(project.usd) }),
          h(Mini, { label: t('shareCol'), value: pct(project.share) }),
          h(Mini, { label: t('per100Col'), value: money(project.usdPer100) }),
        ),
        h(
          'div',
          { className: 'sp-two' },
          h(
            'div',
            null,
            h('h3', { className: 'sp-sectionTitle' }, t('projectModels')),
            h(
              'div',
              { className: 'sp-list' },
              project.models.map((model) =>
                h(
                  'div',
                  { key: model.key },
                  h(
                    'div',
                    { className: 'sp-listRow' },
                    h('span', { className: 'sp-listName', title: model.key }, splitKey(model.key).model),
                    h('span', { className: 'sp-listValue' }, `${money4(model.usd)} · ${num(model.requests)}`),
                  ),
                  h(Bar, { value: project.usd > 0 ? (model.usd / project.usd) * 100 : 0 }),
                ),
              ),
            ),
          ),
          h(
            'div',
            null,
            h('h3', { className: 'sp-sectionTitle' }, t('topSessions')),
            h(NameRows, { rows: project.topSessions, t }),
          ),
        ),
        h('div', null, h('h3', { className: 'sp-sectionTitle' }, t('byDays')), h(DayBars, { days: project.days, t })),
        h('div', null, h('h3', { className: 'sp-sectionTitle' }, t('projectOps')), h(OperationList, { operations: project.operations, t })),
      )
    }

    function ProjectTable({ data, t, open, setOpen }) {
      const toggle = (key) => setOpen(open === key ? null : key)
      return h(
        'div',
        null,
        h('h2', { className: 'sp-sectionTitle' }, t('projectTitle')),
        h('p', { className: 'sp-sectionHint' }, t('projectHint')),
        h(
          'div',
          { className: 'sp-tableWrap' },
          h(
            'table',
            { className: 'sp-table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', null, t('projectCol')),
                h('th', { className: 'sp-num' }, t('sessionsCol')),
                h('th', { className: 'sp-num' }, t('requestsCol')),
                h('th', { className: 'sp-num' }, t('tokensCol')),
                h('th', { className: 'sp-num' }, t('usdCol')),
                h('th', { className: 'sp-num' }, t('shareCol')),
                h('th', { className: 'sp-num' }, t('per100Col')),
              ),
            ),
            h(
              'tbody',
              null,
              data.projects.map((project) =>
                h(
                  React.Fragment,
                  { key: project.name },
                  h(
                    'tr',
                    {
                      className: 'sp-row',
                      tabIndex: 0,
                      role: 'button',
                      'aria-expanded': open === project.name,
                      onClick: () => toggle(project.name),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          toggle(project.name)
                        }
                      },
                    },
                    h('td', { 'data-label': t('projectCol') }, project.name),
                    h('td', { className: 'sp-num', 'data-label': t('sessionsCol') }, num(project.sessions)),
                    h('td', { className: 'sp-num', 'data-label': t('requestsCol') }, num(project.requests)),
                    h('td', { className: 'sp-num', 'data-label': t('tokensCol'), title: num(project.tokens) }, compact(project.tokens)),
                    h('td', { className: 'sp-num', 'data-label': t('usdCol') }, money(project.usd)),
                    h('td', { className: 'sp-num', 'data-label': t('shareCol') }, pct(project.share)),
                    h('td', { className: 'sp-num', 'data-label': t('per100Col') }, money(project.usdPer100)),
                  ),
                  open === project.name
                    ? h('tr', { className: 'sp-detailRow' }, h('td', { colSpan: 7 }, h(ProjectDetail, { project, t })))
                    : null,
                ),
              ),
            ),
          ),
        ),
      )
    }

    function Operations({ data, t }) {
      const [by, setBy] = React.useState('models')
      const groups =
        by === 'models'
          ? data.operations.byModel.map((group) => ({ key: group.key, usd: group.usd, operations: group.operations, model: splitKey(group.key) }))
          : data.operations.byProject.map((group) => ({ key: group.name, usd: group.usd, operations: group.operations }))
      return h(
        'div',
        null,
        h('h2', { className: 'sp-sectionTitle' }, t('operationsTitle')),
        h('p', { className: 'sp-sectionHint' }, t('operationsHint')),
        h(
          'div',
          { className: 'sp-seg', style: { marginBottom: '16px' }, role: 'group', 'aria-label': t('operationsTitle') },
          h('button', { type: 'button', 'aria-pressed': by === 'models', onClick: () => setBy('models') }, t('byModels')),
          h('button', { type: 'button', 'aria-pressed': by === 'projects', onClick: () => setBy('projects') }, t('byProjects')),
        ),
        h(
          'div',
          { className: 'sp-card', style: { marginBottom: '16px' } },
          h('h3', { className: 'sp-sectionTitle' }, t('overall')),
          h('p', { className: 'sp-sectionHint' }, `${money(data.totals.usd)} · ${requestsText(data.totals.requests)}`),
          h(OperationList, { operations: data.operations.overall, t }),
        ),
        groups
          .filter((group) => group.operations.length > 0)
          .map((group) =>
            h(
              'div',
              { key: group.key, className: 'sp-card', style: { marginBottom: '12px' } },
              h(
                'div',
                { className: 'sp-listRow', style: { marginBottom: '10px' } },
                h('span', { className: 'sp-modelName' }, group.model ? group.model.model : group.key, group.model ? h('span', { className: 'sp-sub' }, ` ${group.model.provider}`) : null),
                h('span', { className: 'sp-listValue' }, money(group.usd)),
              ),
              h(OperationList, { operations: group.operations, t }),
            ),
          ),
        groups.filter((group) => group.operations.length > 0).length === 0 ? h('div', { className: 'sp-empty' }, t('noOperations')) : null,
      )
    }

    function Turns({ data, t }) {
      const [status, setStatus] = React.useState(null)
      const timer = React.useRef(null)
      React.useEffect(() => () => clearTimeout(timer.current), [])
      const copy = async (id) => {
        const fallback = () => {
          const surface = document.querySelector('.sp-page')
          if (!surface) return false
          const area = document.createElement('textarea')
          const previous = document.activeElement
          area.value = id
          area.readOnly = true
          area.style.position = 'fixed'
          area.style.opacity = '0'
          area.style.pointerEvents = 'none'
          area.style.left = '0'
          area.style.top = '0'
          surface.appendChild(area)
          area.select()
          area.setSelectionRange(0, id.length)
          let copied = false
          try {
            copied = document.execCommand('copy')
          } catch {
            copied = false
          }
          area.remove()
          if (previous && typeof previous.focus === 'function') previous.focus()
          return copied
        }
        let copied = false
        try {
          await navigator.clipboard.writeText(id)
          copied = true
        } catch {
          copied = fallback()
        }
        setStatus(copied ? 'copied' : 'failed')
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setStatus(null), 2500)
      }
      return h(
        'div',
        null,
        h('h2', { className: 'sp-sectionTitle' }, t('turnsTitle')),
        h('p', { className: 'sp-sectionHint' }, t('turnsHint')),
        status ? h('div', { className: status === 'copied' ? 'sp-copied' : 'sp-copyFailed', role: 'status', 'aria-live': 'polite', style: { marginBottom: '10px', fontSize: '12px' } }, t(status)) : null,
        data.turns.length === 0
          ? h('div', { className: 'sp-empty' }, t('noTurns'))
          : h(
              'ul',
              { className: 'sp-turnList' },
              data.turns.map((turn) =>
                h(
                  'li',
                  {
                    key: `${turn.session}-${turn.when}`,
                    className: 'sp-turnCard',
                    tabIndex: 0,
                    role: 'button',
                    title: `${t('turnPrompt')}: ${turn.user || '—'}`,
                    onClick: () => copy(turn.session),
                    onKeyDown: (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        copy(turn.session)
                      }
                    },
                  },
                  h('div', { className: 'sp-turnTop' }, h('span', { className: 'sp-turnWhen' }, dateTime(turn.when)), h('span', { className: 'sp-turnUsd' }, money4(turn.usd))),
                  h(
                    'div',
                    { className: 'sp-turnMeta' },
                    h('span', { className: 'sp-chip' }, turn.project),
                    h('span', { className: 'sp-chip' }, turn.operation),
                    h('span', { className: 'sp-chip', title: turn.session }, turn.sessionShort),
                  ),
                  h('div', { className: 'sp-turnPrompt' }, turn.user || '—'),
                  h(
                    'div',
                    { className: 'sp-chips' },
                    turn.tools.map((tool) =>
                      h('span', { key: tool.name, className: 'sp-chip', title: t('toolCallsChars', { calls: callsText(tool.calls), chars: charsText(tool.chars) }) }, `${tool.name} · ${tool.calls}× · ${t('kilobytes', { n: num(Math.round(tool.chars / 1024)) })}`),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'sp-turnFoot' },
                    h('span', null, `${tokensText(turn.tokens)} · ${requestsText(turn.requests)}`),
                    h('span', null, turn.models.map((model) => splitKey(model.key).model).join(' · ')),
                  ),
                ),
              ),
            ),
      )
    }

    function Overhead({ data, t }) {
      const overhead = data.overhead
      const max = Math.max(overhead.context.max, 1)
      return h(
        'div',
        null,
        h('h2', { className: 'sp-sectionTitle' }, t('overheadTitle')),
        h('p', { className: 'sp-sectionHint' }, t('overheadHint')),
        h(
          'div',
          { className: 'sp-stats sp-stats-4' },
          h(Stat, { label: t('systemPrompt'), value: tokensText(overhead.systemPromptTokens), hint: t('perRequest') }),
          h(Stat, { label: t('toolSchemas'), value: tokensText(overhead.toolSchemasTokens), hint: toolsText(overhead.toolCount) }),
          h(Stat, { label: t('context'), value: compactTokens(overhead.context.median), hint: `${t('contextP90')}: ${compactTokens(overhead.context.p90)}` }),
          h(Stat, { label: t('compactions'), value: num(overhead.compactions), hint: sessionsText(overhead.sessions.total) }),
        ),
        h(
          'div',
          { className: 'sp-card', style: { marginBottom: '16px' } },
          h('h3', { className: 'sp-sectionTitle' }, t('context')),
          h(
            'div',
            { className: 'sp-contextBar', role: 'img', 'aria-label': `${t('context')}: ${t('contextMedian')} ${num(overhead.context.median)}, ${t('contextP90')} ${num(overhead.context.p90)}, ${t('contextMax')} ${num(overhead.context.max)}` },
            h('span', { className: 'sp-contextFill', style: { width: `${(overhead.context.median / max) * 100}%` } }),
            h('span', { className: 'sp-contextMark', style: { left: `${(overhead.context.p90 / max) * 100}%` } }),
          ),
          h(
            'div',
            { className: 'sp-contextMarks' },
            h('span', null, `${t('contextMedian')}: ${num(overhead.context.median)}`),
            h('span', null, `${t('contextP90')}: ${num(overhead.context.p90)}`),
            h('span', null, `${t('contextMax')}: ${num(overhead.context.max)}`),
          ),
          h('p', { className: 'sp-sectionHint', style: { marginTop: '10px', marginBottom: 0 } }, `${t('contextAvg')}: ${tokensText(overhead.context.avg)}`),
        ),
        h(
          'div',
          { className: 'sp-grid2' },
          h(
            'div',
            { className: 'sp-card' },
            h('h3', { className: 'sp-sectionTitle' }, t('images')),
            h(
              'div',
              { className: 'sp-detailGrid', style: { marginTop: '10px' } },
              h(Mini, { label: t('imagesRead'), value: num(overhead.images.read) }),
              h(Mini, { label: t('imagesGenerate'), value: num(overhead.images.generate) }),
            ),
            h('p', { className: 'sp-sectionHint', style: { marginTop: '10px', marginBottom: 0 } }, t('imagesNote')),
          ),
          h(
            'div',
            { className: 'sp-card' },
            h('h3', { className: 'sp-sectionTitle' }, t('sessions')),
            h(
              'div',
              { className: 'sp-detailGrid', style: { marginTop: '10px' } },
              h(Mini, { label: t('sessions'), value: num(overhead.sessions.total) }),
              h(Mini, { label: t('mainSessions'), value: num(overhead.sessions.main) }),
              h(Mini, { label: t('subSessions'), value: num(overhead.sessions.sub) }),
              h(Mini, { label: t('subShare'), value: pct(overhead.sessions.subShare) }),
            ),
            h('p', { className: 'sp-sectionHint', style: { marginTop: '10px', marginBottom: 0 } }, t('mainSub', { main: money(overhead.sessions.mainUsd), sub: money(overhead.sessions.subUsd) })),
          ),
        ),
        h(
          'div',
          { className: 'sp-card', style: { marginTop: '16px' } },
          h('h3', { className: 'sp-sectionTitle' }, t('caveats')),
          h('p', { className: 'sp-sectionHint' }, t('caveatHint')),
          h('ul', { className: 'sp-caveats' }, caveatsFor(data.pricing, t).map((caveat) => h('li', { key: caveat }, caveat))),
        ),
      )
    }

    function Support({ t }) {
      return h(
        'section',
        { className: 'sp-support', 'aria-label': t('supportTitle') },
        h(
          'div',
          { className: 'sp-supportText' },
          h('h2', { className: 'sp-supportTitle' }, t('supportTitle')),
          h('p', { className: 'sp-supportTextLine' }, t('supportText')),
          h('p', { className: 'sp-supportNote' }, t('supportNote')),
        ),
        h('a', { className: 'sp-btn sp-supportCta', href: SUPPORT_URL, target: '_blank', rel: 'noopener noreferrer' }, t('supportCta')),
      )
    }

    function SpendPage(props) {
      const t = makeT(props)
      const [filters, setFilters] = React.useState({ days: 7, project: '', model: '' })
      const [data, setData] = React.useState(null)
      const [facets, setFacets] = React.useState({ projects: [], models: [] })
      const [busy, setBusy] = React.useState(true)
      const [error, setError] = React.useState(false)
      const [tab, setTab] = React.useState('overview')
      const [openModel, setOpenModel] = React.useState(null)
      const [openProject, setOpenProject] = React.useState(null)
      const filtersRef = React.useRef(filters)
      const abortRef = React.useRef(null)
      filtersRef.current = filters

      const load = React.useCallback(async (refresh) => {
        if (abortRef.current) abortRef.current.abort()
        const controller = new AbortController()
        abortRef.current = controller
        setBusy(true)
        const current = filtersRef.current
        const params = new URLSearchParams({ days: String(current.days) })
        if (current.project) params.set('project', current.project)
        if (current.model) params.set('model', current.model)
        if (refresh) params.set('refresh', '1')
        try {
          const response = await fetch(`${ENDPOINT}?${params.toString()}`, {
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { accept: 'application/json' },
            signal: controller.signal,
          })
          if (!response.ok) throw new Error('request failed')
          const next = await response.json()
          if (abortRef.current !== controller) return
          setData(next)
          setError(false)
          if (!current.project && !current.model) {
            setFacets({ projects: next.projects.map((project) => project.name), models: next.models.map((model) => model.key) })
          }
        } catch (cause) {
          if (cause && cause.name === 'AbortError') return
          if (abortRef.current === controller) setError(true)
        } finally {
          if (abortRef.current === controller) setBusy(false)
        }
      }, [])

      React.useEffect(() => {
        load(false)
      }, [filters, load])

      React.useEffect(() => {
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') load(false)
        }, REFRESH_MS)
        return () => clearInterval(timer)
      }, [load])

      const projectOptions = facets.projects
      const modelOptions = facets.models
      const updated = data ? clock(data.meta ? data.meta.servedAt : data.generatedAt) : '—'

      return h(
        React.Fragment,
        null,
        h('style', null, CSS),
        h(
          'div',
          { className: 'sp-page' },
          h(
            'div',
            { className: 'sp-inner' },
            h(
              'div',
              { className: 'sp-head' },
              h('div', null, h('h1', { className: 'sp-title' }, t('title')), h('p', { className: 'sp-sub' }, t('subtitle'))),
              h(
                'div',
                { className: 'sp-headActions' },
                h('span', { className: 'sp-updated' }, t('updated', { time: updated })),
                h(
                  'button',
                  { type: 'button', className: 'sp-btn', disabled: busy, onClick: () => load(true) },
                  busy ? t('refreshing') : t('refresh'),
                ),
              ),
            ),
            h(
              'div',
              { className: 'sp-filters' },
              h(
                'div',
                { className: 'sp-field' },
                h('span', { className: 'sp-fieldLabel' }, t('period')),
                h(
                  'div',
                  { className: 'sp-seg', role: 'group', 'aria-label': t('period') },
                  PERIODS.map(([days, key]) =>
                    h(
                      'button',
                      {
                        key: days,
                        type: 'button',
                        'aria-pressed': filters.days === days,
                        onClick: () => setFilters((value) => ({ ...value, days })),
                      },
                      t(key),
                    ),
                  ),
                ),
              ),
              h(
                'div',
                { className: 'sp-field' },
                h('label', { htmlFor: 'sp-project' }, t('project')),
                h(
                  'select',
                  {
                    id: 'sp-project',
                    className: 'sp-select',
                    value: filters.project,
                    onChange: (event) => setFilters((value) => ({ ...value, project: event.target.value })),
                  },
                  h('option', { value: '' }, t('allProjects')),
                  projectOptions.map((project) => h('option', { key: project, value: project }, project)),
                ),
              ),
              h(
                'div',
                { className: 'sp-field' },
                h('label', { htmlFor: 'sp-model' }, t('model')),
                h(
                  'select',
                  {
                    id: 'sp-model',
                    className: 'sp-select',
                    value: filters.model,
                    onChange: (event) => setFilters((value) => ({ ...value, model: event.target.value })),
                  },
                  h('option', { value: '' }, t('allModels')),
                  modelOptions.map((key) => h('option', { key, value: key }, `${splitKey(key).model} · ${splitKey(key).provider}`)),
                ),
              ),
            ),
            data
              ? h(
                  'details',
                  { className: 'sp-caveat' },
                  h('summary', null, t('caveatHint')),
                  h('ul', null, caveatsFor(data.pricing, t).map((caveat) => h('li', { key: caveat }, caveat))),
                )
              : null,
            error && data ? h('div', { className: 'sp-banner' }, t('stale'), ' ', h('button', { type: 'button', className: 'sp-btn', onClick: () => load(true) }, t('refresh'))) : null,
            !data && error
              ? h(
                  'div',
                  { className: 'sp-card' },
                  h('p', { className: 'sp-sectionTitle' }, t('error')),
                  h('button', { type: 'button', className: 'sp-btn', onClick: () => load(true) }, t('retry')),
                )
              : null,
            !data && !error
              ? h('div', { className: 'sp-loading', role: 'status' }, h('span', { className: 'sp-spinner' }), t('loading'))
              : null,
            data
              ? h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'sp-tabs', role: 'tablist', 'aria-label': t('title') },
                    TABS.map(([id, key]) =>
                      h('button', { key: id, type: 'button', role: 'tab', className: 'sp-tab', 'aria-selected': tab === id, onClick: () => setTab(id) }, t(key)),
                    ),
                  ),
                  tab === 'overview' ? h(Overview, { data, t }) : null,
                  tab === 'models' ? h(ModelTable, { data, t, open: openModel, setOpen: setOpenModel }) : null,
                  tab === 'projects' ? h(ProjectTable, { data, t, open: openProject, setOpen: setOpenProject }) : null,
                  tab === 'operations' ? h(Operations, { data, t }) : null,
                  tab === 'turns' ? h(Turns, { data, t }) : null,
                  tab === 'overhead' ? h(Overhead, { data, t }) : null,
                )
              : null,
            h(Support, { t }),
          ),
        ),
      )
    }

    function SpendIcon({ size }) {
      const edge = size || 20
      return h(
        'svg',
        { width: edge, height: edge, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3.5 18.5h17' }),
        h('path', { d: 'M5 18.5v-4.2M9.7 18.5v-7.6M14.4 18.5v-3.1M19.1 18.5V7.2' }),
        h('path', { d: 'M4 9.2c2.2-2.4 4.3-3.6 6.3-3.6 2.2 0 3.5 1.3 5.1 1.3 1.4 0 2.7-.8 3.8-2.4' }),
        h('circle', { cx: 19.1, cy: 5.6, r: 1.4 }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { ru: RU, en: EN, zh: ZH }), 'spend-panel: dictionary')
        const label = () => {
          const value = ctx.locale.bind(NS)('panel')
          if (value !== 'panel') return value
          const language = typeof document !== 'undefined' ? document.documentElement.lang : ''
          return (DICTS[normalizeLocale(language)] || EN).panel
        }
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, SpendPage))
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 20, locale: NS, label }, SpendIcon),
        )
      },
    }
  },
})
