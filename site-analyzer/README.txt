MyChess64 Site Analyzer
=======================

A self-hosted page that crawls your own website, finds problems on every page,
and compares your features with other chess sites. Plain HTML, CSS and
JavaScript. No database, no PHP, no build step, no external libraries.

HOW TO INSTALL (2 minutes)
--------------------------
1. Unzip this folder.
2. Upload the whole folder "mychess64-site-analyzer" to your web hosting,
   inside your website's public folder (public_html or htdocs).
   Rename it if you like, for example to "site-analyzer".
3. Open it in your browser on YOUR OWN domain:
      https://www.mychess64.com/site-analyzer/
4. Press "Start analysis".

IMPORTANT: it must be opened on the same domain it analyzes
------------------------------------------------------------
Browsers do not let one website read another (this is the same-origin rule),
so the analyzer can only crawl the site it is uploaded to.
 - Use the same address in both places, including "www" (www.mychess64.com
   and mychess64.com count as different sites).
 - Opening index.html from your computer (file://) will not work for the same
   reason. Upload it first.

WHAT IT CHECKS
--------------
 - Every page it can reach from the homepage and from sitemap.xml
 - Broken pages and broken links (with the page each one was found on)
 - Dead "#" links and placeholder anchors such as #app
 - Missing or duplicate titles and descriptions, H1, canonical, Open Graph,
   structured data, hreflang, language, noindex
 - The same page reachable at several URLs (trailing slash, .html)
 - Mobile viewport, images without alt or size, unlabeled form fields,
   empty buttons and links, pinch-zoom blocking
 - Slow pages, large files, broken images, scripts, styles and downloads
   (APK, PDF and so on)
 - HTTPS, mixed content, robots.txt, sitemap, missing-page (404) behavior,
   security headers, compression
 - Web app manifest and service worker (PWA)
 - Which of your pages cover each chess feature, compared with
   Chess.com, Lichess, Chessable, ChessKid and Chess-Results

Results: overall health score, 9 area scores, an issue list with the affected
URLs and how to fix each, sortable page table, link and file reports,
site structure, technical details, competitor matrix.
Export: CSV (pages, issues), Markdown report, JSON, print or save as PDF.
Run it again after fixing things: it shows what changed since the last run.

SETTINGS
--------
 Max pages           Stops after this many pages (default 300).
 Parallel requests   How many pages are fetched at once (default 4).
                     Lower it if your hosting is slow.
 Delay               Pause between requests in milliseconds.
 Check files         Also tests images, scripts, styles and linked files.

KEEP IT PRIVATE (recommended)
-----------------------------
The page contains no secrets, but it is an internal tool. It already has
a "noindex" tag. Also protect the folder with a password in your hosting
panel (cPanel > Directory Privacy), or add this .htaccess file inside the
folder (Apache):

   Header set X-Robots-Tag "noindex, nofollow"
   AuthType Basic
   AuthName "Site analyzer"
   AuthUserFile /full/path/to/.htpasswd
   Require valid-user

And add this line to your robots.txt:

   Disallow: /site-analyzer/

(Use your real folder name.) Delete the folder when you no longer need it.

LIMITS (so nothing surprises you)
---------------------------------
 - It reads the HTML your server sends. Content that appears only after
   JavaScript runs is not seen.
 - External websites are not checked (the browser blocks it).
 - Competitor scores in assets/data.js are estimates. Click any score in the
   Competitors tab to change it; your edits are kept in your browser.
 - Scores are a guide for priorities, not a search-engine ranking.

FILES
-----
 index.html          The page
 assets/style.css    Styling (light and dark mode, print)
 assets/data.js      Competitors, features and audience weights (edit freely)
 assets/crawler.js   Crawler and the rules that find the issues
 assets/app.js       Screens, tables and exports

Tested in Chromium against a sample site with deliberate problems: crawl,
all tabs, sorting, search, detail view, exports, stop button, page limit,
cross-origin and file:// messages, and safe display of hostile page content.
