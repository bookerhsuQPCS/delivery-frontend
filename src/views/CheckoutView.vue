<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { createOrder } from '../api/order';

const router = useRouter();

const cart = ref<{
  storeId: number;
  storeName: string;
  deliveryFee: number;
  items: any[];
}>({
  storeId: 1,
  storeName: '',
  deliveryFee: 30,
  items: [],
});

const form = ref({
  userName: '許世明',
  contactPhone: '0912345678',
  deliveryAddress: '新北市汐止區新台五路一段',
  note: '',
});

// 付款方式狀態
const selectedPayment = ref<'LINE_PAY' | 'JKOPAY' | 'CREDIT_CARD' | 'CASH'>('LINE_PAY');
const submitting = ref(false);

// QRCode 彈窗狀態
const showQrModal = ref(false);
const qrCountdown = ref(30);
let qrTimer: any = null;
const pendingOrderNo = ref('');

// 信用卡表單
const creditCardForm = ref({
  cardNumber: '',
  expiry: '',
  cvc: '',
});

const linePayForm = ref({
  phone: '0912-345-678',
  usePoints: false,
  availablePoints: 85,
});

const jkopayForm = ref({
  account: '0912-345-678',
  useCoins: false,
  availableCoins: 50,
});

const cashForm = ref({
  needChange: false,
  changeFor: 1000,
});

const paymentMethods = [
  { id: 'LINE_PAY', name: 'LINE Pay', icon: '🟢', desc: 'LINE Pay 條碼 / 掃碼快速扣款' },
  { id: 'JKOPAY', name: '街口支付', icon: '🔴', desc: '街口 App 掃碼或帳戶折抵' },
  { id: 'CREDIT_CARD', name: '信用卡線上支付', icon: '💳', desc: '支援 Visa, Mastercard, JCB' },
  { id: 'CASH', name: '貨到現金付款', icon: '💵', desc: '外送員送達時當面付款' },
];

const itemsSubtotal = computed(() => {
  return cart.value.items.reduce((sum, item) => sum + item.subtotal, 0);
});

const finalTotal = computed(() => {
  if (cart.value.items.length === 0) return 0;
  let total = itemsSubtotal.value + (cart.value.deliveryFee || 0);

  if (selectedPayment.value === 'LINE_PAY' && linePayForm.value.usePoints) {
    total = Math.max(0, total - linePayForm.value.availablePoints);
  } else if (selectedPayment.value === 'JKOPAY' && jkopayForm.value.useCoins) {
    total = Math.max(0, total - jkopayForm.value.availableCoins);
  }

  return total;
});

const increaseQty = (index: number) => {
  const item = cart.value.items[index];
  item.quantity++;
  item.subtotal = item.unitPrice * item.quantity;
  saveCart();
};

const decreaseQty = (index: number) => {
  const item = cart.value.items[index];
  if (item.quantity > 1) {
    item.quantity--;
    item.subtotal = item.unitPrice * item.quantity;
    saveCart();
  } else {
    removeItem(index);
  }
};

const removeItem = (index: number) => {
  cart.value.items.splice(index, 1);
  saveCart();
};

const saveCart = () => {
  localStorage.setItem('delivery_cart', JSON.stringify(cart.value));
};

const submitOrder = async () => {
  if (!form.value.deliveryAddress.trim() || !form.value.contactPhone.trim()) {
    alert('請填寫完整的外送地址與聯絡電話');
    return;
  }

  if (selectedPayment.value === 'CREDIT_CARD') {
    if (!creditCardForm.value.cardNumber || !creditCardForm.value.expiry || !creditCardForm.value.cvc) {
      alert('請填寫完整的信用卡卡號、有效期限與安全碼');
      return;
    }
  }

  submitting.value = true;
  try {
    const payload = {
      userId: 1,
      storeId: cart.value.storeId,
      deliveryAddress: form.value.deliveryAddress,
      contactPhone: form.value.contactPhone,
      note: form.value.note,
      paymentMethod: selectedPayment.value,
      totalAmount: finalTotal.value,
      items: cart.value.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedOptionItemIds: i.selectedOptionIds || [],
      })),
    };

    const res = await createOrder(payload);
    pendingOrderNo.value = res.data.orderNo;

    // 若為 LINE Pay 或 街口支付：開啟彈窗（先不清空購物車，防止畫面被空購物車覆蓋）
    if (selectedPayment.value === 'LINE_PAY' || selectedPayment.value === 'JKOPAY') {
      showQrModal.value = true;
      qrCountdown.value = 30;
      if (qrTimer) clearInterval(qrTimer);
      qrTimer = setInterval(() => {
        if (qrCountdown.value > 0) {
          qrCountdown.value--;
        } else {
          clearInterval(qrTimer);
        }
      }, 1000);
      return;
    }

    // 信用卡或現金直接導向追蹤頁，並清空本地購物車
    localStorage.removeItem('delivery_cart');
    cart.value.items = [];
    router.replace(`/order/${res.data.orderNo}`);
  } catch (error) {
    console.error('下單失敗:', error);
    alert('下單失敗，請稍後再試');
  } finally {
    submitting.value = false;
  }
};

