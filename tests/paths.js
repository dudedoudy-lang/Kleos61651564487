// Shared paths for the test scripts.
// The page under test is ../app/kleos-test-local-en.html; set KLEOS_HTML=/path/to/other.html to test another copy.
const path=require('path'),{pathToFileURL}=require('url');
const HERE=__dirname,ROOT=path.join(HERE,'..');
const HTML=process.env.KLEOS_HTML?path.resolve(process.env.KLEOS_HTML):path.join(ROOT,'app','kleos-test-local-en.html');
module.exports={HERE,ROOT,HTML,HTML_URL:pathToFileURL(HTML).href,
 url:f=>pathToFileURL(path.join(HERE,f)).href,rootUrl:f=>pathToFileURL(path.join(ROOT,f)).href};
