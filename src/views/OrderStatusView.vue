<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { getOrderByOrderNo } from '../api/order';

const route = useRoute();
const order = ref<any>(null);
const loading = ref(true);
let timer: any = null;

const currentStepIndex = ref(1); // 0: 已下單, 1: 店家接單, 2: 外送中, 3: 已送達

const steps = [
  { icon: '📝', title: '訂單已送出', desc: '等待店家確認與接單中...' },
  { icon: '👨‍🍳', title: '店家正在精心製作餐點', desc: '餐點製作完成後外送員將立即取餐' },
  { icon: '🛵', title: '外送員配送中', desc: '外送專員正快馬加鞭將美食送往您的地址' },
  { icon: '🎉', title: '餐點已送達', desc: '祝您用餐愉快！歡迎下次再度光臨' },
];

const currentStepInfo = computed(() => steps[currentStepIndex.value] || steps[0]);

const loadOrder = async () => {
  loading.value = true;
  try {
    const orderNo = String(route.params.orderNo);
    const res = await getOrderByOrderNo(orderNo);
    order.value = res.data;

    // 模擬外送進度狀態自動推演
    timer = setInterval(() => {
      if (currentStepIndex.value < 3) {
        currentStepIndex.value++;
        if (currentStepIndex.value === 2) order.value.status = 'DELIVERING';
        if (currentStepIndex.value === 3) order.value.status = 'COMPLETED';
      } else {
        clearInterval(timer);
      }
    }, 5000);
  } catch (err) {
    console.error('載入訂單失敗:', err);
  } finally {
    loading.value = false;
  }
};

const callDeliveryMan = () => {
  alert('撥打給外送員：0987-654-321');
};

onMounted(() => {
  loadOrder();
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 antialiased pb-16">
    <!-- 頂部導航 -->
    <header class="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
      <div class="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
        <button 
          class="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1" 
          @click="$router.push('/')">
          <span>🏠</span> <span>回首頁</span>
        </button>
        <span class="font-extrabold text-slate-800 text-sm sm:text-base">訂單即時追蹤</span>
        <div class="w-14"></div>
      </div>
    </header>

    <div v-if="loading" class="max-w-3xl mx-auto px-4 mt-8">
      <div class="bg-white rounded-3xl h-64 animate-pulse border border-slate-100"></div>
    </div>

    <main v-else-if="order" class="max-w-3xl mx-auto px-4 mt-6 space-y-6">
      <!-- 狀態動態卡片 -->
      <div class="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/70 shadow-sm text-center">
        <div class="inline-flex p-4 rounded-2xl bg-emerald-50 text-4xl mb-3 shadow-inner">
          {{ currentStepInfo.icon }}
        </div>
        <h1 class="text-xl sm:text-2xl font-black text-slate-900">{{ currentStepInfo.title }}</h1>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">{{ currentStepInfo.desc }}</p>

        <!-- 狀態進度條 -->
        <div class="mt-8 relative max-w-md mx-auto">
          <div class="overflow-hidden h-2.5 mb-4 text-xs flex rounded-full bg-slate-100 shadow-inner">
            <div
              :style="{ width: `${(currentStepIndex / 3) * 100}%` }"
              class="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-emerald-500 transition-all duration-700 ease-out">
            </div>
          </div>

          <div class="flex justify-between text-[11px] sm:text-xs font-bold text-slate-400">
            <span :class="{ 'text-emerald-600': currentStepIndex >= 0 }">已下單</span>
            <span :class="{ 'text-emerald-600': currentStepIndex >= 1 }">店家接單</span>
            <span :class="{ 'text-emerald-600': currentStepIndex >= 2 }">外送中</span>
            <span :class="{ 'text-emerald-600': currentStepIndex >= 3 }">已送達</span>
          </div>
        </div>
      </div>

      <!-- 外送員即時資訊卡 (狀態到達配送中時顯示) -->
      <div 
        v-if="currentStepIndex >= 2" 
        class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm flex items-center justify-between gap-4 transition-all">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-2xl font-black text-emerald-700 shadow-sm">
            🛵
          </div>
          <div>
            <div class="font-black text-slate-900 text-sm sm:text-base">外送專員 林先生</div>
            <div class="text-xs text-slate-400 font-medium mt-0.5">Gogoro 黑色 · ABC-5678 (4.9 ★)</div>
          </div>
        </div>
        <button 
          class="px-4 py-2 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1" 
          @click="callDeliveryMan">
          <span>📞</span> <span>聯絡外送員</span>
        </button>
      </div>

      <!-- 訂單明細與外送地址摘要 -->
      <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-4">
        <div class="flex justify-between items-center border-b border-slate-100 pb-3">
          <div>
            <span class="text-[11px] text-slate-400 font-medium">訂單編號</span>
            <div class="font-mono font-black text-slate-800 text-sm sm:text-base">{{ order.orderNo }}</div>
          </div>
          <span class="text-xs px-3 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-full border border-emerald-100">
            {{ order.status }}
          </span>
        </div>

        <div class="text-xs sm:text-sm space-y-2.5 text-slate-600 font-medium">
          <div class="flex justify-between">
            <span class="text-slate-400">外送地址</span>
            <span class="text-slate-800 text-right">{{ order.deliveryAddress }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">聯絡電話</span>
            <span class="text-slate-800">{{ order.contactPhone }}</span>
          </div>
          <div v-if="order.note" class="flex justify-between">
            <span class="text-slate-400">訂單備註</span>
            <span class="text-slate-800 text-right">{{ order.note }}</span>
          </div>
        </div>

        <div class="border-t border-slate-100 pt-3 flex justify-between items-center">
          <span class="font-bold text-slate-700 text-xs sm:text-sm">實付總額</span>
          <span class="text-emerald-600 font-black text-lg sm:text-xl">${{ order.totalAmount }}</span>
        </div>
      </div>
    </main>
  </div>
</template>