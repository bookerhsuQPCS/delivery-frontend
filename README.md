# 🛵 Delivery Frontend (外送平台前端系統)

基於 **Vue 3 + TypeScript + Vite + Tailwind CSS** 打造的現代化線上外送點餐平台前端系統。具備完整的店家選購、客製化規格選擇、多渠道金流結帳（LINE Pay 掃碼 / 街口 / 信用卡 / 現金找零）與即時訂單外送追蹤功能。

本專案具備完善的工程化規範，包含 **Vitest + V8** 高覆蓋率單元測試（覆蓋率達 **90%+**）、全鏈路整合測試，以及支援透過 **json-server** 進行真實 REST API 模擬。

---

## 🌟 功能特色

* **店家與美食探索 (`HomeView`)**：支援多類別標籤快速篩選（全部、美式、日式、台式等）、即時關鍵字搜尋與購物車徽章連動。
* **餐點規格與客製加料 (`StoreDetailView`)**：支援單選/多選調味加價、動態份量增減、低消門檻檢核與底部浮動購物車。
* **全功能結帳流程 (`CheckoutView`)**：
  * 外送地址、電話與備註防呆驗證。
  * 多元支付整合：**LINE Pay 掃碼（含 30 秒有效倒數與 LINE POINTS 折抵）**、**街口支付（含街口幣折抵）**、**信用卡安全驗證**、**現金找零設定**。
* **即時訂單進度追蹤 (`OrderStatusView`)**：視覺化配送進度條（已接單 ➔ 製作中 ➔ 外送中 ➔ 已送達）、即時聯絡外送員與返回主頁機制。

---

## 🛠️ 技術棧 (Tech Stack)

* **核心框架**：Vue 3 (Composition API / `<script setup>`)
* **開發構建**：Vite 8 + TypeScript
* **樣式管理**：Tailwind CSS v4 + PostCSS
* **路由管理**：Vue Router
* **網路請求**：Axios
* **Mock 伺服器**：json-server
* **測試框架**：Vitest + @vitest/coverage-v8 + @vue/test-utils + jsdom / happy-dom
* **程式碼規範**：ESLint + Prettier + vue-tsc

---

## 🚀 快速開始 (Getting Started)

### 1. 安裝依賴

```bash
npm install