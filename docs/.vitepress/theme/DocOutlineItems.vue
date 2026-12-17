<script setup>
import { getScrollOffset, useData } from 'vitepress';
import { VuiIcon } from 'vine-ui';
import {
    onMounted, onUnmounted, ref, useId, watch
} from 'vue';

const props = defineProps({
    headers: {
        type: Array, required: true
    },
    root: Boolean,
    selectedHash: {
        type: String, default: ''
    }
});

const { lang, page } = useData();
const id = useId();
const collapsed = ref(new Set());
const outline = ref(null);
const hashTarget = ref('');

const syncHashTarget = () => {
    try {
        hashTarget.value = decodeURIComponent(location.hash);
    } catch {
        hashTarget.value = '';
    }
};

const isHashTarget = (link) => link === (props.root ? hashTarget.value : props.selectedHash);

const revealLinkInPanel = (panel, active) => {
    const bounds = panel.getBoundingClientRect();
    const top = Math.max(bounds.top + panel.clientTop, getScrollOffset());
    const curtain = panel.closest('.aside')?.querySelector('.aside-curtain');
    const bottom = Math.min(bounds.top + panel.clientTop + panel.clientHeight, curtain?.getBoundingClientRect().top ?? Infinity);
    const link = active.getBoundingClientRect();
    if (bottom > top && (link.top < top || link.bottom > bottom)) {
        panel.scrollTop += (link.top + link.bottom - top - bottom) / 2;
    }
};

const revealActiveLink = () => {
    const list = outline.value;
    const panel = list?.closest('.aside-container');
    if (!panel?.clientHeight || panel.scrollHeight <= panel.clientHeight) {
        return;
    }

    const active = list.querySelector('[aria-current="location"]');
    if (active?.getClientRects().length) {
        revealLinkInPanel(panel, active);
    }
};

if (props.root) {
    let frame;
    const scheduleReveal = () => {
        cancelAnimationFrame(frame);
        syncHashTarget();
        frame = requestAnimationFrame(revealActiveLink);
    };

    watch(() => page.value.relativePath, () => collapsed.value.clear());
    watch(() => props.headers, scheduleReveal, {
        flush: 'post'
    });
    onMounted(() => {
        scheduleReveal();
        window.addEventListener('hashchange', syncHashTarget);
    });
    onUnmounted(() => {
        cancelAnimationFrame(frame);
        window.removeEventListener('hashchange', syncHashTarget);
    });
}

const toggle = (link) => {
    if (collapsed.value.has(link)) {
        collapsed.value.delete(link);
    } else {
        collapsed.value.add(link);
    }
};

const toggleLabel = (link, title) => {
    const expand = collapsed.value.has(link);
    if (lang.value === 'zh-CN') {
        return `${expand ? '展开' : '折叠'}：${title}`;
    }
    return `${expand ? 'Expand' : 'Collapse'}: ${title}`;
};

const focusHeading = (link) => document.getElementById(link.slice(1))?.focus({
    preventScroll: true
});
</script>

<template>
  <ul
    ref="outline"
    :class="root ? 'mcr-doc-outline' : 'mcr-outline-nested'"
  >
    <li
      v-for="({ children, link, title }, index) in headers"
      :key="link"
    >
      <div class="mcr-outline-row">
        <a
          class="outline-link"
          :href="link"
          :aria-current="isHashTarget(link) ? 'location' : undefined"
          @click="focusHeading(link)"
        >{{ title }}</a>
        <button
          v-if="root && children.length"
          class="mcr-outline-toggle"
          type="button"
          :aria-controls="`${id}-${index}`"
          :aria-expanded="!collapsed.has(link)"
          :aria-label="toggleLabel(link, title)"
          @click="toggle(link)"
        >
          <VuiIcon
            icon="outline-chevron"
            size="12px"
            aria-hidden="true"
          />
        </button>
      </div>
      <div
        v-if="children.length"
        :id="root ? `${id}-${index}` : undefined"
        class="mcr-outline-children"
        :hidden="root && collapsed.has(link)"
      >
        <DocOutlineItems
          :headers="children"
          :selected-hash="root ? hashTarget : selectedHash"
        />
      </div>
    </li>
  </ul>
</template>
