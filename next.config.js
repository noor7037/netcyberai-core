/** @type {import('next').NextConfig} */
const FAMILY_FRAME_HOSTS = [
  'www.youtube-nocookie.com',
  'phet.colorado.edu',
  'eyes.nasa.gov',
  'www.biointeractive.org',
  'www.labxchange.org',
  'concord.org',
  'lab.concord.org',
  'models-resources.concord.org',
  'vlab.amrita.edu',
  'www.desmos.com',
  '3d.si.edu',
  'artsandculture.google.com',
  'demonstrations.wolfram.com',
];

// A page that was removed or merged, and the page that answers the same need now.
const FOLDED_PAGES = {
  '/products/communication': '/products/parent-engagement',
  '/solutions/finance': '/products/fees-billing',
  '/features/teacher-impact-card-principal-only': '/products/ai-insights',
  '/features/parent-weekly-confidence-brief': '/features/daily-learning-pulse-hinglish',
  '/features/haryana-form-6-fee-advisory': '/blog/haryana-form-6-fee-hike-compliance-guide',
  '/features/your-own-syllabus': '/features/study-chapters-labs',
  '/features/draw-studio': '/topperroot',
  '/features/family-app-getting-started': '/topperroot',
  '/blog/fair-teacher-workload-and-substitution': '/blog/timetable-clashes-and-substitution',
  '/resources': '/support',
  '/resources/guides': '/blog',
  '/resources/help-center': '/help',
  '/resources/faqs': '/support',
  '/resources/case-studies': '/product-tour',
  '/resources/webinars': '/book-demo',
  '/resources/videos': '/product-tour',
  '/resources/compliance': '/security/data-ownership',
  '/resources/api-docs': '/security/data-ownership',
  '/resources/release-notes': '/product-tour',
  // Guides taken into a fuller one.
  '/blog/school-notices-paper-diary-to-whatsapp': '/blog/school-notice-to-parents-format',
  '/blog/how-to-measure-what-parents-actually-open': '/blog/why-parents-dont-check-school-apps',
  '/blog/coaching-centre-vs-school-erp-same-engine-different-data-model': '/blog/school-erp-vs-app-vs-ecosystem',
  '/blog/fee-recovery-sequence-d3-to-d7-playbook': '/blog/automate-school-fee-reminders-whatsapp-upi-india',
};

