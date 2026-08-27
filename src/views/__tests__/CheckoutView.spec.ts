import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import CheckoutView from '../CheckoutView.vue';
import * as orderApi from '../../api/order';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

const sampleCart = {
  storeId: 1,
  storeName: '胖老爹 美式炸雞',
  deliveryFee: 30,
  items: [
    { productId: 101, productName: '雞腿排', unitPrice: 120, quantity: 2, subtotal: 240, selectedOptionIds: [1] },
    { productId: 102, productName: '可樂', unitPrice: 30, quantity: 1, subtotal: 30, selectedOptionIds: [] },
  ],
};

describe('CheckoutView 極限覆蓋率單元測試', () => {
  let alertMock: any;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    mockPush.mockClear();
    mockReplace.mockClear();
    alertMock = vi.spyOn(globalThis, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('購物車為空時應重導向回首頁', async () => {
    mount(CheckoutView);
    await flushPromises();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('購物車有商品時應能增加/減少數量與刪除項目', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    const wrapper = mount(CheckoutView);
    await flushPromises();

    // 增加數量
    const plusBtns = wrapper.findAll('button').filter((b) => b.text() === '+');
    await plusBtns[0].trigger('click');
    expect(wrapper.text()).toContain('3');

    // 減少數量
    const minusBtns = wrapper.findAll('button').filter((b) => b.text() === '-');
    await minusBtns[0].trigger('click');
    expect(wrapper.text()).toContain('2');

    // 刪除第二項（可樂）
    const deleteBtns = wrapper.findAll('button').filter((b) => b.text() === '✕');
    await deleteBtns[1].trigger('click');
    await flushPromises();
    expect(wrapper.text()).not.toContain('可樂');
  });

  it('街口支付選擇幣折抵應正確計算金額', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    const wrapper = mount(CheckoutView);
    await flushPromises();

    // 切換為街口支付
    const jkoRadio = wrapper.find('input[value="JKOPAY"]');
    await jkoRadio.setValue();
    await flushPromises();

    // 勾選街口幣折抵 (折抵 50)
    const jkoCheckbox = wrapper.find('input[type="checkbox"]');
    await jkoCheckbox.setValue(true);
    await flushPromises();

    // (240 + 30 運費) + 30 可樂 = 300 - 50 = $250
    expect(wrapper.text()).toContain('$250');
  });

  it('選擇 LINE Pay 送單後應彈出 QR Code 視窗，點擊完成支付才清空購物車並導向追蹤頁', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    vi.spyOn(orderApi, 'createOrder').mockResolvedValue({
      code: 200,
      data: { orderNo: 'ORD_LINE_PAY_888' },
    } as any);

    const wrapper = mount(CheckoutView);
    await flushPromises();

    // 預設為 LINE Pay，點擊送單按鈕
    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    // 1. 驗證彈窗成功開啟且未被空購物車覆蓋
    expect(wrapper.text()).toContain('LINE Pay 掃碼付款');
    expect(wrapper.text()).toContain('條碼有效時間剩餘');
    expect(wrapper.text()).not.toContain('購物車目前是空的');

    // 2. 點擊彈窗內的「已完成掃碼支付」
    const completeBtn = wrapper.findAll('button').find((b) => b.text().includes('已完成掃碼支付'));
    expect(completeBtn).toBeDefined();
    await completeBtn!.trigger('click');
    await flushPromises();

    // 3. 驗證購物車已清空且路由跳轉至訂單追蹤
    expect(localStorage.getItem('delivery_cart')).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/order/ORD_LINE_PAY_888');
  });

  it('地址或電話為空時送單應彈窗警示', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    const wrapper = mount(CheckoutView);
    await flushPromises();

    // 清空地址
    const addressInput = wrapper.findAll('input').find((i) => i.attributes('placeholder')?.includes('台北市'));
    await addressInput!.setValue('');
    await flushPromises();

    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    expect(alertMock).toHaveBeenCalledWith('請填寫完整的外送地址與聯絡電話');
  });

  it('信用卡未填寫完整時送單應彈窗警示', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    const wrapper = mount(CheckoutView);
    await flushPromises();

    await wrapper.find('input[value="CREDIT_CARD"]').setValue();
    await flushPromises();

    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    expect(alertMock).toHaveBeenCalledWith('請填寫完整的信用卡卡號、有效期限與安全碼');
  });

  it('信用卡送單成功後應直接跳轉追蹤頁面', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    vi.spyOn(orderApi, 'createOrder').mockResolvedValue({
      code: 200,
      data: { orderNo: 'ORD_CC_999' },
    } as any);

    const wrapper = mount(CheckoutView);
    await flushPromises();

    await wrapper.find('input[value="CREDIT_CARD"]').setValue();
    await flushPromises();

    const inputs = wrapper.findAll('input');
    const cardInput = inputs.find((i) => i.attributes('placeholder') === '4123 4567 8901 2345');
    const expiryInput = inputs.find((i) => i.attributes('placeholder') === 'MM/YY');
    const cvcInput = inputs.find((i) => i.attributes('placeholder') === '123');
    await cardInput!.setValue('4123456789012345');
    await expiryInput!.setValue('12/28');
    await cvcInput!.setValue('888');

    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    expect(mockReplace).toHaveBeenCalledWith('/order/ORD_CC_999');
  });

  it('下單 API 發生異常時應捕捉錯誤並彈窗', async () => {
    localStorage.setItem('delivery_cart', JSON.stringify(sampleCart));
    vi.spyOn(orderApi, 'createOrder').mockRejectedValue(new Error('Network Error'));

    const wrapper = mount(CheckoutView);
    await flushPromises();

    const submitBtn = wrapper.find('button.bg-emerald-600');
    await submitBtn.trigger('click');
    await flushPromises();

    expect(alertMock).toHaveBeenCalledWith('下單失敗，請稍後再試');
  });
});