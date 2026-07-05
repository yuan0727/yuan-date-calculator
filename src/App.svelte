<script lang="ts">
  import {
    addDays,
    buildPlainTextReport,
    calculateCountdown,
    calculateDateDifference,
    calculateDateTimeDifference,
    formatChineseDate,
    toIsoDate
  } from './lib/core/tool';

  const today = toIsoDate(new Date());
  const defaultEnd = addDays(today, 30);
  const defaultTime = '09:00';

  let startDate = today;
  let endDate = defaultEnd;
  let includeStart = false;
  let includeEnd = true;
  let eventName = '项目截止';
  let targetDate = defaultEnd;
  let startTime = defaultTime;
  let endTime = '18:00';
  let holidaysText = '';
  let copyState = '复制结果';

  $: diff = calculateDateDifference({
    startDate,
    endDate,
    includeStart,
    includeEnd,
    holidaysText
  });

  $: countdown = calculateCountdown({
    today,
    targetDate,
    eventName,
    includeStart,
    includeEnd,
    holidaysText
  });

  $: timeDiff = calculateDateTimeDifference({
    startDate,
    startTime,
    endDate,
    endTime
  });

  $: plainReport = buildPlainTextReport(diff, countdown, timeDiff);

  function setQuickRange(days: number) {
    startDate = today;
    endDate = addDays(today, days);
    targetDate = endDate;
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(plainReport);
      copyState = '已复制';
      window.setTimeout(() => (copyState = '复制结果'), 1400);
    } catch {
      copyState = '复制失败';
      window.setTimeout(() => (copyState = '复制结果'), 1400);
    }
  }

  function downloadReport() {
    const blob = new Blob([plainReport], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `日期计算结果-${today}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<main class="app-shell">
  <section class="workspace" aria-label="日期天数计算器">
    <header class="topbar">
      <div class="title-block">
        <p class="eyebrow">Yuan Tools</p>
        <h1>日期天数计算器</h1>
        <p class="lead">
          日期计算器、天数计算器、时间差计算器，快速计算两个日期之间多少天、倒计时、工作日和节假日排除。
        </p>
      </div>
      <div class="actions" aria-label="结果操作">
        <button type="button" on:click={copyReport}>{copyState}</button>
        <button class="primary" type="button" on:click={downloadReport}>下载结果</button>
      </div>
    </header>

    <div class="quickbar" aria-label="快速场景">
      <button type="button" on:click={() => setQuickRange(7)}>7 天</button>
      <button type="button" on:click={() => setQuickRange(30)}>30 天</button>
      <button type="button" on:click={() => setQuickRange(90)}>90 天</button>
      <button type="button" on:click={() => setQuickRange(180)}>半年</button>
      <button type="button" on:click={() => setQuickRange(365)}>一年</button>
    </div>

    <div class="tool-layout">
      <section class="panel input-panel" aria-label="输入区域">
        <div class="field-grid two">
          <label>
            <span>开始日期</span>
            <input type="date" bind:value={startDate} />
          </label>
          <label>
            <span>结束日期</span>
            <input type="date" bind:value={endDate} />
          </label>
        </div>

        <div class="toggle-row" aria-label="日期包含规则">
          <label class="check">
            <input type="checkbox" bind:checked={includeStart} />
            <span>包含开始日</span>
          </label>
          <label class="check">
            <input type="checkbox" bind:checked={includeEnd} />
            <span>包含结束日</span>
          </label>
        </div>

        <div class="field-grid two">
          <label>
            <span>倒计时名称</span>
            <input type="text" bind:value={eventName} placeholder="考试、合同到期、纪念日" />
          </label>
          <label>
            <span>目标日期</span>
            <input type="date" bind:value={targetDate} />
          </label>
        </div>

        <div class="field-grid two">
          <label>
            <span>开始时间</span>
            <input type="time" bind:value={startTime} />
          </label>
          <label>
            <span>结束时间</span>
            <input type="time" bind:value={endTime} />
          </label>
        </div>

        <label>
          <span>排除节假日</span>
          <textarea
            bind:value={holidaysText}
            rows="5"
            placeholder="每行一个日期，例如：&#10;2026-10-01&#10;2026-10-02"></textarea>
        </label>
      </section>

      <section class="results" aria-label="计算结果">
        {#if diff.valid}
          <div class="metric-grid">
            <article class="metric primary-metric">
              <span>自然日</span>
              <strong>{diff.naturalDays}</strong>
              <small>按当前包含规则</small>
            </article>
            <article class="metric">
              <span>原始相隔</span>
              <strong>{diff.rawDays}</strong>
              <small>两个日期之间</small>
            </article>
            <article class="metric">
              <span>工作日</span>
              <strong>{diff.workdays}</strong>
              <small>已排除周末和节假日</small>
            </article>
            <article class="metric">
              <span>周末</span>
              <strong>{diff.weekendDays}</strong>
              <small>周六、周日</small>
            </article>
          </div>

          <div class="panel result-panel">
            <div class="section-head">
              <div>
                <p class="eyebrow">Date Difference</p>
                <h2>两个日期相差天数</h2>
              </div>
              <span class="status-pill">{diff.weeks} 周 + {diff.remainingDaysAfterWeeks} 天</span>
            </div>
            <p class="summary">{diff.summary}</p>
            <dl class="detail-list">
              <div>
                <dt>实际计入范围</dt>
                <dd>
                  {diff.includedStartDate ? formatChineseDate(diff.includedStartDate) : '无计入日期'}
                  {#if diff.includedEndDate && diff.includedEndDate !== diff.includedStartDate}
                    至 {formatChineseDate(diff.includedEndDate)}
                  {/if}
                </dd>
              </div>
              <div>
                <dt>节假日排除</dt>
                <dd>排除 {diff.excludedHolidayWeekdays} 个工作日节假日</dd>
              </div>
            </dl>
            {#if diff.invalidHolidayInputs.length > 0}
              <p class="warning">未识别：{diff.invalidHolidayInputs.join('、')}</p>
            {/if}
          </div>
        {:else}
          <div class="panel empty-state">{diff.error}</div>
        {/if}

        <div class="panel split-results">
          <article>
            <p class="eyebrow">Countdown</p>
            <h2>倒计时计算器</h2>
            <p class="summary">{countdown.summary}</p>
            <div class="big-number">{countdown.naturalDays}<span>天</span></div>
          </article>
          <article>
            <p class="eyebrow">Time Difference</p>
            <h2>时间差计算器</h2>
            <p class="summary">{timeDiff.valid ? timeDiff.summary : timeDiff.error}</p>
            <div class="big-number">{timeDiff.absoluteMinutes}<span>分钟</span></div>
          </article>
        </div>
      </section>
    </div>
  </section>
</main>
