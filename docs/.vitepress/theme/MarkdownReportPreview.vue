<script setup>
import { computed } from 'vue';
import Details from './samples/coverage-details.md';
import Summary from './samples/coverage-summary.md';

const props = defineProps({
    format: {
        type: String, required: true
    }
});

const isDetails = computed(() => props.format === 'markdown-details');
</script>

<template>
  <div
    class="markdown-scroll"
    role="region"
    :aria-label="format"
    tabindex="0"
  >
    <Details v-if="isDetails" />
    <Summary v-else />
  </div>
</template>

<style scoped>
.markdown-scroll {
    overflow-x: auto;
    padding: 12px;
}

.markdown-scroll :deep(table) {
    border-collapse: collapse;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
}

.markdown-scroll :deep(th),
.markdown-scroll :deep(td) {
    padding: 5px 10px;
    border: 1px solid var(--vp-c-divider);
    white-space: nowrap;
}

.markdown-scroll :deep(thead),
.markdown-scroll :deep(tbody tr:nth-child(even)) {
    background: var(--vp-c-bg-soft);
}

.markdown-scroll :deep(a) {
    color: var(--vp-c-brand-1);
    text-decoration: underline;
    text-underline-offset: 3px;
}
</style>
