import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/HomeView.vue'),
    meta: { title: '首頁 - 餐廳列表' }
  },
  {
    path: '/store/:id',
    name: 'StoreDetail',
    component: () => import('../views/StoreDetailView.vue'),
    meta: { title: '店家菜單' }
  },
  {
    path: '/checkout',
    name: 'Checkout',
    component: () => import('../views/CheckoutView.vue'),
    meta: { title: '購物車結帳' }
  },
  // 新增獨立付款頁路由
  {
    path: '/payment/:orderNo',
    name: 'Payment',
    component: () => import('../views/PaymentView.vue'),
    meta: { title: '訂單付款' }
  },
  {
    path: '/order/:orderNo',
    name: 'OrderStatus',
    component: () => import('../views/OrderStatusView.vue'),
    meta: { title: '訂單狀態追蹤' }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

router.afterEach((to) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} | 外送平台`;
  }
});

export default router;