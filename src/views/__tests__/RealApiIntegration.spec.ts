import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import HomeView from '../HomeView.vue';
import StoreDetailView from '../StoreDetailView.vue';
import CheckoutView from '../CheckoutView.vue';
import OrderStatusView from '../OrderStatusView.vue';

const mockPush = vi.fn();
const mockReplace = vi.fn();
let activeRouteParams: any = { id: '1', orderNo: '' };

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: activeRouteParams }),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

describe('第三階段：對接 json-server 真實 HTTP 整合測試', () => {
  let createdOrderNo = '';

  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
    mockReplace.mockClear();
    vi.spyOn(globalThis, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. [GET /stores] 首頁能從 json-server 取得店家真實清單', async () => {
    const wrapper = mount(HomeView, {
      global: { mocks: { $router: { push: mockPush } } },
    });

    // 使用 vi.waitFor 等待真實 HTTP 網路封包返回
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain('胖老爹 美式炸雞專賣');
        expect(wrapper.text()).toContain('一蘭拉麵');
      },
      { timeout: 3000, interval: 50 },
    );
  });

  it('2. [GET /stores/1] 店家頁能從 json-server 讀取菜單並加入購物車', async () => {
    activeRouteParams = { id: '1' };
    const wrapper = mount(StoreDetailView, {
      global: { mocks: { $router: { push: mockPush } } },
    });

    // 等待菜單從 API 載入完成
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain('無骨雞腿排 (2入)');
      },
      { timeout: 3000, interval: 50 },
    );

    // 點開 Modal 加入購物車
    const addBtn = wrapper.find('button.bg-emerald-50');
    await addBtn.trigger('click');
    await flushPromises();

    const confirmBtn = wrapper.findAll('button').find((b) => b.text().includes('加入購物車 ·'));
    await confirmBtn!.trigger('click');
    await flushPromises();

    // 驗證購物車存入 localStorage
    const savedCart = JSON.parse(localStorage.getItem('delivery_cart') || '{}');
    expect(savedCart.storeId).toBe(1);
    expect(savedCart.items[0].productName).toBe('無骨雞腿排 (2入)');
  });

  it('3. [POST /orders] 結帳頁送單能真實寫入 json-server 的 mock/db.json', async () => {
    const cartData = {
      storeId: 1,
      storeName: '胖老爹 美式炸雞專賣',
      deliveryFee: 30,
      items: [
        { productId: 101, productName: '無骨雞腿排 (2入)', unitPrice: 120, quantity: 1, subtotal: 120, selectedOptionIds: [1001] },
      ],
    };
    localStorage.setItem('delivery_cart', JSON.stringify(cartData));

    const wrapper = mount(CheckoutView, {
      global: { mocks: { $router: { push: mockPush, replace: mockReplace } } },
    });
    await flushPromises();

    // 點擊 LINE Pay 立即下單
    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');

    // 等待 POST API 完成並彈出 QR Code
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain('LINE Pay 掃碼付款');
      },
      { timeout: 3000, interval: 50 },
    );

    // 點擊完成支付按鈕
    const completeBtn = wrapper.findAll('button').find((b) => b.text().includes('已完成掃碼支付'));
    expect(completeBtn).toBeDefined();
    await completeBtn!.trigger('click');
    await flushPromises();

    // 取得剛才寫入 json-server 的 orderNo
    const lastReplaceCall = mockReplace.mock.calls[0]?.[0];
    expect(lastReplaceCall).toMatch(/\/order\/ORD\d+/);
    createdOrderNo = lastReplaceCall.replace('/order/', '');
  });

  it('4. [GET /orders/:orderNo] 訂單狀態頁能從 json-server 查到剛剛寫入的訂單', async () => {
    expect(createdOrderNo).not.toBe('');
    activeRouteParams = { orderNo: createdOrderNo };

    const wrapper = mount(OrderStatusView, {
      global: { mocks: { $router: { push: mockPush, replace: mockReplace } } },
    });

    // 等待從 json-server 查回剛剛建立的訂單
    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain(createdOrderNo);
        expect(wrapper.text()).toContain('新北市汐止區新台五路一段');
      },
      { timeout: 3000, interval: 50 },
    );
  });
});