import { getScrollOffset } from 'vitepress';
import {
    onMounted, onUnmounted, watch
} from 'vue';

const getEntryHeading = () => {
    try {
        return document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch {
        return null;
    }
};

const getAnchorTop = (heading) => {
    // Match VitePress's heading offset, including the heading's top padding.
    const padding = parseFloat(getComputedStyle(heading).paddingTop);
    return window.scrollY + heading.getBoundingClientRect().top + padding - getScrollOffset();
};

export const useEntryAnchor = (page) => {
    const scrollKeys = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']);
    const pointerInputs = ['wheel', 'touchmove', 'pointerdown'];
    let observer;

    const stop = () => {
        observer?.disconnect();
        observer = null;
    };
    const stopOnScrollKey = (event) => {
        if (scrollKeys.has(event.key)) {
            stop();
        }
    };

    const observe = () => {
        stop();
        const heading = getEntryHeading();
        const content = heading?.closest('.VPDoc .vp-doc');
        if (!content || !window.ResizeObserver) {
            return;
        }

        let previousTop = getAnchorTop(heading);
        // React to actual layout changes, not a guessed delay for images or diagrams.
        observer = new ResizeObserver(() => {
            const top = getAnchorTop(heading);
            if (Math.abs(top - previousTop) < 1) {
                return;
            }
            previousTop = top;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const target = Math.min(Math.max(0, top), Math.max(0, max));
            // Native scroll anchoring may already have kept the heading in place.
            if (Math.abs(window.scrollY - target) >= 1) {
                window.scrollTo(0, target);
            }
        });
        observer.observe(content);
    };

    onMounted(() => {
        observe();
        window.addEventListener('hashchange', stop);
        window.addEventListener('popstate', stop);
        window.addEventListener('keydown', stopOnScrollKey);
        for (const type of pointerInputs) {
            window.addEventListener(type, stop, {
                passive: true
            });
        }
    });
    watch(() => page.value.relativePath, () => {
        // VitePress restores this position instead of navigating to the hash on history traversal.
        if (window.history.state?.scrollPosition) {
            stop();
            return;
        }
        observe();
    }, {
        flush: 'post'
    });
    onUnmounted(() => {
        stop();
        window.removeEventListener('hashchange', stop);
        window.removeEventListener('popstate', stop);
        window.removeEventListener('keydown', stopOnScrollKey);
        for (const type of pointerInputs) {
            window.removeEventListener(type, stop);
        }
    });
};
