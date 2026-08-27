<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getStores } from '../api/store';
import type { Store } from '../types';

const router = useRouter();

const categories = [
  { name: '全部', icon: '🍽️' },
  { name: '美式', icon: '🍔' },
  { name: '日式', icon: '🍜' },
  { name: '便當', icon: '🍱' },
  { name: '飲料', icon: '🧋' },
  { name: '炸雞', icon: '🍗' },
  { name: '甜點', icon: '🍰' },
];

const selectedCategory = ref('全部');
const keyword = ref('');
const stores = ref<Store[]>([]);
const loading = ref(false);

// 讀取是否有暫存的購物車
const cartItemCount = ref(0);

const fetchStores = async () => {
  loading.value = true;
  try {
    const res: any = await getStores({
      category: selectedCategory.value === '全部' ? undefined : selectedCategory.value,
      keyword: keyword.value.trim() || undefined,
    });
    stores.value = res.data?.content || res.data || res.content || [];
  } catch (error) {
    console.error('取得店家失敗:', error);
    stores.value = [];
  } finally {
    loading.value = false;
  }
};

const selectCategory = (cat: string) => {
  selectedCategory.value = cat;
  fetchStores();
};

const handleSearch = () => {
  fetchStores();
};

const resetFilter = () => {
  selectedCategory.value = '全部';
  keyword.value = '';
  fetchStores();
};

const goToStore = (id: number) => {
  router.push(`/store/${id}`);
};

const goToCheckout = () => {
  router.push('/checkout');
};

const checkCart = () => {
  const saved = localStorage.getItem('delivery_cart');
  if (saved) {
    try {
      const data = JSON.parse(saved);
      cartItemCount.value = (data.items || []).reduce((sum: number, item: any) => sum + item.quantity, 0);
    } catch {
      cartItemCount.value = 0;
    }
  } else {
    cartItemCount.value = 0;
  }
};

