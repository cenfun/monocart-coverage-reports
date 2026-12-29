export default {
    entryFilter: ({ url }) => url.endsWith('/src/shipping.mjs'),
    reports: ['v8', 'v8-json', 'markdown-details']
};
