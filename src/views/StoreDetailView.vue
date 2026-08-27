<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getStoreMenus } from '../api/store';
import type { StoreDetailResponse, Product } from '../types';

const route = useRoute();
const router = useRouter();

const store = ref<StoreDetailResponse | null>(null);
const loading = ref(true);

const selectedProduct = ref<Product | null>(null);
const selectedOptions = ref<Record<number, number>>({});
const modalQuantity = ref(1);
const cartItems = ref<any[]>([]);

const loadStoreMenu = async () => {
  loading.value = true;
  try {
    const storeId = Number(route.params.id) || 1;
    const res = await getStoreMenus(storeId);
    store.value = res.data;
  } catch (err) {
    console.error('載入店家菜單失敗:', err);
  } finally {
    loading.value = false;
  }
};

const openProductModal = (product: Product) => {
  selectedProduct.value = product;
  modalQuantity.value = 1;
  selectedOptions.value = {};

  if (product.optionGroups) {
    product.optionGroups.forEach((group) => {
      if (group.isRequired && group.items.length > 0) {
        selectedOptions.value[group.id] = group.items[0].id;
      }
    });
  }
};

const modalTotalPrice = computed(() => {
  if (!selectedProduct.value) return 0;
  let extra = 0;
  if (selectedProduct.value.optionGroups) {
    selectedProduct.value.optionGroups.forEach((g) => {
      const selectedId = selectedOptions.value[g.id];
      if (selectedId) {
        const item = g.items.find((i) => i.id === selectedId);
        if (item) extra += item.extraPrice;
      }
    });
  }
  return (selectedProduct.value.price + extra) * modalQuantity.value;
});

const addToCart = () => {
  if (!selectedProduct.value || !store.value) return;

  const item = {
    productId: selectedProduct.value.id,
    productName: selectedProduct.value.name,
    unitPrice: selectedProduct.value.price,
    quantity: modalQuantity.value,
    selectedOptionIds: Object.values(selectedOptions.value),
    subtotal: modalTotalPrice.value,
  };

  cartItems.value.push(item);
  localStorage.setItem('delivery_cart', JSON.stringify({
    storeId: store.value.id,
    storeName: store.value.name,
    deliveryFee: store.value.deliveryFee,
    items: cartItems.value
  }));

  selectedProduct.value = null;
};

const cartTotalCount = computed(() => cartItems.value.reduce((sum, item) => sum + item.quantity, 0));
const cartTotalPrice = computed(() => {
  const fee = store.value?.deliveryFee || 0;
  const itemsSum = cartItems.value.reduce((sum, item) => sum + item.subtotal, 0);
  return itemsSum + fee;
});

const goToCheckout = () => {
  router.push('/checkout');
};

