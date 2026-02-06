const translate = require('../config/translate');

async function traducirTexto(texto, targetLang) {
  if (!texto || targetLang === 'es') return texto;

  try {
    const [translation] = await translate.translate(texto, targetLang);
    return translation;
  } catch (error) {
    console.error('Error al traducir:', error.message);
    return texto; // fallback
  }
}

module.exports = { traducirTexto };
