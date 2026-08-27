import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import HomeView from '../HomeView.vue';
import StoreDetailView from '../StoreDetailView.vue';
import CheckoutView from '../CheckoutView.vue';
import * as storeApi from '../../api/store';
import * as orderApi from '../../api/order';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

describe('第二階段：點餐至下單全鏈路整合測試 (Order Flow E2E)', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
    mockReplace.mockClear();
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'alert').mockImplementation(() => {});
  });

  it('完整路徑：瀏覽店家 ➔ 加入購物車 ➔ 結帳填單 ➔ 完成下單', async () => {
    // 步驟 1：首頁載入店家列表
    vi.spyOn(storeApi, 'getStores').mockResolvedValue({
      code: 200,
      data: [{ id: 1, name: '胖老爹 美式炸雞', deliveryFee: 30, rating: 4.8 }],
    } as any);

    const homeWrapper = mount(HomeView, {
      global: { mocks: { $router: { push: mockPush } } },
    });
    await flushPromises();
    expect(homeWrapper.text()).toContain('胖老爹 美式炸雞');

    // 步驟 2：進入店家菜單並加入購物車
    vi.spyOn(storeApi, 'getStoreMenus').mockResolvedValue({
      code: 200,
      data: {
        id: 1,
        name: '胖老爹 美式炸雞',
        deliveryFee: 30,
        categories: [
          {
            id: 10,
            name: '主餐',
            products: [{ id: 101, name: '無骨雞腿排', price: 120, optionGroups: [] }],
          },
        ],
      },
    } as any);

    const storeWrapper = mount(StoreDetailView, {
      global: { mocks: { $router: { push: mockPush } } },
    });
    await flushPromises();

    // 點擊加到購物車
    const addBtn = storeWrapper.find('button.bg-emerald-50');
    await addBtn.trigger('click');
    await flushPromises();

    const confirmBtn = storeWrapper.findAll('button').find((b) => b.text().includes('加入購物車 ·'));
    await confirmBtn!.trigger('click');
    await flushPromises();

    // 驗證 localStorage 購物車資料是否正確建立
    const savedCart = JSON.parse(localStorage.getItem('delivery_cart') || '{}');
    expect(savedCart.storeId).toBe(1);
    expect(savedCart.items[0].productName).toBe('無骨雞腿排');

    // 步驟 3：進入結帳頁送出訂單
    vi.spyOn(orderApi, 'createOrder').mockResolvedValue({
      code: 200,
      data: { orderNo: 'ORD_FLOW_2026' },
    } as any);

    const checkoutWrapper = mount(CheckoutView, {
      global: { mocks: { $router: { push: mockPush, replace: mockReplace } } },
    });
    await flushPromises();

    // 驗證金額：餐點 120 + 運費 30 = 150
    expect(checkoutWrapper.text()).toContain('實付金額');
    expect(checkoutWrapper.text()).toContain('$150');

    // 選擇現金結帳並送單
    await checkoutWrapper.find('input[value="CASH"]').setValue();
    await flushPromises();

    const submitBtn = checkoutWrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    // 驗證購物車清空並跳轉訂單追蹤
    expect(localStorage.getItem('delivery_cart')).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/order/ORD_FLOW_2026');
  });
});