import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import TabsPage from '../views/TabsPage.vue';

import { redirection } from './guard';

import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/tabs/tab1',
  },
  {
    path: '/login',
    component: () => import('@/views/LoginPage.vue'),
  },
  {
    path: '/foyer',
    component: () => import('@/views/FoyerPage.vue'),
  },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      {
        path: '',
        redirect: '/tabs/tab1',
      },
      {
        path: 'tab1',
        component: () => import('@/views/Stock.vue'),
      },
      {
        path: 'tab2',
        component: () => import('@/views/Produits.vue'),
      },
      {
        path: 'tab3',
        component: () => import('@/views/Inventaire.vue'),
      },
      {
        path: 'tab4',
        component: () => import('@/views/Besoins.vue'),
      },
      {
        path: 'tab5',
        component: () => import('@/views/Budget.vue'),
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.waitReady();
  return redirection(to.path, auth) ?? true;
});

export default router;