onMounted(() => {
  loadStoreMenu();
  const savedCart = localStorage.getItem('delivery_cart');
  if (savedCart) {
    try {
      cartItems.value = JSON.parse(savedCart).items || [];
    } catch {}
  }
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 antialiased pb-28">
    <!-- 頂部導航 -->
    <header class="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
      <div class="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <button 
          class="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition" 
          @click="$router.push('/')">
          <span>←</span> <span>返回餐廳列表</span>
        </button>
        <span class="font-extrabold text-slate-800 truncate max-w-xs sm:max-w-md text-sm sm:text-base">
          {{ store?.name || '餐廳菜單' }}
        </span>
        <div class="w-16"></div>
      </div>
    </header>

    <div v-if="loading" class="max-w-5xl mx-auto px-4 mt-8">
      <div class="bg-white rounded-3xl h-64 animate-pulse border border-slate-100"></div>
    </div>

    <main v-else-if="store" class="max-w-5xl mx-auto px-4 mt-4 sm:mt-6 space-y-6">
      <!-- 店家資訊橫幅 -->
      <div class="bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-sm">
        <div class="h-48 sm:h-64 w-full bg-slate-100 relative">
          <img :src="store.imageUrl" :alt="store.name" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
          <div class="absolute bottom-4 left-4 sm:left-6 text-white">
            <span class="bg-emerald-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider">
              {{ store.category }}
            </span>
            <h1 class="text-2xl sm:text-3xl font-black mt-1">{{ store.name }}</h1>
          </div>
        </div>
        
        <div class="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-slate-600">
          <div class="flex items-center gap-4 sm:gap-6">
            <span class="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/50">
              ★ {{ store.rating }}
            </span>
            <span>⏱️ 預估 <strong>{{ store.deliveryTime || '15-25 分鐘' }}</strong></span>
            <span>🛵 外送費 <strong>${{ store.deliveryFee }}</strong></span>
            <span>💰 低消 <strong>${{ store.minOrderAmount }}</strong></span>
          </div>
        </div>
      </div>

      <!-- 菜單列表 -->
      <div class="space-y-6">
        <div 
          v-for="cat in store.categories" 
          :key="cat.id" 
          class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm">
          <div class="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <h2 class="text-base sm:text-lg font-black text-slate-900">{{ cat.name }}</h2>
            <span class="text-xs text-slate-400 font-medium">共 {{ cat.products?.length || 0 }} 樣</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              v-for="product in cat.products"
              :key="product.id"
              class="flex justify-between items-stretch p-4 rounded-2xl border border-slate-150 hover:border-emerald-500 hover:shadow-lg hover:shadow-slate-200/50 transition duration-200 cursor-pointer bg-white group relative"
              @click="openProductModal(product)">
              
              <!-- 左側：品名、描述、價格與按鈕 -->
              <div class="flex-1 pr-4 flex flex-col justify-between">
                <div>
                  <h3 class="font-bold text-slate-900 group-hover:text-emerald-600 transition text-sm sm:text-base">
                    {{ product.name }}
                  </h3>
                  <p class="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {{ product.description }}
                  </p>
                </div>
                
                <div class="flex items-center justify-between mt-4">
                  <span class="text-base sm:text-lg font-black text-emerald-600">
                    ${{ product.price }}
                  </span>
                  
                  <!-- 加入購物車按鈕 -->
                  <button 
                    type="button"
                    class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm"
                    @click.stop="openProductModal(product)">
                    <span>＋</span>
                    <span>加到購物車</span>
                  </button>
                </div>
              </div>

              <!-- 右側商品圖 -->
              <div class="w-24 h-24 sm:w-28 sm:h-28 bg-slate-100 rounded-2xl overflow-hidden shrink-0 self-center">
                <img :src="product.imageUrl" :alt="product.name" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 客製化彈窗 Modal -->
    <div v-if="selectedProduct" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div class="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div class="relative h-44 sm:h-52 bg-slate-100 shrink-0">
          <img :src="selectedProduct.imageUrl" class="w-full h-full object-cover" />
          <button 
            class="absolute top-3 right-3 bg-black/50 hover:bg-black/70 text-white rounded-full w-8 h-8 flex items-center justify-center text-xs backdrop-blur-md transition" 
            @click="selectedProduct = null">
            ✕
          </button>
        </div>

        <div class="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-slate-900">{{ selectedProduct.name }}</h2>
            <p class="text-xs text-slate-500 mt-1 leading-relaxed">{{ selectedProduct.description }}</p>
            <div class="text-lg font-black text-emerald-600 mt-2">${{ selectedProduct.price }}</div>
          </div>

          <!-- 客製化選項群組 -->
          <div v-for="group in selectedProduct.optionGroups" :key="group.id" class="pt-4 border-t border-slate-100">
            <div class="flex items-center justify-between mb-2">
              <span class="font-bold text-xs sm:text-sm text-slate-800">{{ group.name }}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider" :class="group.isRequired ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'">
                {{ group.isRequired ? '必選' : '可選' }}
              </span>
            </div>

            <div class="space-y-2">
              <label
                v-for="item in group.items"
                :key="item.id"
                class="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 hover:border-emerald-500 hover:bg-emerald-50/20 cursor-pointer text-xs sm:text-sm transition">
                <div class="flex items-center gap-2.5">
                  <input
                    v-model="selectedOptions[group.id]"
                    type="radio"
                    :name="`group-${group.id}`"
                    :value="item.id"
                    class="accent-emerald-600 w-4 h-4"
                  />
                  <span class="font-medium text-slate-700">{{ item.name }}</span>
                </div>
                <span class="text-xs text-slate-400 font-semibold">{{ item.extraPrice > 0 ? `+$${item.extraPrice}` : '免費' }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- 彈窗底部按鈕 -->
        <div class="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between bg-slate-50/80 gap-3">
          <div class="flex items-center border border-slate-200 bg-white rounded-xl shadow-sm">
            <button class="px-3.5 py-1.5 font-bold text-slate-500 hover:bg-slate-50 transition" @click="modalQuantity > 1 && modalQuantity--">-</button>
            <span class="px-3 py-1.5 font-bold text-sm">{{ modalQuantity }}</span>
            <button class="px-3.5 py-1.5 font-bold text-slate-500 hover:bg-slate-50 transition" @click="modalQuantity++">+</button>
          </div>
          <button
            class="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-extrabold rounded-xl shadow-md shadow-emerald-600/20 transition text-xs sm:text-sm"
            @click="addToCart">
            加入購物車 · ${{ modalTotalPrice }}
          </button>
        </div>
      </div>
    </div>

    <!-- 底部購物車浮動列 -->
    <div v-if="cartItems.length > 0" class="fixed bottom-0 inset-x-0 z-40 p-4 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl">
      <div class="max-w-5xl mx-auto flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="relative bg-slate-900 text-white p-2.5 rounded-2xl text-lg shadow-md shadow-slate-900/10">
            🛒
            <span class="absolute -top-1 -right-1 bg-emerald-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-black">
              {{ cartTotalCount }}
            </span>
          </div>
          <div>
            <div class="text-[11px] text-slate-400 font-medium">預估結帳金額</div>
            <div class="text-base sm:text-lg font-black text-slate-900">${{ cartTotalPrice }}</div>
          </div>
        </div>

        <button
          class="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black rounded-2xl shadow-lg shadow-emerald-600/20 transition text-xs sm:text-sm flex items-center gap-1.5"
          @click="goToCheckout">
          前往結帳 ➔
        </button>
      </div>
    </div>
  </div>
</template>