import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import TabsPage from '../views/TabsPage.vue';

import { redirection } from './guard';

import { useAuthStore } from '@/stores/auth';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/stock' },
  { path: '/login', component: () => import('@/views/LoginPage.vue') },
  { path: '/foyer', component: () => import('@/views/FoyerPage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      { path: '', redirect: '/tabs/stock' },
      { path: 'stock', component: () => import('@/views/StockPage.vue') },
      { path: 'produits', component: () => import('@/views/ProduitsPage.vue') },
      { path: 'inventaire', component: () => import('@/views/InventaireListPage.vue') },
      { path: 'budget', component: () => import('@/views/BudgetPage.vue') },
    ],
  },
  { path: '/produits/:id', component: () => import('@/views/ProduitDetailPage.vue') },
  { path: '/categories', component: () => import('@/views/CategoriesPage.vue') },
  { path: '/inventaire/:id', component: () => import('@/views/InventaireSaisiePage.vue') },
  { path: '/inventaire/:id/detail', component: () => import('@/views/InventaireDetailPage.vue') },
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