const nextConfig = {
  // tesseract.js (src/lib/capture/ocr.ts, Prompt F Task 3) spawns its
  // Node worker via `new Worker(workerPath)` with a path computed at
  // RUNTIME, not a static import -- Next.js's output file tracing (what
  // decides which node_modules files actually ship in the deployed
  // serverless function) can't see that and drops the worker script
  // entirely. Confirmed live: every OCR call in the deployed Preview
  // failed with `Cannot find module '.../worker-script/node/index.js'`
  // until this was added. Force-included for every /api/** route
  // rather than just the two OCR-calling ones -- simpler than keeping
  // this list in sync with which routes import ocr.ts, and the actual
  // size cost is a few hundred KB, not something worth the upkeep.
  experimental: {
    // src/instrumentation.ts: forwards server errors to the ErrorReporter (C111).
    instrumentationHook: true,
    // The client router's cache (C539): a screen opened in the last 30 s opens again from the phone (tabs, Back); a
    // screen's loading skeleton, fetched ahead by its link, stays ready for 5 minutes, so a tap shows it with no wait.
    // These are Next 14.2's own values, set here so an upgrade cannot quietly drop them (Next 15 makes `dynamic` 0, a
    // round trip on every tab). `static` is not lowered: no link here prefetches a whole page (prefetch={true}), so it
    // only keeps skeletons and static pages, and a shorter window would only add waits.
    staleTimes: { dynamic: 30, static: 300 },
    // Keep tesseract.js as a plain node_modules require() at runtime
    // instead of webpack-bundling it into the route's compiled chunk --
    // bundling is what broke createWorker's __dirname-relative path to
    // its own worker script in the first place. outputFileTracingIncludes
    // alone (below) controls which files get COPIED into the deployed
    // function; this controls whether the module is bundled at all.
    // pdfkit (src/lib/pdf/unicode-pdf.ts, W17-B5) is kept external for the same reason: it reads its own files by a
    // __dirname-relative path, which a webpack bundle breaks.
    // exceljs (the master sheet's template and upload, C568) is loaded on the server only, when a sheet is handled.
    serverComponentsExternalPackages: ['tesseract.js', 'tesseract.js-core', 'pdfkit', 'exceljs'],
    outputFileTracingIncludes: {
      '/api/**/*': [
        './node_modules/tesseract.js/src/worker-script/**',
        './node_modules/tesseract.js/src/worker/**',
        './node_modules/tesseract.js-core/**',
        './node_modules/node-fetch/**',
        // The tutor reads a PDF's text on the server (W4-1, C385) with PDF.js loaded at run time, not bundled (it is not
        // listed as an external package: AI marking's page renderer bundles it for the browser).
        './node_modules/pdfjs-dist/legacy/build/**',
        // Report cards with Hindi are drawn with these fonts, read at run time by a computed path (W17-B5).
        './public/fonts/**',
      ],
      // The chapter reader and its labs, served to signed-in families (/family/learn/..., founder 9 Nov 2026): the
      // pages, scripts, chapter data and images. W23-C: lab data for every class 1-12 (about 48 MB in all; Class 10 is
      // about 6 MB of it), not only the classes that have a book: the tutor can show a lab of the child's class
      // anywhere, and the lab page loads its definition from here (/family/learn/labs/defs/...).
      // C657: the book and Study pages name the reader's script and style by their own bytes (reader-assets.ts).
      '/family/study': ['./reader/reader.js', './reader/reader.css'],
      '/family/study/book/*': ['./reader/reader.js', './reader/reader.css'],
      '/family/learn/**/*': [
        './reader/index.html',
        './reader/reader.js',
        './reader/reader.css',
        // C660: the data files ship packed (packed/, scripts/pack_content.mjs); the plain ones are left out below.
        './packed/reader/content/**',
        './labs/*.{html,js,css}',
        './packed/labs/*.json.gz',
        './labs/templates/**',
        './packed/labs/defs/**',
        './labs/assets/**',
      ],
      // W23-C: the tutor's answer reads the chapter reader's content and the lab definitions on the server (where the
      // window was opened, and the labs it may show: src/lib/family/tutor-context.ts), by a computed path.
      '/api/family/understand': ['./packed/reader/content/**', './packed/labs/index.json.gz', './packed/labs/defs/**'],
      // The library link (docs/50 §1a): a finished topic check is scored from the chapter file, read by a computed path.
      // A route that later runs the coach's pack (src/lib/family/coach/pack.ts reads every chapter of the child's books)
      // needs the same line.
      '/api/family/book/check': ['./packed/reader/content/**'],
      // C673: a written answer is checked against the chapter file's own marking points.
      '/api/family/book/answer-check': ['./packed/reader/content/**'],
      // C666: a parent's connected assistant reads the child's chapters from the same files.
      '/api/family/mcp': ['./packed/reader/content/**'],
      // C668: an improvement group's two tests are made from the chapters' questions.
      '/api/app/exams/improvement': ['./packed/reader/content/**'],
      // C670: its written practice sheet reads one chapter.
      '/api/app/exams/improvement/*/practice': ['./packed/reader/content/**'],
      // Tech Lab lessons and the lab pages are read from disk (content/tech), not imported.
      '/family/tech': ['./content/tech/**'],
      '/family/tech/**/*': ['./content/tech/**'],
      '/api/family/tech/**/*': ['./content/tech/**'],
      '/family/parent/tech/**/*': ['./content/tech/**'],
      // C654: the server voice reads a book line only when it is in the published chapter or the reader's own lines. One
      // key per route: a second key for the same route would replace the first.
      '/api/family/voice/speak': ['./content/tech/lessons/**', './content/tech/around/**', './content/tech/meta.json', './content/tech/syllabus.json', './packed/reader/content/**', './reader/reader.js'],
      // The live tutor call (C656): the open chapter's text for its brief, and the book search its tool asks for.
      '/api/family/voice/call/token': ['./packed/reader/content/**/search.json.gz'],
      '/api/family/voice/call/tool': ['./packed/reader/content/**/search.json.gz'],
    },
    // C660: no route carries the plain reader or lab data, only its packed copy (about a fifth of the size). With the
    // plain files, Class 10's chapters took the reader's data past 190 MB, and the routes that carry it no longer fitted
    // the Hobby plan's 12 server functions, so main stopped deploying. src/lib/family/packed-files.ts reads either form.
    // Next matches these anywhere in a path, which is why the packed copies sit in their own folder.
    outputFileTracingExcludes: {
      '**/*': ['./reader/content/**/*.json', './labs/*.json', './labs/defs/**/*.json'],
    },
  },
  // PDF.js's worker (AI marking's upload screen, C350) is a file the build copies into /_next/static/media. It is
  // already minified, and as a stand-alone .mjs the build's own minifier cannot read it as a module (it stops with
  // "'import.meta' cannot be used outside of module code"). It is told the file needs no more minifying, as the build
  // does for its own polyfills; nothing else is changed.
  webpack(config) {
    config.plugins.push({
      apply(compiler) {
        const { Compilation } = compiler.webpack;
        compiler.hooks.thisCompilation.tap('PdfWorkerAlreadyMinified', (compilation) => {
          compilation.hooks.processAssets.tap({ name: 'PdfWorkerAlreadyMinified', stage: Compilation.PROCESS_ASSETS_STAGE_ADDITIONS }, (assets) => {
            for (const name of Object.keys(assets)) {
              if (/(^|\/)pdf\.worker\.min\.[^/]*\.mjs$/.test(name)) compilation.updateAsset(name, (source) => source, { minimized: true });
            }
          });
        });
      },
    });
    return config;
  },
  // The old /demo concept demo was folded into the one demo system on the
  // homepage and /product-tour (Decision Log C74); keep inbound links alive.
  // Free tools retired in the Decision Log C78 audit point to the tool
  // that replaced them (kept in step with REMOVED_TOOL_REDIRECTS in
  // src/content/free-tools.ts).
  // A family's private result link (C351): one child's marks and checked pages. Never kept by a shared cache, never
  // indexed, and its address (which holds the key) never sent on to another site. The page pictures' route says the
  // same in its own responses.
  async headers() {
    return [
      // Every response (C471): HTTPS only, for this host and its subdomains, for two years (not on the preload list:
      // that is near impossible to undo, and nothing needs it yet); no content-type guessing; a referrer that names
      // only this site to another one. Listed first, so a stricter rule below wins for its own paths.
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      // The Family app's frames (Noor, 16 Nov 2026): its own pages (labs, book readers), YouTube's privacy-enhanced player and the
      // approved simulation sites, and no other site. Only frame-src is set. The simulation hosts are the ones in
      // src/lib/family/sim-hosts.ts (test/family/sims.test.ts keeps the two lists equal).
      {
        source: '/family/:path*',
        headers: [{ key: 'Content-Security-Policy', value: `frame-src 'self' blob: data: ${FAMILY_FRAME_HOSTS.map((h) => `https://${h}`).join(' ')}` }],
      },
      // The assistant sign-in page (C628): Allow is one tap, so no other site may show it inside a frame and steer the tap.
      {
        source: '/oauth/authorize',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        ],
      },
      // The open chapters' own files (C711): the page about each chapter is the one to find in a search.
      { source: '/open-chapters/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      // The founder's presentation decks: example numbers, and some slides of things not built yet. Served, never indexed.
      { source: '/showcase/:deck(schoolingroot-.*\\.html)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      {
        source: '/results/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
  async rewrites() {
    const netcyberaiHost = [{ type: 'host', value: '(www\\.)?netcyberai\\.com' }];
    return {
      beforeFiles: [
        // Serve NetCyberAI's own sitemap and robots.txt on netcyberai.com so Search Console never sees SchoolingRoot URLs.
        {
          source: '/sitemap.xml',
          has: netcyberaiHost,
          destination: '/company-sitemap.xml',
        },
        {
          source: '/robots.txt',
          has: netcyberaiHost,
          destination: '/company-robots.txt',
        },
      ],
    };
  },
  async redirects() {
    const netcyberaiHost = [{ type: 'host', value: '(www\\.)?netcyberai\\.com' }];
    const schoolingRootMarketingRedirects = [
      '/pricing',
      '/features',
      '/features/:path*',
      '/products',
      '/products/:path*',
      '/solutions',
      '/solutions/:path*',
      '/free-tools',
      '/free-tools/:path*',
      '/blog',
      '/blog/:path*',
      '/help',
      '/help/:path*',
      '/about',
      '/brochure',
      '/product-tour',
      '/book-demo',
      '/compare',
      '/compare/:path*',
      '/hi',
      '/hi/:path*',
      '/topperroot',
      '/topperroot/:path*',
      '/school-app',
      '/teacher-app',
      '/register-school',
      '/contact',
      '/enquire',
      '/enquire/:path*',
      '/support',
    ].map((source) => ({
      source,
      has: netcyberaiHost,
      destination: `https://www.schoolingroot.com${source}`,
      permanent: true,
    }));

    return [
      ...Object.entries(FOLDED_PAGES).map(([source, destination]) => ({ source, has: netcyberaiHost, destination: `https://www.schoolingroot.com${destination}`, permanent: true })),
      // NetCyberAI's own home (C602): on netcyberai.com the front page is the company's page, which leads to
      // SchoolingRoot; every other app path on that host (sign-in, /family, /app, links already sent) is unchanged.
      { source: '/', has: netcyberaiHost, destination: '/company', permanent: false },
      { source: '/demo', has: netcyberaiHost, destination: 'https://www.schoolingroot.com/product-tour', permanent: true },
      { source: '/security', has: netcyberaiHost, destination: 'https://www.schoolingroot.com/security/data-ownership', permanent: true },
      { source: '/security/:path*', has: netcyberaiHost, destination: 'https://www.schoolingroot.com/security/:path*', permanent: true },
      // TopperRoot has one page of its own (website audit, 1 Jan 2027). Before the list below, so an old link on
      // netcyberai.com still takes one hop.
      ...['/products/family-app', '/solutions/families'].flatMap((source) => [
        { source, has: netcyberaiHost, destination: 'https://www.schoolingroot.com/topperroot', permanent: true },
        { source, destination: '/topperroot', permanent: true },
      ]),
      ...schoolingRootMarketingRedirects,
      // One page for a school that wants to talk to us: Get started and Start a pilot are part of Book a demo now.
      ...['/get-started', '/start-pilot'].flatMap((source) => [
        { source, has: netcyberaiHost, destination: 'https://www.schoolingroot.com/book-demo', permanent: true },
        { source, destination: '/book-demo', permanent: true },
      ]),
      // Pages folded into a truer one (the website audit, 1 Jan 2027). Each goes straight to where its subject lives now, on
      // both hosts in one hop; /products/family-app and /solutions/families go to /topperroot beside that page's own rules.
      ...Object.entries(FOLDED_PAGES).map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/demo', destination: '/product-tour', permanent: true },
      // /security has no page of its own; its one page is the data-ownership page (C471).
      { source: '/security', destination: '/security/data-ownership', permanent: true },
      { source: '/free-tools/attendance-calculator', destination: '/free-tools/attendance-recovery-planner', permanent: true },
      { source: '/free-tools/daily-pulse-message', destination: '/features/daily-learning-pulse-hinglish', permanent: true },
      // Tools that did the same job are one tool now.
      { source: '/free-tools/school-payroll-planner', destination: '/free-tools/school-operations-cost-calculator', permanent: true },
      { source: '/free-tools/teacher-workload-planner', destination: '/free-tools/timetable-clash-checker', permanent: true },
      { source: '/free-tools/admission-revenue-planner', destination: '/free-tools/school-capacity-planner', permanent: true },
      { source: '/free-tools/student-import-checker', destination: '/free-tools/student-data-check', permanent: true },
      { source: '/free-tools/admissions-enquiry-tracker', destination: '/free-tools/school-admission-form-maker', permanent: true },
      // W14-D: the AI marking screens are one address a paper's own (the review list and the scripts are that page); the old
      // paths a person types land there, or on the exams list when no paper is named.
      { source: '/app/exams/papers/:paperId/marking/review', destination: '/app/exams/papers/:paperId/marking', permanent: false },
      { source: '/app/exams/papers/:paperId/marking/scripts', destination: '/app/exams/papers/:paperId/marking', permanent: false },
      { source: '/marking/review', destination: '/app/exams', permanent: false },
      { source: '/marking/scripts', destination: '/app/exams', permanent: false },
      { source: '/app/marking/review', destination: '/app/exams', permanent: false },
      { source: '/app/marking/scripts', destination: '/app/exams', permanent: false },
    ];
  },
};

module.exports = nextConfig;
