<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getOrderByOrderNo } from '../api/order';

const route = useRoute();
const router = useRouter();
const orderNo = String(route.params.orderNo);

const order = ref<any>(null);
const loading = ref(true);
const selectedPayment = ref<'LINE_PAY' | 'JKOPAY' | 'CREDIT_CARD' | 'CASH'>('LINE_PAY');
const paying = ref(false);

// 頁面步驟：'SELECT' (選擇方式) | 'QR_PAY' (QRCode 掃碼頁)
const currentStep = ref<'SELECT' | 'QR_PAY'>('SELECT');
const qrCountdown = ref(60);
let qrTimer: any = null;

// 表單狀態
const creditCardForm = ref({
  cardNumber: '',
  expiry: '',
  cvc: '',
  holderName: '許世明',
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

const loadOrderInfo = async () => {
  loading.value = true;
  try {
    const res = await getOrderByOrderNo(orderNo);
    order.value = res.data;

    if (order.value && order.value.status && order.value.status !== 'PENDING' && order.value.status !== 'UNPAID') {
      router.replace(`/order/${orderNo}`);
    }
  } catch (err) {
    console.error('載入訂單失敗:', err);
    router.replace('/');
  } finally {
    loading.value = false;
  }
};

const calculatedTotal = computed(() => {
  if (!order.value) return 0;
  let total = order.value.totalAmount;

  if (selectedPayment.value === 'LINE_PAY' && linePayForm.value.usePoints) {
    total = Math.max(0, total - linePayForm.value.availablePoints);
  } else if (selectedPayment.value === 'JKOPAY' && jkopayForm.value.useCoins) {
    total = Math.max(0, total - jkopayForm.value.availableCoins);
  }

  return total;
});

const startQrCountdown = () => {
  qrCountdown.value = 60;
  if (qrTimer) clearInterval(qrTimer);
  qrTimer = setInterval(() => {
    if (qrCountdown.value > 0) {
      qrCountdown.value--;
    } else {
      clearInterval(qrTimer);
    }
  }, 1000);
};

const handlePayment = async () => {
  // 若為 LINE Pay 或街口支付，切換至 QR Code 支付畫面
  if (selectedPayment.value === 'LINE_PAY' || selectedPayment.value === 'JKOPAY') {
    currentStep.value = 'QR_PAY';
    startQrCountdown();
    return;
  }

  // 信用卡基礎欄位檢查
  if (selectedPayment.value === 'CREDIT_CARD') {
    if (!creditCardForm.value.cardNumber || !creditCardForm.value.expiry || !creditCardForm.value.cvc) {
      alert('請填寫完整的信用卡卡號、到期日與安全碼');
      return;
    }
  }

  paying.value = true;
  await new Promise((resolve) => setTimeout(resolve, 800));
  paying.value = false;

  if (order.value) order.value.status = 'PAID';
  router.replace(`/order/${orderNo}`);
};

// 模擬掃碼扣款完成
const completeQrPayment = () => {
  if (qrTimer) clearInterval(qrTimer);
  if (order.value) order.value.status = 'PAID';
  router.replace(`/order/${orderNo}`);
};

onMounted(() => {
  loadOrderInfo();
});

onUnmounted(() => {
  if (qrTimer) clearInterval(qrTimer);
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 antialiased pb-16">
    <!-- 頂部導航 -->
    <header class="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
      <div class="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
        <button 
          v-if="currentStep === 'SELECT'"
          class="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition" 
          @click="$router.push('/')">
          ← 回首頁
        </button>
        <button 
          v-else
          class="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 transition" 
          @click="currentStep = 'SELECT'">
          ← 重新選擇付款方式
        </button>
        <span class="font-extrabold text-slate-800 text-sm sm:text-base">
          {{ currentStep === 'SELECT' ? '選擇付款方式' : '掃碼付款' }}
        </span>
        <div class="w-12"></div>
      </div>
    </header>

    <div v-if="loading" class="max-w-xl mx-auto px-4 mt-8">
      <div class="bg-white rounded-3xl h-64 animate-pulse border border-slate-100"></div>
    </div>

    <!-- 步驟一：選擇付款方式 -->
    <main v-else-if="order && currentStep === 'SELECT'" class="max-w-xl mx-auto px-4 mt-6 space-y-6">
      <div class="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-6 rounded-3xl shadow-lg shadow-emerald-900/10 text-center">
        <div class="text-xs font-medium text-emerald-100">訂單編號：{{ order.orderNo }}</div>
        <div class="text-3xl sm:text-4xl font-black mt-2">${{ calculatedTotal }}</div>
        <div class="text-xs text-emerald-100 mt-1">
          <span v-if="calculatedTotal < order.totalAmount" class="line-through opacity-75 mr-1">${{ order.totalAmount }}</span>
          <span>包含餐點小計與外送服務費</span>
        </div>
      </div>

      <div class="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-4">
        <h2 class="text-sm font-black text-slate-900 pb-2 border-b border-slate-100">請選擇付款管道</h2>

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

            <!-- LINE Pay 細節 -->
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

            <!-- 街口支付 細節 -->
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

            <!-- 現金 找零 -->
            <div v-if="selectedPayment === 'CASH' && method.id === 'CASH'" class="p-4 bg-white border-t border-emerald-100 space-y-3">
              <div class="flex items-center justify-between text-xs sm:text-sm">
                <div>
                  <div class="font-bold text-slate-800">需要外送員找零</div>
                  <div class="text-[11px] text-slate-400">勾選後外送員將預先備妥零錢</div>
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

      <button
        :disabled="paying"
        class="w-full py-4 bg-emerald-600 hover:bg-emerald-700 active:scale-98 disabled:bg-slate-300 text-white font-black rounded-2xl shadow-xl shadow-emerald-600/20 transition text-sm flex items-center justify-center gap-2"
        @click="handlePayment">
        <span v-if="paying">正在處理交易授權...</span>
        <span v-else-if="selectedPayment === 'LINE_PAY'">前往 LINE Pay 掃碼支付 (${{ calculatedTotal }})</span>
        <span v-else-if="selectedPayment === 'JKOPAY'">前往 街口支付 掃碼支付 (${{ calculatedTotal }})</span>
        <span v-else>確認支付 ${{ calculatedTotal }}</span>
      </button>
    </main>

    <!-- 步驟二：全畫面專屬 QRCode 掃碼頁面 -->
    <main v-else-if="order && currentStep === 'QR_PAY'" class="max-w-md mx-auto px-4 mt-6 space-y-6">
      <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center space-y-5">
        <!-- 品牌徽章 -->
        <div
class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-extrabold"
             :class="selectedPayment === 'LINE_PAY' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'">
          <span>{{ selectedPayment === 'LINE_PAY' ? '🟢 LINE Pay 官方快捷扣款' : '🔴 街口支付 行動條碼收款' }}</span>
        </div>

        <!-- 應付金額 -->
        <div>
          <div class="text-xs text-slate-400 font-medium">訂單編號：{{ order.orderNo }}</div>
          <div class="text-3xl sm:text-4xl font-black text-slate-900 mt-1">${{ calculatedTotal }}</div>
        </div>

        <!-- 一維條碼模擬 (Barcode) -->
        <div class="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col items-center">
          <div class="h-10 w-48 bg-slate-800 flex items-center justify-between px-2 text-[8px] text-white font-mono tracking-widest overflow-hidden opacity-90">
            ||||| | |||| ||| || ||||| ||| | |||
          </div>
          <div class="font-mono text-[10px] text-slate-400 mt-1 tracking-wider">9801-4458-9921</div>
        </div>

        <!-- 二維 QRCode 區塊 (含動態掃描雷射光) -->
        <div class="relative w-56 h-56 mx-auto bg-white p-4 rounded-3xl border-2 border-slate-200 shadow-inner flex items-center justify-center overflow-hidden">
          <svg 
            :class="selectedPayment === 'LINE_PAY' ? 'text-emerald-700' : 'text-red-600'" 
            class="w-full h-full" 
            viewBox="0 0 24 24" 
            fill="currentColor">
            <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14-2h4v2h-4v-2zm-4 0h2v4h-2v-4zm2 4h2v4h-2v-4zm2 2h4v2h-4v-2zm0-4h2v2h-2v-2zM5 5h2v2H5V5zm12 0h2v2h-2V5zM5 17h2v2H5v-2z"/>
          </svg>
          
          <!-- 掃描光效動畫 -->
          <div class="absolute inset-x-4 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-bounce opacity-80"></div>
        </div>

        <div class="space-y-1">
          <div class="text-xs font-bold text-slate-700">請開啟手機 {{ selectedPayment === 'LINE_PAY' ? 'LINE' : '街口' }} App 掃描</div>
          <div class="text-[11px] text-amber-600 font-semibold">付款有效倒數：{{ qrCountdown }} 秒</div>
        </div>

        <!-- 模擬扣款完成按鈕 -->
        <button
          class="w-full py-3.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-black rounded-2xl text-xs sm:text-sm transition shadow-lg shadow-slate-900/20"
          @click="completeQrPayment">
          已完成手機扣款 (模擬完成)
        </button>
      </div>
    </main>
  </div>
</template>