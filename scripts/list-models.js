const https = require('https');
require('dotenv').config({ path: '.env.local' });

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const json = JSON.parse(data);
    console.log('\nAvailable models supporting generateContent:\n');
    (json.models || []).forEach(m => {
      if (m.supportedGenerationMethods?.includes('generateContent')) {
        // Strip 'models/' prefix
        console.log(' -', m.name.replace('models/', ''));
      }
    });
  });
}).on('error', console.error);