const completeQrPayment = () => {
  if (qrTimer) clearInterval(qrTimer);
  showQrModal.value = false;
  
  // 掃碼確認完成後清空購物車並跳轉
  localStorage.removeItem('delivery_cart');
  cart.value.items = [];
  router.replace(`/order/${pendingOrderNo.value}`);
};

onMounted(() => {
  const saved = localStorage.getItem('delivery_cart');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      cart.value = parsed;
      if (!parsed.items || parsed.items.length === 0) {
        router.replace('/');
      }
    } catch {
      router.replace('/');
    }
  } else {
    router.replace('/');
  }
});

onUnmounted(() => {
  if (qrTimer) clearInterval(qrTimer);
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 antialiased pb-20">
    <header class="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
      <div class="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <button class="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition" @click="$router.push('/')">
          ← 回首頁
        </button>
        <span class="font-extrabold text-slate-800 text-sm sm:text-base">確認訂單與付款</span>
        <div class="w-16"></div>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-4 mt-6">
      <div v-if="cart.items.length === 0" class="bg-white rounded-3xl p-12 text-center border border-slate-200/70 shadow-sm max-w-md mx-auto">
        <div class="text-6xl mb-3">🛒</div>
        <h3 class="font-extrabold text-slate-800 text-base">購物車目前是空的</h3>
        <p class="text-xs text-slate-400 mt-1">選點美味餐點再來結帳吧！</p>
        <button 
          class="mt-5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full transition shadow-md shadow-emerald-600/20 text-xs" 
          @click="$router.push('/')">
          挑選美食去
        </button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- 左側順序：1. 餐點明細 ➔ 2. 外送地址 ➔ 3. 付款方式 -->
        <div class="md:col-span-2 space-y-6">
          
          <!-- 1. 餐點品項列表 (最上方) -->
          <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-3">
            <h2 class="text-base font-black text-slate-900 pb-2 border-b border-slate-100 flex justify-between items-center">
              <span>{{ cart.storeName || '訂單餐點' }}</span>
              <span class="text-xs text-slate-400 font-normal">共 {{ cart.items.length }} 樣商品</span>
            </h2>

            <div class="divide-y divide-slate-100">
              <div v-for="(item, index) in cart.items" :key="index" class="py-3 flex items-center justify-between gap-3">
                <div class="flex-1">
                  <div class="font-bold text-xs sm:text-sm text-slate-800">{{ item.productName }}</div>
                  <div class="text-xs text-emerald-600 font-bold mt-0.5">${{ item.unitPrice }} / 份</div>
                </div>

                <div class="flex items-center gap-3">
                  <div class="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                    <button class="px-2 py-1 text-slate-500 hover:bg-slate-50 text-xs font-bold" @click="decreaseQty(index)">-</button>
                    <span class="px-2.5 py-1 text-xs font-bold">{{ item.quantity }}</span>
                    <button class="px-2 py-1 text-slate-500 hover:bg-slate-50 text-xs font-bold" @click="increaseQty(index)">+</button>
                  </div>
                  <div class="font-black text-xs sm:text-sm text-slate-900 w-14 text-right">${{ item.subtotal }}</div>
                  <button class="text-slate-300 hover:text-red-500 text-xs p-1" @click="removeItem(index)">✕</button>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. 外送詳細資訊 (中間) -->
          <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-4">
            <h2 class="text-base font-black text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <span>📍</span> <span>外送詳細資訊</span>
            </h2>
            
            <div class="space-y-3">
              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">外送地址 *</label>
                <input
                  v-model="form.deliveryAddress"
                  type="text"
                  placeholder="例如：台北市信義區市府路 1 號"
                  class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">聯絡電話 *</label>
                  <input
                    v-model="form.contactPhone"
                    type="tel"
                    placeholder="例如：0912-345-678"
                    class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">訂購人姓名</label>
                  <input
                    v-model="form.userName"
                    type="text"
                    placeholder="例如：許先生"
                    class="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">給外送員 / 店家的備註</label>
                <input
                  v-model="form.note"
                  type="text"
                  placeholder="例如：餐點放門口即可、不用附免洗餐具..."
                  class="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          </div>

          <!-- 3. 付款方式 (最下方) -->
          <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-4">
            <h2 class="text-base font-black text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <span>💳</span> <span>選擇付款方式</span>
            </h2>

            <div class="space-y-3">
              <div
                v-for="method in paymentMethods"
                :key="method.id"
                class="rounded-2xl border transition-all overflow-hidden"
                :class="selectedPayment === method.id ? 'border-emerald-500 bg-emerald-50/10 shadow-sm' : 'border-slate-200/70 hover:border-slate-300'">
                
                <label class="flex items-center justify-between p-4 cursor-pointer">
                  <div class="flex items-center gap-3.5">
                    <span class="text-2xl">{{ method.icon }}</span>
                    <div>
                      <div class="font-bold text-sm text-slate-900">{{ method.name }}</div>
                      <div class="text-xs text-slate-400 mt-0.5">{{ method.desc }}</div>
                    </div>
                  </div>
                  <input
                    v-model="selectedPayment"
                    type="radio"
                    name="paymentMethod"
                    :value="method.id"
                    class="accent-emerald-600 w-4 h-4"
                  />
                </label>

                <!-- LINE Pay 設定 -->
                <div v-if="selectedPayment === 'LINE_PAY' && method.id === 'LINE_PAY'" class="p-4 bg-white border-t border-emerald-100 space-y-3">
                  <div class="flex items-center justify-between text-xs sm:text-sm">
                    <span class="text-slate-500">綁定帳號</span>
                    <span class="font-bold text-slate-800">{{ linePayForm.phone }}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs sm:text-sm pt-2 border-t border-slate-50">
                    <div>
                      <div class="font-bold text-slate-800">使用 LINE POINTS 折抵</div>
                      <div class="text-[11px] text-slate-400">現有 {{ linePayForm.availablePoints }} 點 (最高折抵 ${{ linePayForm.availablePoints }})</div>
                    </div>
                    <input
                      v-model="linePayForm.usePoints"
                      type="checkbox"
                      class="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                    />
                  </div>
                </div>

                <!-- 街口支付 設定 -->
                <div v-if="selectedPayment === 'JKOPAY' && method.id === 'JKOPAY'" class="p-4 bg-white border-t border-emerald-100 space-y-3">
                  <div class="flex items-center justify-between text-xs sm:text-sm">
                    <span class="text-slate-500">街口帳號</span>
                    <span class="font-bold text-slate-800">{{ jkopayForm.account }}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs sm:text-sm pt-2 border-t border-slate-50">
                    <div>
                      <div class="font-bold text-slate-800">使用街口幣折抵</div>
                      <div class="text-[11px] text-slate-400">現有 {{ jkopayForm.availableCoins }} 元街口幣</div>
                    </div>
                    <input
                      v-model="jkopayForm.useCoins"
                      type="checkbox"
                      class="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                    />
                  </div>
                </div>

                <!-- 信用卡 表單 -->
                <div v-if="selectedPayment === 'CREDIT_CARD' && method.id === 'CREDIT_CARD'" class="p-4 bg-white border-t border-emerald-100 space-y-3">
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">卡號</label>
                    <input
                      v-model="creditCardForm.cardNumber"
                      type="text"
                      maxlength="19"
                      placeholder="4123 4567 8901 2345"
                      class="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 font-mono transition"
                    />
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-bold text-slate-600 mb-1">有效期限</label>
                      <input
                        v-model="creditCardForm.expiry"
                        type="text"
                        maxlength="5"
                        placeholder="MM/YY"
                        class="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 font-mono transition"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-600 mb-1">安全碼 (CVC)</label>
                      <input
                        v-model="creditCardForm.cvc"
                        type="password"
                        maxlength="3"
                        placeholder="123"
                        class="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:border-emerald-500 font-mono transition"
                      />
                    </div>
                  </div>
                </div>

                <!-- 現金找零 -->
                <div v-if="selectedPayment === 'CASH' && method.id === 'CASH'" class="p-4 bg-white border-t border-emerald-100 space-y-3">
                  <div class="flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <div class="font-bold text-slate-800">需要外送員找零</div>
                      <div class="text-[11px] text-slate-400">外送員送達時當面收款</div>
                    </div>
                    <input
                      v-model="cashForm.needChange"
                      type="checkbox"
                      class="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                    />
                  </div>

                  <div v-if="cashForm.needChange" class="pt-2 border-t border-slate-50 flex items-center gap-3">
                    <span class="text-xs text-slate-500 shrink-0">持大鈔面額：</span>
                    <select
                      v-model="cashForm.changeFor"
                      class="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none">
                      <option :value="500">$500 元紙鈔</option>
                      <option :value="1000">$1000 元紙鈔</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- 右側：費用明細與下單按鈕 -->
        <div class="md:col-span-1">
          <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm sticky top-20 space-y-4">
            <h3 class="font-black text-slate-900 text-sm sm:text-base border-b border-slate-100 pb-2">費用明細</h3>

            <div class="space-y-2 text-xs sm:text-sm text-slate-600 font-medium">
              <div class="flex justify-between">
                <span>餐點小計</span>
                <span class="font-bold text-slate-800">${{ itemsSubtotal }}</span>
              </div>
              <div class="flex justify-between">
                <span>外送服務費</span>
                <span class="font-bold text-slate-800">${{ cart.deliveryFee || 0 }}</span>
              </div>
              <div v-if="finalTotal < (itemsSubtotal + (cart.deliveryFee || 0))" class="flex justify-between text-emerald-600 font-bold">
                <span>點數/街口幣折抵</span>
                <span>-${{ (itemsSubtotal + (cart.deliveryFee || 0)) - finalTotal }}</span>
              </div>
              <div class="border-t border-slate-100 pt-3 flex justify-between items-center">
                <span class="font-black text-slate-900">實付金額</span>
                <span class="text-xl font-black text-emerald-600">${{ finalTotal }}</span>
              </div>
            </div>

            <!-- 下單按鈕 -->
            <button
              :disabled="submitting || cart.items.length === 0"
              class="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 disabled:bg-slate-300 text-white font-black rounded-2xl shadow-lg shadow-emerald-600/20 transition text-xs sm:text-sm flex items-center justify-center"
              @click="submitOrder">
              <span v-if="submitting">送出訂單中...</span>
              <span v-else-if="selectedPayment === 'LINE_PAY'">LINE Pay 掃碼付款 (${{ finalTotal }})</span>
              <span v-else-if="selectedPayment === 'JKOPAY'">街口支付 掃碼付款 (${{ finalTotal }})</span>
              <span v-else>立即下單 (${{ finalTotal }})</span>
            </button>
          </div>
        </div>
      </div>
    </main>

    <!-- QRCode 掃碼彈窗 (LINE Pay / 街口支付) -->
    <div v-if="showQrModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div class="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
          <span class="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
            <span>{{ selectedPayment === 'LINE_PAY' ? '🟢 LINE Pay' : '🔴 街口支付' }}</span>
            <span>掃碼付款</span>
          </span>
          <button class="text-slate-400 hover:text-slate-600 text-sm" @click="showQrModal = false">✕</button>
        </div>

        <div class="py-2 flex flex-col items-center">
          <div class="p-4 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner flex items-center justify-center w-52 h-52">
            <!-- 本地 SVG QRCode -->
            <svg 
              :class="selectedPayment === 'LINE_PAY' ? 'text-emerald-700' : 'text-red-600'" 
              class="w-full h-full" 
              viewBox="0 0 24 24" 
              fill="currentColor">
              <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14-2h4v2h-4v-2zm-4 0h2v4h-2v-4zm2 4h2v4h-2v-4zm2 2h4v2h-4v-2zm0-4h2v2h-2v-2zM5 5h2v2H5V5zm12 0h2v2h-2V5zM5 17h2v2H5v-2z"/>
            </svg>
          </div>
          <div class="text-xs text-slate-500 mt-3 font-medium">請使用 {{ selectedPayment === 'LINE_PAY' ? 'LINE Pay' : '街口' }} App 掃描</div>
          <div class="text-xl font-black text-emerald-600 mt-1">${{ finalTotal }}</div>
          <div class="text-[11px] text-amber-600 font-bold bg-amber-50 px-2.5 py-1 rounded-full mt-2">
            條碼有效時間剩餘 {{ qrCountdown }} 秒
          </div>
        </div>

        <!-- 模擬完成扣款並跳轉 -->
        <button
          class="w-full py-3.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold rounded-xl text-xs transition shadow-md"
          @click="completeQrPayment">
          已完成掃碼支付 (進入訂單追蹤)
        </button>
      </div>
    </div>
  </div>
</template>