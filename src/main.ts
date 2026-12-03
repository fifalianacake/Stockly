import { IonicVue } from '@ionic/vue';
import { createPinia } from 'pinia';
import { createApp, watch } from 'vue';

import App from './App.vue';
import router from './router';
import { redirection } from './router/guard';
import { useAuthStore } from './stores/auth';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import '@ionic/vue/css/palettes/dark.always.css'; */
/* @import '@ionic/vue/css/palettes/dark.class.css'; */
import '@ionic/vue/css/palettes/dark.system.css';

/* Thème */
import '@fontsource-variable/plus-jakarta-sans';
import './theme/tokens.css';
import './theme/variables.css';
import './theme/components.css';

const app = createApp(App).use(IonicVue, { mode: 'md' }).use(createPinia()).use(router);
const auth = useAuthStore();
auth.init();

router.isReady().then(() => {
  app.mount('#app');

  // La garde ne joue qu'à la navigation : on redirige aussi quand la session ou le foyer change.
  // Pas pendant une action en cours (à l'inscription, le compte existe avant le foyer).
  watch(
    () => [auth.isLoggedIn, auth.foyerId, auth.ready, auth.loading],
    () => {
      if (!auth.ready || auth.loading) return;
      const cible = redirection(router.currentRoute.value.path, auth);
      if (cible) router.replace(cible);
    },
  );
});
