// staticPage.js - for pages whose text is all in the HTML and i18n/.

import { initI18n, showPage } from './i18n.js';

initI18n().catch((err) => console.error(err)).finally(showPage);
