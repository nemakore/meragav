import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, 'dist-blogger');

const cssPath = path.join(outDir, 'bundle.css');
const jsPath = path.join(outDir, 'bundle.js');

if (!fs.existsSync(jsPath)) {
  throw new Error('dist-blogger/bundle.js not found. Run vite build --config vite.blogger.config.js first.');
}

const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';
const js = fs.readFileSync(jsPath, 'utf8');

// Escape CDATA end sequence and any illegal XML 1.0 control chars (e.g. \x01 inside Firebase SDK)
const escapeXmlControlChars = (str) =>
  str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, (ch) => {
    const hex = ch.charCodeAt(0).toString(16).padStart(4, '0');
    return `\\u${hex}`;
  });
const escapeCdata = (str) => escapeXmlControlChars(str).replace(/\]\]>/g, ']]]]><![CDATA[>');

const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:js='false' b:layoutsVersion='3' b:responsive='true' expr:dir='data:blog.languageDirection' lang='en' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0, viewport-fit=cover' name='viewport'/>
  <meta content='#059669' name='theme-color'/>
  <meta content='yes' name='mobile-web-app-capable'/>
  <meta content='yes' name='apple-mobile-web-app-capable'/>
  <meta content='default' name='apple-mobile-web-app-status-bar-style'/>
  <meta content='MeraGav' name='apple-mobile-web-app-title'/>
  <link href='https://cdn.jsdelivr.net/gh/nemakore/meragav@main/public/icon-192.png' rel='icon' sizes='192x192' type='image/png'/>
  <link href='https://cdn.jsdelivr.net/gh/nemakore/meragav@main/public/icon-192.png' rel='apple-touch-icon' sizes='192x192'/>
  <link href='https://cdn.jsdelivr.net/gh/nemakore/meragav@main/public/icon-512.png' rel='apple-touch-icon' sizes='512x512'/>
  <link href='https://cdn.jsdelivr.net/gh/nemakore/meragav@main/public/manifest.cdn.webmanifest' rel='manifest'/>
  <title>MeraGav &#8212; Village Database Management System</title>
  <link href='https://fonts.googleapis.com' rel='preconnect'/>
  <link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
  <link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=Noto+Sans+Devanagari:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>
  <b:skin><![CDATA[
/* MeraGav Blogger Theme - Self-contained Village Database Management System */
body { margin: 0; padding: 0; background-color: #fafaf9; color: #0f172a; }
.blogger-hidden-section { display: none !important; }
${escapeCdata(css)}
  ]]></b:skin>
</head>
<body class='bg-stone-50 text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900'>
  <div class='hidden no-print' id='google_translate_element'/>
  <div id='root'/>

  <!-- Required Blogger section (kept hidden so only the MeraGav app renders) -->
  <div class='blogger-hidden-section'>
    <b:section id='main' showaddelement='no'/>
  </div>

  <script type='text/javascript'>
  //<![CDATA[
  function googleTranslateElementInit() {
    if (window.google && window.google.translate) {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,hi,mr',
          autoDisplay: false
        },
        'google_translate_element'
      );
    }
  }
  //]]>
  </script>
  <script src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit' type='text/javascript'/>

  <script type='module'>
  //<![CDATA[
${escapeCdata(js)}
  //]]>
  </script>
</body>
</html>
`;

const targetPath = path.join(__dirname, 'meragav.xml');
fs.writeFileSync(targetPath, xml, 'utf8');

const sizeKB = (Buffer.byteLength(xml, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${targetPath} (${sizeKB} KB)`);
