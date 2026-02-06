// config/translate.js

const { Translate } = require('@google-cloud/translate').v2;
const { googleTranslateApiKey } = require('./google.config');

const translate = new Translate({
  key: googleTranslateApiKey
});

module.exports = translate;
