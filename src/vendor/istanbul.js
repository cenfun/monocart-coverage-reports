import istanbulLibCoverage from 'istanbul-lib-coverage';
import istanbulLibReport from 'istanbul-lib-report';
import CloverReport from 'istanbul-reports/lib/clover/index.js';
import CoberturaReport from 'istanbul-reports/lib/cobertura/index.js';
import HtmlReport from 'istanbul-reports/lib/html/index.js';
import HtmlSpaReport from 'istanbul-reports/lib/html-spa/index.js';
import JsonReport from 'istanbul-reports/lib/json/index.js';
import JsonSummaryReport from 'istanbul-reports/lib/json-summary/index.js';
import LcovReport from 'istanbul-reports/lib/lcov/index.js';
import LcovonlyReport from 'istanbul-reports/lib/lcovonly/index.js';
import NoneReport from 'istanbul-reports/lib/none/index.js';
import TeamcityReport from 'istanbul-reports/lib/teamcity/index.js';
import TextReport from 'istanbul-reports/lib/text/index.js';
import TextLcovReport from 'istanbul-reports/lib/text-lcov/index.js';
import TextSummaryReport from 'istanbul-reports/lib/text-summary/index.js';

// Static imports let esbuild include built-ins without bundling custom reporters.
const istanbulReports = new Map([
    ['clover', CloverReport],
    ['cobertura', CoberturaReport],
    ['html', HtmlReport],
    ['html-spa', HtmlSpaReport],
    ['json', JsonReport],
    ['json-summary', JsonSummaryReport],
    ['lcov', LcovReport],
    ['lcovonly', LcovonlyReport],
    ['none', NoneReport],
    ['teamcity', TeamcityReport],
    ['text', TextReport],
    ['text-lcov', TextLcovReport],
    ['text-summary', TextSummaryReport]
]);

export {
    istanbulLibCoverage, istanbulLibReport, istanbulReports
};