onMounted(() => {
  fetchStores();
  checkCart();
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 antialiased selection:bg-emerald-500 selection:text-white pb-20 sm:pb-12">
    <!-- 頂部導航列 (Mobile & Desktop RWD) -->
    <header class="bg-white border-b border-slate-200/80 sticky top-0 z-40 backdrop-blur-md bg-white/95 transition-all">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <!-- Logo & 地址選擇 -->
        <div class="flex items-center gap-3 shrink-0 cursor-pointer" @click="resetFilter">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white text-xl shadow-md shadow-emerald-500/20">
            🍔
          </div>
          <div class="hidden sm:block">
            <span class="font-black text-xl tracking-tight bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">FoodExpress</span>
            <div class="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <span>📍 台北市信義區</span>
              <span class="text-slate-300">•</span>
              <span class="text-emerald-600 font-semibold">外送到府</span>
            </div>
          </div>
        </div>

        <!-- 搜尋列 -->
        <div class="flex-1 max-w-xl">
          <div class="relative group">
            <input
              v-model="keyword"
              type="text"
              placeholder="搜尋餐廳、珍珠奶茶、炸雞..."
              class="w-full pl-10 pr-10 py-2.5 bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-emerald-500 rounded-full text-sm outline-none transition duration-200 shadow-inner group-focus-within:shadow-md group-focus-within:shadow-emerald-500/10"
              @keyup.enter="handleSearch"
            />
            <span class="absolute left-3.5 top-2.5 text-slate-400 text-sm">🔍</span>
            <button
              v-if="keyword"
              class="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs bg-slate-200 rounded-full w-5 h-5 flex items-center justify-center"
              @click="keyword = ''; handleSearch()">
              ✕
            </button>
          </div>
        </div>

        <!-- 搜尋按鈕 -->
        <button
          class="hidden sm:flex px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-sm font-bold rounded-full transition shadow-md shadow-emerald-600/20 items-center gap-1.5 shrink-0"
          @click="handleSearch">
          搜尋
        </button>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-6 space-y-6 sm:space-y-8">
      <!-- 頂部特惠橫幅 Banner (RWD) -->
      <div class="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white p-6 sm:p-8 shadow-xl shadow-emerald-950/5">
        <div class="relative z-10 max-w-md">
          <span class="bg-white/20 backdrop-blur-md text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">限時免運優惠</span>
          <h2 class="text-2xl sm:text-3xl font-black mt-2 leading-tight">今日精選午餐<br class="hidden sm:inline" />滿 $199 折 $30</h2>
          <p class="text-xs sm:text-sm text-emerald-100 mt-2">輸入優惠碼【DELICIOUS】即享外送費減免</p>
        </div>
        <div class="absolute -right-6 -bottom-10 sm:-bottom-6 text-7xl sm:text-9xl opacity-20 select-none">
          🍱
        </div>
      </div>

      <!-- 料理分類標籤 (水平滾動支援觸控) -->
      <div>
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-extrabold text-base sm:text-lg text-slate-900">料理分類</h3>
          <span class="text-xs text-slate-400 font-medium">左右滑動瀏覽</span>
        </div>
        <div class="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200">
          <button
            v-for="cat in categories"
            :key="cat.name"
            :class="[
              'px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 shadow-sm active:scale-95',
              selectedCategory === cat.name
                ? 'bg-slate-900 text-white shadow-slate-900/20 scale-[1.02]'
                : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            ]"
            @click="selectCategory(cat.name)">
            <span>{{ cat.icon }}</span>
            <span>{{ cat.name }}</span>
          </button>
        </div>
      </div>

      <!-- 餐廳列表區域 (RWD Grid: 1欄 -> 2欄 -> 3欄) -->
      <div>
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-extrabold text-base sm:text-lg text-slate-900">附近熱門餐廳</h3>
          <span class="text-xs text-slate-500 font-semibold">{{ stores.length }} 間餐廳上線中</span>
        </div>

        <!-- 載入中骨架屏 -->
        <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          <div v-for="i in 6" :key="i" class="bg-white rounded-3xl h-80 animate-pulse border border-slate-100"></div>
        </div>

        <!-- 查無結果 -->
        <div v-else-if="stores.length === 0" class="text-center py-20 bg-white rounded-3xl border border-slate-200/60 shadow-sm">
          <div class="text-6xl mb-3">🔍</div>
          <p class="text-slate-700 font-bold text-base">找不到相關的餐廳或美食</p>
          <p class="text-slate-400 text-xs mt-1">請試試其他關鍵字或切換分類篩選</p>
          <button
            class="mt-5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-full transition shadow-md shadow-emerald-600/20"
            @click="resetFilter">
            重設篩選條件
          </button>
        </div>

        <!-- 餐廳卡片列表 Grid -->
        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          <div
            v-for="store in stores"
            :key="store.id"
            class="bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-sm hover:shadow-xl hover:shadow-slate-200/60 hover:-translate-y-1 transition duration-300 flex flex-col cursor-pointer group"
            @click="goToStore(store.id)">
            
            <!-- 封面圖片與浮動徽章 -->
            <div class="h-48 w-full bg-slate-100 relative overflow-hidden">
              <img
                :src="store.imageUrl"
                :alt="store.name"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-500 ease-out"
                loading="lazy"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60"></div>
              
              <!-- 送達時間徽章 -->
              <div class="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-xl text-xs font-black text-slate-800 shadow-sm flex items-center gap-1">
                <span>⏱️</span>
                <span>{{ store.deliveryTime || '20-30 分鐘' }}</span>
              </div>

              <!-- 分類標籤 -->
              <div class="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider">
                {{ store.category }}
              </div>
            </div>

            <!-- 卡片內容 -->
            <div class="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <h4 class="font-extrabold text-slate-900 text-base sm:text-lg group-hover:text-emerald-600 transition truncate">
                    {{ store.name }}
                  </h4>
                  <!-- 評分 -->
                  <div class="flex items-center gap-1 bg-amber-50 text-amber-700 text-xs font-black px-2.5 py-1 rounded-xl shrink-0 border border-amber-200/50">
                    <span>★</span>
                    <span>{{ Number(store.rating || 4.5).toFixed(1) }}</span>
                  </div>
                </div>
              </div>

              <!-- 外送費與低消 -->
              <div class="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100 font-medium">
                <span class="flex items-center gap-1">
                  <span class="text-slate-400">外送費</span>
                  <span class="font-bold text-slate-800">${{ store.deliveryFee }}</span>
                </span>
                <span class="flex items-center gap-1">
                  <span class="text-slate-400">低消</span>
                  <span class="font-bold text-slate-800">${{ store.minOrderAmount }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 首頁浮動購物車快捷按鈕 (當有商品在購物車中時顯示) -->
    <button
      v-if="cartItemCount > 0"
      class="fixed bottom-6 right-6 z-40 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-2.5 transition border border-slate-700"
      @click="goToCheckout">
      <span class="text-lg">🛒</span>
      <span class="text-xs font-black">查看購物車</span>
      <span class="bg-emerald-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-black">
        {{ cartItemCount }}
      </span>
    </button>
  </div>
</template>