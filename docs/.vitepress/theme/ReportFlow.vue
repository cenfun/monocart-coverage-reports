<script setup>
import { computed } from 'vue';
import { useData } from 'vitepress';

const { lang } = useData();
const zh = computed(() => lang.value === 'zh-CN');
const groups = [
    {
        y: 4,
        title: 'Native V8 reports',
        titleZh: 'V8 原生报告',
        rows: ['v8', 'v8-json']
    },
    {
        y: 114,
        title: 'Shared reports',
        titleZh: '通用报告',
        rows: ['console-summary', 'console-details', 'markdown-summary', 'markdown-details', 'codecov', 'codacy', 'raw']
    },
    {
        y: 324,
        title: 'Istanbul reports',
        titleZh: 'Istanbul 报告',
        rows: ['html · html-spa', 'json · json-summary', 'lcov · lcovonly', 'text · text-lcov', 'text-summary', 'clover · cobertura', 'teamcity', 'none']
    }
];
</script>

<template>
  <div class="report-flow">
    <svg
      viewBox="0 0 640 538"
      role="img"
      text-anchor="middle"
    >
      <title>{{ zh ? 'V8 支持原生报告和通用报告，也可转换为 Istanbul 数据。Istanbul 支持通用报告和 Istanbul 报告。' : 'V8 supports native and shared reports and converts to Istanbul data. Istanbul supports shared and Istanbul reports.' }}</title>
      <defs>
        <marker
          id="report-arrow"
          viewBox="0 0 8 8"
          refX="8"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8Z" />
        </marker>
      </defs>
      <g
        class="connections"
        marker-end="url(#report-arrow)"
      >
        <path d="M156 237H192V49H228" />
        <path d="M192 237V429H228" />
        <path d="M278 68V410" />
        <path d="M328 49H412" />
        <path d="M370 49V164H412" />
        <path d="M370 429V254H412" />
        <path d="M328 429H412" />
      </g>
      <rect
        x="4"
        y="211"
        width="152"
        height="52"
        rx="26"
      />
      <text
        x="80"
        y="242"
      >{{ zh ? '覆盖率数据输入' : 'Coverage Data Input' }}</text>
      <rect
        x="228"
        y="30"
        width="100"
        height="38"
        rx="19"
      />
      <text
        x="278"
        y="54"
      >V8</text>
      <rect
        x="228"
        y="410"
        width="100"
        height="38"
        rx="19"
      />
      <text
        x="278"
        y="434"
      >Istanbul</text>
      <rect
        class="label"
        x="238"
        y="224"
        width="80"
        height="26"
      />
      <text
        x="278"
        y="242"
      >{{ zh ? '按需转换' : 'Convert' }}</text>
      <g
        v-for="group in groups"
        :key="group.title"
        :transform="`translate(524 ${group.y})`"
      >
        <rect
          x="-112"
          width="224"
          :height="50 + group.rows.length * 20"
          rx="8"
        />
        <text
          y="26"
          font-weight="600"
        >{{ zh ? group.titleZh : group.title }}</text>
        <text
          v-for="(row, i) in group.rows"
          :key="row"
          :y="49 + i * 20"
        >{{ row }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.report-flow {
    overflow-x: auto;
}

svg {
    display: block;
    width: 100%;
    min-width: 520px;
    font-size: 14px;
    fill: var(--vp-c-text-1);
}

rect {
    fill: var(--vp-c-brand-soft);
    stroke: var(--vp-c-brand-1);
}

.label {
    fill: var(--vp-c-bg);
    stroke: none;
}

.connections {
    fill: none;
    stroke: var(--vp-c-text-2);
    stroke-width: 1.5;
}

marker {
    fill: var(--vp-c-text-2);
}
</style>
