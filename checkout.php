<?php
/**
 * Template Name: Checkout Page
 */

get_header();
?>

<section class="checkout-page">
  <div class="container">
    <h1>Thanh toán</h1>

    <div id="checkout-alert" class="checkout-alert"></div>

    <div class="checkout-layout">
      <form id="checkout-form" class="checkout-card">
        <h2>Thông tin thanh toán</h2>

        <div class="checkout-grid double">
          <div class="checkout-field">
            <label for="billing_first_name">Tên *</label>
            <input type="text" id="billing_first_name" name="billing_first_name" required>
          </div>
          <div class="checkout-field">
            <label for="billing_last_name">Họ *</label>
            <input type="text" id="billing_last_name" name="billing_last_name" required>
          </div>
        </div>

        <div class="checkout-field">
          <label for="billing_address_1">Địa chỉ *</label>
          <input type="text" id="billing_address_1" name="billing_address_1" required>
        </div>
        <div class="checkout-field">
          <label for="billing_address_2">Địa chỉ bổ sung</label>
          <input type="text" id="billing_address_2" name="billing_address_2">
        </div>

        <div class="checkout-grid double">
          <div class="checkout-field">
            <label for="billing_city">Thành phố *</label>
            <input type="text" id="billing_city" name="billing_city" required>
          </div>
          <div class="checkout-field">
            <label for="billing_postcode">Mã bưu chính</label>
            <input type="text" id="billing_postcode" name="billing_postcode">
          </div>
        </div>

        <div class="checkout-grid double">
          <div class="checkout-field">
            <label for="billing_country">Quốc gia *</label>
            <select id="billing_country" name="billing_country" required></select>
          </div>
          <div class="checkout-field">
            <label for="billing_state">Tỉnh/Thành</label>
            <select id="billing_state" name="billing_state"></select>
          </div>
        </div>

        <div class="checkout-grid double">
          <div class="checkout-field">
            <label for="billing_phone">Số điện thoại *</label>
            <input type="tel" id="billing_phone" name="billing_phone" required>
          </div>
          <div class="checkout-field">
            <label for="billing_email">Email *</label>
            <input type="email" id="billing_email" name="billing_email" required>
          </div>
        </div>

        <div class="checkout-field">
          <label for="order_note">Ghi chú đơn hàng</label>
          <textarea id="order_note" name="order_note" rows="4" placeholder="Ghi chú cho shipper..."></textarea>
        </div>

        <div class="checkout-field">
          <label for="payment_method">Phương thức thanh toán</label>
          <select id="payment_method" name="payment_method">
            <option value="cod">Thanh toán khi nhận hàng (COD)</option>
          </select>
        </div>

        <button type="submit" id="checkout-submit" class="checkout-submit">Đặt hàng</button>
      </form>

      <aside class="checkout-card">
        <h2>Đơn hàng của bạn</h2>
        <div id="checkout-summary" class="checkout-summary">
          <p>Đang tải đơn hàng...</p>
        </div>
      </aside>
    </div>
  </div>
</section>

<?php get_footer(); ?>

