/* global __APP_BUILD_ID__ */

/**
 * Recuperação automática de "tela branca" após um deploy.
 *
 * Depois de um deploy, os arquivos JS/CSS com hash antigos deixam de existir
 * no servidor. Quem ainda está com a versão antiga aberta (ou com o
 * index.html em cache) falha ao carregar esses arquivos. Aqui o app:
 *  - reconhece esse tipo de erro em qualquer navegador e recarrega a página;
 *  - descobre sozinho que há uma versão nova e recarrega na próxima navegação.
 */

const RELOAD_KEY = "app:last-reload-at";
const MIN_RELOAD_INTERVAL = 30_000; // evita loop de recarregamentos
const VERSION_CHECK_INTERVAL = 60_000;

// Mensagens de erro de carregamento de módulo em cada navegador
const CHUNK_ERROR_PATTERNS = [
  "Failed to fetch dynamically imported module", // Chrome / Edge
  "error loading dynamically imported module", // Firefox
  "Importing a module script failed", // Safari
  "Unable to preload CSS",
  "Failed to load module script",
];

export const isChunkLoadError = (error) => {
  const message = String(error?.message ?? error ?? "");
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
};

/**
 * Recarrega a página no máximo uma vez a cada 30 segundos. Se o storage não
 * estiver disponível não há como evitar loop, então não recarrega.
 */
export const reloadOnce = (url) => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < MIN_RELOAD_INTERVAL) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }

  if (url) {
    window.location.assign(url);
  } else {
    window.location.reload();
  }
  return true;
};

/**
 * Compara a versão do bundle em execução com a publicada em /version.json.
 * Ao detectar versão nova, a próxima navegação interna vira um recarregamento
 * completo, que carrega o index.html e os arquivos novos.
 */
export const setupVersionCheck = (router) => {
  if (!import.meta.env.PROD || typeof __APP_BUILD_ID__ === "undefined") return;

  let newVersionAvailable = false;
  let lastCheck = 0;

  const checkVersion = async () => {
    if (newVersionAvailable || Date.now() - lastCheck < VERSION_CHECK_INTERVAL) {
      return;
    }
    lastCheck = Date.now();

    try {
      const response = await fetch(`/version.json?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) return;

      const { id } = await response.json();
      if (id && id !== __APP_BUILD_ID__) newVersionAvailable = true;
    } catch {
      // sem rede ou sem version.json: tenta de novo mais tarde
    }
  };

  // Registrado antes dos demais guards: se há versão nova, recarrega em vez de
  // navegar com o código antigo.
  router.beforeEach((to) => {
    if (newVersionAvailable && reloadOnce(to.fullPath)) {
      return false;
    }
    checkVersion();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkVersion();
  });
};
